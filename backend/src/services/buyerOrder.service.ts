import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import {
  initiateItemRefund,
  initiateOrderRefund,
} from "./refund.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface BuyerOrderItem {
  id: string;
  name: string;
  variantName: string | null;
  sizeLabel: string | null;
  sku: string | null;
  image: string | null;
  quantity: number;
  unitPrice: number;
  actualPrice: number;
  total: number;
  discountAmount: number;
  returnPeriodDays: number;
  returnDeadline: string | null;
  canReturn: boolean;
  /** Product group slug, so the buyer can open the product page to rate it. */
  slug: string | null;
  productSlug: string | null;
  variantId: string | null;
  /** True when this buyer already reviewed the product group. */
  reviewed: boolean;
  refund: BuyerRefund | null;
}

export interface BuyerRefund {
  status: string;
  amount: number;
  reference: string | null;
  requestedAt: string | null;
  completedAt: string | null;
  reason: string | null;
}

export interface BuyerOrderStore {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
}

export interface BuyerOrder {
  orderNumber: string;
  checkoutId: string | null;
  origin: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
  returnPeriodDays: number;
  returnDeadline: string | null;
  canReturn: boolean;
  /** True until the store ships the order. */
  canCancel: boolean;
  /** "BUYER" or "SELLER" when cancelled, else null. */
  cancelledBy: string | null;
  refund: BuyerRefund | null;
  store: BuyerOrderStore;
  shippingAddress: Record<string, unknown> | null;
  timeline: BuyerOrderTimelineStep[];
  items: BuyerOrderItem[];
}

export interface BuyerOrdersPage {
  orders: BuyerOrder[];
  store: BuyerOrderStore | null;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const maxReturnDays = (order: {
  returnPeriodDays: number;
  items: { returnPeriodDays: number }[];
}) =>
  Math.max(
    order.returnPeriodDays,
    ...order.items.map((item) => item.returnPeriodDays),
  );

const itemReturnDeadline = (
  deliveredAt: Date | null,
  returnPeriodDays: number,
): string | null =>
  deliveredAt && returnPeriodDays > 0
    ? new Date(deliveredAt.getTime() + returnPeriodDays * DAY_MS).toISOString()
    : null;

const AUTO_CANCEL_BUYER_REASON = "Cancelled by seller";

const buyerFacingRefundReason = (
  refundReason: string | null,
  cancellationSource: string | null,
) =>
  cancellationSource === "AUTO_ACCEPTANCE_SLA"
    ? AUTO_CANCEL_BUYER_REASON
    : refundReason;

const toBuyerRefund = (
  refund:
    | {
        status: string;
        amount: unknown;
        cfRefundId: string | null;
        initiatedAt: Date | null;
        completedAt: Date | null;
        reason: string | null;
      }
    | null
    | undefined,
  cancellationSource: string | null = null,
): BuyerRefund | null =>
  refund
    ? {
        status: refund.status,
        amount: round2(Number(refund.amount)),
        reference: refund.cfRefundId,
        requestedAt: refund.initiatedAt?.toISOString() ?? null,
        completedAt: refund.completedAt?.toISOString() ?? null,
        reason: buyerFacingRefundReason(refund.reason, cancellationSource),
      }
    : null;

const canReturnItem = (
  order: {
    status: string;
    paymentStatus: string;
    deliveredAt: Date | null;
  },
  item: {
    returnPeriodDays: number;
    refund: { status: string } | null;
  },
  now: number,
) => {
  if (item.returnPeriodDays <= 0 || !order.deliveredAt) return false;

  const deadline =
    order.deliveredAt.getTime() + item.returnPeriodDays * DAY_MS;
  if (now > deadline) return false;

  const refund = item.refund;
  if (refund && refund.status !== "FAILED" && refund.status !== "CANCELLED") {
    return false;
  }

  if (order.status === "DELIVERED") {
    return (
      order.paymentStatus === "PAID" ||
      Boolean(refund && order.paymentStatus !== "REFUNDED")
    );
  }

  if (
    order.status === "RETURNED" &&
    refund &&
    (refund.status === "FAILED" || refund.status === "CANCELLED")
  ) {
    return (
      order.paymentStatus === "PAID" ||
      order.paymentStatus === "REFUND_PENDING" ||
      order.paymentStatus === "REFUND_FAILED"
    );
  }

  return false;
};

export const getBuyerOrders = async (
  buyerId: string,
  options: { page: number; limit: number; storeId?: string },
): Promise<BuyerOrdersPage> => {
  const { page, limit, storeId } = options;
  const where = {
    buyerId,
    // A store page shows only the orders placed through that store's own
    // checkout, never the marketplace orders that happen to contain its items.
    ...(storeId ? { storeId, origin: "TENANT" as const } : {}),
  };

  const [orders, total, store] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        store: { select: { id: true, name: true, slug: true, logo: true } },
        refunds: {
          orderBy: { createdAt: "desc" },
          where: { orderItemId: null },
          take: 1,
          select: {
            status: true,
            amount: true,
            cfRefundId: true,
            initiatedAt: true,
            completedAt: true,
            reason: true,
          },
        },
        items: {
          include: {
            refund: {
              select: {
                status: true,
                amount: true,
                cfRefundId: true,
                initiatedAt: true,
                completedAt: true,
                reason: true,
              },
            },
            variant: {
              select: {
                name: true,
                sku: true,
                actualPrice: true,
                productGroup: { select: { id: true, title: true, slug: true } },
                images: {
                  orderBy: { isCover: "desc" },
                  take: 1,
                  select: { url: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.order.count({ where }),
    storeId
      ? prisma.store.findUnique({
          where: { id: storeId },
          select: { id: true, name: true, slug: true, logo: true },
        })
      : Promise.resolve(null),
  ]);

  if (storeId && !store) {
    throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
  }

  const reviewedGroupIds = new Set(
    (
      await prisma.productReview.findMany({
        where: {
          userId: buyerId,
          productGroupId: {
            in: orders
              .flatMap((order) => order.items)
              .map((item) => item.variant?.productGroup.id)
              .filter((id): id is string => Boolean(id)),
          },
        },
        select: { productGroupId: true },
      })
    ).map((row) => row.productGroupId),
  );

  const now = Date.now();

  return {
    orders: orders.map((order) => {
      const returnDays = maxReturnDays(order);
      const returnDeadline = order.deliveredAt
        ? new Date(order.deliveredAt.getTime() + returnDays * DAY_MS)
        : null;
      const canReturn =
        order.status === "DELIVERED" &&
        order.paymentStatus === "PAID" &&
        returnDays > 0 &&
        Boolean(returnDeadline) &&
        now <= returnDeadline!.getTime();
      const canCancel =
        (order.status === "PENDING" || order.status === "PROCESSING") &&
        order.paymentStatus === "PAID";

      return {
        orderNumber: order.orderNumber,
        checkoutId: order.checkoutId,
        origin: order.origin,
        status: order.status,
        paymentStatus: order.paymentStatus,
        totalAmount: round2(Number(order.totalAmount)),
        currency: order.currency,
        createdAt: order.createdAt.toISOString(),
        paidAt: order.paidAt?.toISOString() ?? null,
        deliveredAt: order.deliveredAt?.toISOString() ?? null,
        returnPeriodDays: returnDays,
        returnDeadline: returnDeadline?.toISOString() ?? null,
        canReturn,
        canCancel,
        cancelledBy: order.cancelledBy,
        refund: toBuyerRefund(order.refunds[0], order.cancellationSource),
        store: order.store,
        shippingAddress:
          order.shippingAddress && typeof order.shippingAddress === "object"
            ? (order.shippingAddress as Record<string, unknown>)
            : null,
        timeline: buildTimeline({
          createdAt: order.createdAt,
          paidAt: order.paidAt,
          confirmedAt: order.confirmedAt,
          shippedAt: order.shippedAt,
          deliveredAt: order.deliveredAt,
          cancelledAt: order.cancelledAt,
          cancelledBy: order.cancelledBy,
          status: order.status,
          refunds: order.refunds.map((refund) => ({
            initiatedAt: refund.initiatedAt,
            completedAt: refund.completedAt,
            status: refund.status,
          })),
          returnDeadline,
        }),
        items: order.items.map((item) => ({
          id: item.id,
          name: item.variant?.productGroup.title ?? item.variant?.name ?? "Item",
          variantName: item.variant?.name ?? null,
          sizeLabel: item.sizeLabel || null,
          sku: item.sku ?? item.variant?.sku ?? null,
          image: item.variant?.images[0]?.url ?? null,
          quantity: item.quantity,
          unitPrice: round2(Number(item.unitPrice)),
          actualPrice: round2(
            Number(item.variant?.actualPrice ?? item.unitPrice),
          ),
          total: round2(Number(item.total)),
          discountAmount: round2(Number(item.discountAmount)),
          returnPeriodDays: item.returnPeriodDays,
          returnDeadline: itemReturnDeadline(
            order.deliveredAt,
            item.returnPeriodDays,
          ),
          canReturn: canReturnItem(order, item, now),
          slug: item.variant?.productGroup.slug ?? null,
          productSlug: item.variant?.productGroup.slug ?? null,
          variantId: item.variantId,
          reviewed: reviewedGroupIds.has(item.variant?.productGroup.id ?? ""),
          refund: toBuyerRefund(item.refund),
        })),
      };
    }),
    store,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

export interface BuyerOrderTimelineStep {
  key: string;
  label: string;
  detail: string | null;
  at: string | null;
  state: "DONE" | "CURRENT" | "UPCOMING";
}

export interface BuyerOrderPayment {
  method: string | null;
  status: string;
  reference: string | null;
  gatewayOrderId: string | null;
  checkoutId: string | null;
  amount: number;
  currency: string;
  capturedAt: string | null;
  checkoutStatus: string | null;
}

export interface BuyerOrderRefundDetail {
  id: string;
  status: string;
  amount: number;
  currency: string;
  reference: string | null;
  cfOrderId: string | null;
  reason: string | null;
  requestedAt: string | null;
  completedAt: string | null;
}

export interface BuyerOrderDetail extends BuyerOrder {
  couponCode: string | null;
  payment: BuyerOrderPayment;
  breakdown: {
    subtotal: number;
    discount: number;
    shipping: number;
    tax: number;
    platformFee: number;
    total: number;
  };
  timeline: BuyerOrderTimelineStep[];
  refunds: BuyerOrderRefundDetail[];
  shippingAddress: Record<string, unknown> | null;
  notes: string | null;
  cancelledAt: string | null;
}

const buildTimeline = (input: {
  createdAt: Date;
  paidAt: Date | null;
  confirmedAt: Date | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  cancelledAt: Date | null;
  cancelledBy: string | null;
  status: string;
  refunds: { initiatedAt: Date | null; completedAt: Date | null; status: string }[];
  returnDeadline: Date | null;
}): BuyerOrderTimelineStep[] => {
  const isCancelled = input.status === "CANCELLED";
  const reached = (at: Date | null, ...statuses: string[]) =>
    Boolean(at) || statuses.includes(input.status);

  const steps: BuyerOrderTimelineStep[] = [
    {
      key: "placed",
      label: "Order placed",
      detail: "We received your order from the store.",
      at: input.createdAt.toISOString(),
      state: "DONE",
    },
    {
      key: "paid",
      label: "Payment confirmed",
      detail: "Cashfree verified the payment with the backend.",
      at: input.paidAt?.toISOString() ?? null,
      state: "UPCOMING",
    },
  ];

  if (isCancelled) {
    steps.push({
      key: "cancelled",
      label: "Order cancelled",
      detail:
        input.cancelledBy === "BUYER"
          ? "You cancelled this order."
          : "The store cancelled this order.",
      at: input.cancelledAt?.toISOString() ?? null,
      state: "DONE",
    });
  } else {
    steps.push(
      {
        key: "processing",
        label: "Processing",
        detail: "The store is packing your items.",
        at: reached(input.confirmedAt, "PROCESSING", "SHIPPED", "DELIVERED", "RETURNED")
          ? (input.confirmedAt ?? input.paidAt)?.toISOString() ?? null
          : null,
        state: "UPCOMING",
      },
      {
        key: "shipped",
        label: "Shipped",
        detail: "Your parcel is on the way.",
        at: reached(input.shippedAt, "SHIPPED", "DELIVERED", "RETURNED")
          ? input.shippedAt?.toISOString() ?? null
          : null,
        state: "UPCOMING",
      },
      {
        key: "delivered",
        label: "Delivered",
        detail: "The order reached the delivery address.",
        at: reached(input.deliveredAt, "DELIVERED", "RETURNED")
          ? input.deliveredAt?.toISOString() ?? null
          : null,
        state: "UPCOMING",
      },
    );
  }

  const refund = input.refunds[0];
  if (refund) {
    const isCancellationRefund = input.status === "CANCELLED";
    steps.push(
      {
        key: isCancellationRefund ? "cancellation_refund" : "return_requested",
        label: isCancellationRefund ? "Refund started" : "Return requested",
        detail: isCancellationRefund
          ? input.cancelledBy === "BUYER"
            ? "You started the refund for this order."
            : "The store started the refund for this order."
          : "The store started your return and refund.",
        at: refund.initiatedAt?.toISOString() ?? null,
        state: "UPCOMING",
      },
      {
        key: "refunded",
        label: "Refund completed",
        detail:
          refund.status === "SUCCESS"
            ? "The amount went back to your payment method."
            : refund.status === "FAILED"
              ? "The refund failed. The store will retry."
              : refund.status === "CANCELLED"
                ? "The refund was cancelled."
                : "Cashfree is processing the refund.",
        at: refund.completedAt?.toISOString() ?? null,
        state: "UPCOMING",
      },
    );
  }

  let currentMarked = false;
  return steps.map((step) => {
    if (step.at && !currentMarked) return { ...step, state: "DONE" };
    if (!currentMarked) {
      currentMarked = true;
      return { ...step, state: "CURRENT" };
    }
    return { ...step, state: "UPCOMING" };
  });
};

export const getBuyerOrderDetail = async (
  buyerId: string,
  orderNumber: string,
  storeId?: string,
): Promise<BuyerOrderDetail> => {
  const order = await prisma.order.findFirst({
    where: {
      orderNumber,
      buyerId,
      ...(storeId ? { storeId, origin: "TENANT" as const } : {}),
    },
    include: {
      store: { select: { id: true, name: true, slug: true, logo: true } },
      refunds: {
        orderBy: { createdAt: "desc" },
        where: { orderItemId: null },
      },
      items: {
        include: {
          refund: {
            select: {
              status: true,
              amount: true,
              cfRefundId: true,
              initiatedAt: true,
              completedAt: true,
              reason: true,
            },
          },
          variant: {
            select: {
              name: true,
              sku: true,
              actualPrice: true,
              productGroup: { select: { id: true, title: true, slug: true } },
              images: {
                orderBy: { isCover: "desc" },
                take: 1,
                select: { url: true },
              },
            },
          },
        },
      },
      checkout: {
        select: {
          id: true,
          status: true,
          cashfreeOrderId: true,
          paidAt: true,
          items: {
            select: {
              variantId: true,
              actualPrice: true,
            },
          },
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              cfPaymentId: true,
              cfOrderId: true,
              amount: true,
              currency: true,
              status: true,
              method: true,
              capturedAt: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    throw new AppError("Order not found.", "ORDER_NOT_FOUND", 404);
  }

  const orderGroupIds = order.items
    .map((item) => item.variant?.productGroup.id)
    .filter((id): id is string => Boolean(id));
  const reviewedGroupIds = new Set(
    (
      await prisma.productReview.findMany({
        where: {
          userId: buyerId,
          productGroupId: { in: orderGroupIds },
        },
        select: { productGroupId: true },
      })
    ).map((row) => row.productGroupId),
  );

  const returnDays = maxReturnDays(order);
  const returnDeadline = order.deliveredAt
    ? new Date(order.deliveredAt.getTime() + returnDays * DAY_MS)
    : null;
  const canReturn =
    order.status === "DELIVERED" &&
    order.paymentStatus === "PAID" &&
    returnDays > 0 &&
    Boolean(returnDeadline) &&
    Date.now() <= returnDeadline!.getTime();
  const canCancel =
    (order.status === "PENDING" || order.status === "PROCESSING") &&
    order.paymentStatus === "PAID";
  const now = Date.now();
  const checkoutActualPrices = new Map<string, number>();
  for (const item of order.checkout?.items ?? []) {
    if (item.variantId) {
      checkoutActualPrices.set(
        item.variantId,
        round2(Number(item.actualPrice)),
      );
    }
  }

  const payment = order.checkout?.payments[0];

  return {
    orderNumber: order.orderNumber,
    checkoutId: order.checkoutId,
    origin: order.origin,
    status: order.status,
    paymentStatus: order.paymentStatus,
    totalAmount: round2(Number(order.totalAmount)),
    currency: order.currency,
    createdAt: order.createdAt.toISOString(),
    paidAt: order.paidAt?.toISOString() ?? null,
    deliveredAt: order.deliveredAt?.toISOString() ?? null,
    returnPeriodDays: returnDays,
    returnDeadline: returnDeadline?.toISOString() ?? null,
    canReturn,
    canCancel,
    cancelledBy: order.cancelledBy,
    cancelledAt: order.cancelledAt?.toISOString() ?? null,
    notes: order.notes,
    couponCode: order.couponCode,
    shippingAddress:
      order.shippingAddress && typeof order.shippingAddress === "object"
        ? (order.shippingAddress as Record<string, unknown>)
        : null,
    payment: {
      method: payment?.method ?? order.paymentMethod ?? null,
      status: payment?.status ?? order.paymentStatus,
      reference: payment?.cfPaymentId ?? order.paymentReference ?? null,
      gatewayOrderId:
        order.checkout?.cashfreeOrderId ?? order.gatewayOrderId ?? null,
      checkoutId: order.checkoutId,
      amount: round2(Number(payment?.amount ?? order.totalAmount)),
      currency: payment?.currency ?? order.currency,
      capturedAt: payment?.capturedAt?.toISOString() ?? null,
      checkoutStatus: order.checkout?.status ?? null,
    },
    breakdown: {
      subtotal: round2(Number(order.subtotal)),
      discount: round2(Number(order.discountAmount)),
      shipping: round2(Number(order.shippingAmount)),
      tax: round2(Number(order.taxAmount)),
      platformFee: round2(Number(order.platformFeeAmount)),
      total: round2(Number(order.totalAmount)),
    },
    timeline: buildTimeline({
      createdAt: order.createdAt,
      paidAt: order.paidAt,
      confirmedAt: order.confirmedAt,
      shippedAt: order.shippedAt,
      deliveredAt: order.deliveredAt,
      cancelledAt: order.cancelledAt,
      cancelledBy: order.cancelledBy,
      status: order.status,
      refunds: order.refunds.map((item) => ({
        initiatedAt: item.initiatedAt,
        completedAt: item.completedAt,
        status: item.status,
      })),
      returnDeadline,
    }),
    refunds: order.refunds.map((item) => ({
      id: item.id,
      status: item.status,
      amount: round2(Number(item.amount)),
      currency: item.currency,
      reference: item.cfRefundId,
      cfOrderId: item.cfOrderId,
      reason: buyerFacingRefundReason(item.reason, order.cancellationSource),
      requestedAt: item.initiatedAt?.toISOString() ?? null,
      completedAt: item.completedAt?.toISOString() ?? null,
    })),
    refund: toBuyerRefund(order.refunds[0], order.cancellationSource),
    store: order.store,
    items: order.items.map((item) => ({
      id: item.id,
      name: item.variant?.productGroup.title ?? item.variant?.name ?? "Item",
      variantName: item.variant?.name ?? null,
      sizeLabel: item.sizeLabel || null,
      sku: item.sku ?? item.variant?.sku ?? null,
      image: item.variant?.images[0]?.url ?? null,
      quantity: item.quantity,
      unitPrice: round2(Number(item.unitPrice)),
      actualPrice:
        (item.variantId
          ? checkoutActualPrices.get(item.variantId)
          : undefined) ??
        round2(Number(item.variant?.actualPrice ?? item.unitPrice)),
      total: round2(Number(item.total)),
      discountAmount: round2(Number(item.discountAmount)),
      returnPeriodDays: item.returnPeriodDays,
      returnDeadline: itemReturnDeadline(
        order.deliveredAt,
        item.returnPeriodDays,
      ),
      canReturn: canReturnItem(order, item, now),
      slug: item.variant?.productGroup.slug ?? null,
      productSlug: item.variant?.productGroup.slug ?? null,
      variantId: item.variantId,
      reviewed: reviewedGroupIds.has(item.variant?.productGroup.id ?? ""),
      refund: toBuyerRefund(item.refund),
    })),
  };
};

/**
 * A buyer can cancel a store order until the store ships it. The refund uses
 * the same Cashfree path as a seller cancellation, so the settlement drops to
 * zero as well.
 */
export const requestBuyerCancel = async (
  buyerId: string,
  orderNumber: string,
  reason?: string,
) => {
  const order = await prisma.order.findFirst({
    where: { orderNumber, buyerId },
    select: {
      storeId: true,
      status: true,
      paymentStatus: true,
      shippedAt: true,
    },
  });

  if (!order) {
    throw new AppError("Order not found.", "ORDER_NOT_FOUND", 404);
  }

  const cancellable =
    (order.status === "PENDING" || order.status === "PROCESSING") &&
    order.paymentStatus === "PAID" &&
    !order.shippedAt;

  if (!cancellable) {
    throw new AppError(
      "This order can no longer be cancelled because it is already shipped.",
      "ORDER_NOT_CANCELLABLE",
      409,
    );
  }

  const status = await initiateOrderRefund(
    order.storeId,
    orderNumber,
    reason ?? "Cancelled by the buyer",
    { kind: "CANCELLATION", buyerId, allowProcessing: true },
  );

  return { status };
};

export interface BuyerReturnInput {
  reasonCode?: unknown;
  notes?: unknown;
  reason?: string;
}

export const requestBuyerReturn = async (
  buyerId: string,
  orderNumber: string,
  input: BuyerReturnInput = {},
) => {
  const order = await prisma.order.findFirst({
    where: { orderNumber, buyerId },
    select: { storeId: true },
  });

  if (!order) {
    throw new AppError("Order not found.", "ORDER_NOT_FOUND", 404);
  }

  const status = await initiateOrderRefund(
    order.storeId,
    orderNumber,
    input.reason,
    {
      kind: "RETURN",
      buyerId,
      returnReasonCode: input.reasonCode,
      returnNotes: input.notes,
    },
  );

  return { status };
};

export const requestBuyerItemReturn = async (
  buyerId: string,
  orderNumber: string,
  itemId: string,
  input: BuyerReturnInput = {},
) => {
  const order = await prisma.order.findFirst({
    where: { orderNumber, buyerId },
    select: { storeId: true },
  });

  if (!order) {
    throw new AppError("Order not found.", "ORDER_NOT_FOUND", 404);
  }

  const status = await initiateItemRefund(
    order.storeId,
    orderNumber,
    itemId,
    input.reason,
    {
      buyerId,
      returnReasonCode: input.reasonCode,
      returnNotes: input.notes,
    },
  );

  return { status };
};
