import type { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import {
  CashfreeApiError,
  createCashfreeRefund,
  getCashfreeEnvironment,
  getCashfreeRefund,
} from "../integrations/cashfree/client.js";
import type {
  CashfreeRefundEntity,
  CashfreeVendorSplit,
} from "../integrations/cashfree/types.js";
import { resolveReturnReasonInput } from "../constants/returnReasons.js";
import { AppError } from "../utils/appError.js";
import {
  createOrderAutoCancelledNotification,
  createRefundNotification,
} from "./notification.service.js";
import { refreshStoreDailyStatSafely } from "./storeDailyStat.service.js";
import { queueStoreRatingRecompute } from "./storeRating.service.js";
import { refreshCheckoutAvailability, releaseStockHolds } from "./checkout-stock.service.js";

const round2 = (n: number): number => Math.round(n * 100) / 100;

type LocalRefundStatus =
  | "PENDING"
  | "PROCESSING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED";

const mapRefundStatus = (status: string | undefined): LocalRefundStatus => {
  switch ((status || "").toUpperCase()) {
    case "SUCCESS":
      return "SUCCESS";
    case "FAILED":
    case "REJECTED":
      return "FAILED";
    case "CANCELLED":
      return "CANCELLED";
    case "PENDING":
      return "PENDING";
    case "PENDING_APPROVAL":
    case "ONHOLD":
      return "PROCESSING";
    default:
      return "PROCESSING";
  }
};

const paymentStatusForRefund = (
  status: LocalRefundStatus,
): "REFUND_PENDING" | "REFUNDED" | "REFUND_FAILED" => {
  if (status === "SUCCESS") return "REFUNDED";
  if (status === "FAILED" || status === "CANCELLED") return "REFUND_FAILED";
  return "REFUND_PENDING";
};

export type RefundRequestKind = "CANCELLATION" | "RETURN";

/**
 * Who started the refund decides the settlement status: a seller cancellation
 * cancels it, a buyer return or buyer cancellation reverses it. The previous
 * settlement status must not decide this, because a return of a not-yet-settled
 * order also ends with an empty settlement.
 */
const settlementStatusForRefund = (
  kind: RefundRequestKind,
  byBuyer = false,
): "REVERSED" | "CANCELLED" =>
  kind === "RETURN" || byBuyer ? "REVERSED" : "CANCELLED";

const DAY_MS = 24 * 60 * 60 * 1000;

type CancellationSourceValue = "BUYER" | "SELLER" | "AUTO_ACCEPTANCE_SLA";

interface RefundRequestOptions {
  kind?: RefundRequestKind;
  /** When supplied, the order must belong to this buyer. */
  buyerId?: string;
  /**
   * Buyers may cancel until the store ships the order, so a PROCESSING order
   * is also cancellable for them. Seller cancellations keep the pending-only
   * rule because the dashboard checks it on its own.
   */
  allowProcessing?: boolean;
  returnReasonCode?: unknown;
  returnNotes?: unknown;
  cancellationSource?: CancellationSourceValue;
}

interface ItemRefundOptions {
  buyerId?: string;
  returnReasonCode?: unknown;
  returnNotes?: unknown;
}

const applySettlementDeduction = async (
  tx: Prisma.TransactionClient,
  settlementId: string,
  refundAmount: number,
  kind: RefundRequestKind,
  byBuyer = false,
) => {
  const rows = await tx.$queryRaw<
    { amount: unknown; refundedAmount: unknown; status: string }[]
  >`SELECT "amount", "refundedAmount", "status" FROM "Settlement" WHERE "id" = ${settlementId} FOR UPDATE`;
  const settlement = rows[0];
  if (!settlement) return;

  const currentAmount = round2(Number(settlement.amount));
  const deduction = round2(
    Math.min(currentAmount, Math.max(0, refundAmount)),
  );
  if (deduction <= 0) return;

  const remaining = round2(currentAmount - deduction);
  const finalStatus =
    remaining <= 0 ? settlementStatusForRefund(kind, byBuyer) : null;

  if (deduction <= 0) {
    // The amount was already refunded by an earlier refund of the same order,
    // so only the status can still be wrong here.
    if (finalStatus && settlement.status !== finalStatus) {
      await tx.settlement.update({
        where: { id: settlementId },
        data: { status: finalStatus },
      });
    }
    return;
  }

  await tx.settlement.update({
    where: { id: settlementId },
    data: {
      amount: remaining,
      refundedAmount: round2(
        Number(settlement.refundedAmount) + deduction,
      ),
      ...(finalStatus ? { status: finalStatus } : {}),
    },
  });
};

const syncOrderReturnStatus = async (
  tx: Prisma.TransactionClient,
  orderId: string,
) => {
  await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;

  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      status: true,
      items: {
        select: {
          id: true,
          refund: {
            select: { status: true, cfRefundId: true },
          },
        },
      },
      refunds: {
        where: { orderItemId: null },
        select: { id: true },
      },
    },
  });

  if (!order || order.refunds.length > 0 || order.items.length === 0) return;

  const itemRefunds = order.items.map((item) => item.refund);
  if (itemRefunds.some((refund) => !refund)) return;

  const statuses = itemRefunds.map((refund) => refund!.status);
  const hasProcessing = statuses.some(
    (status) => status === "PENDING" || status === "PROCESSING",
  );
  const allSucceeded = statuses.every((status) => status === "SUCCESS");

  if (hasProcessing) {
    await tx.order.update({
      where: { id: orderId },
      data: {
        status: "RETURNED",
        paymentStatus: "REFUND_PENDING",
        refundedAt: null,
      },
    });
    return;
  }

  if (allSucceeded) {
    const reference =
      itemRefunds.find((refund) => refund?.cfRefundId)?.cfRefundId ?? null;
    await tx.order.update({
      where: { id: orderId },
      data: {
        status: "RETURNED",
        paymentStatus: "REFUNDED",
        refundedAt: new Date(),
        refundReference: reference,
      },
    });
    return;
  }

  await tx.order.update({
    where: { id: orderId },
    data: {
      status: "DELIVERED",
      paymentStatus: "PAID",
      refundedAt: null,
    },
  });
};

/**
 * Initiates a real Cashfree refund for one internal store order, persists the
 * refund metadata, and reverses the simulated settlement.
 *
 * Returns are only accepted while the order's longest product return window
 * is open. That deadline is checked from the database, never from the client.
 */
export const initiateOrderRefund = async (
  storeId: string,
  orderNumber: string,
  reason?: string,
  options: RefundRequestOptions = {},
) => {
  const kind: RefundRequestKind = options.kind ?? "CANCELLATION";
  const cancellationSource: CancellationSourceValue =
    options.cancellationSource ?? (options.buyerId ? "BUYER" : "SELLER");
  const order = await prisma.order.findFirst({
    where: {
      storeId,
      orderNumber,
      ...(options.buyerId ? { buyerId: options.buyerId } : {}),
    },
    include: {
      checkout: {
        select: {
          id: true,
          cashfreeOrderId: true,
          cashfreeEnv: true,
          stores: {
            where: { storeId },
            select: { vendorId: true, totalAmount: true },
          },
        },
      },
      settlement: { select: { id: true, status: true } },
      items: { select: { returnPeriodDays: true } },
      refunds: {
        orderBy: { createdAt: "desc" },
        select: { status: true, orderItemId: true },
      },
    },
  });

  if (!order) {
    throw new AppError("Order not found.", "ORDER_NOT_FOUND", 404);
  }

  const latestOrderRefund = order.refunds.find(
    (refund) => !refund.orderItemId,
  );
  const terminalStatus = kind === "RETURN" ? "RETURNED" : "CANCELLED";
  if (order.status === terminalStatus && latestOrderRefund) {
    // A double-click must not create a second Cashfree refund request.
    await refreshStoreDailyStatSafely(order.storeId, order.createdAt);
    return latestOrderRefund.status;
  }

  const returnReason =
    kind === "RETURN"
      ? resolveReturnReasonInput({
          reasonCode: options.returnReasonCode,
          notes: options.returnNotes,
          reason,
        })
      : null;
  const effectiveReason = (
    returnReason?.text ??
    reason?.trim() ??
    ""
  ).slice(0, 500);

  if (kind === "RETURN") {
    const hasOpenItemReturn = order.refunds.some(
      (refund) =>
        refund.orderItemId &&
        refund.status !== "FAILED" &&
        refund.status !== "CANCELLED",
    );
    if (hasOpenItemReturn) {
      throw new AppError(
        "This order already has item-level returns. Return the remaining items from the order page.",
        "ITEM_RETURNS_REQUIRED",
        409,
      );
    }

    if (order.status !== "DELIVERED" || order.paymentStatus !== "PAID") {
      throw new AppError(
        "Only delivered orders with confirmed payment can be returned.",
        "ORDER_NOT_RETURNABLE",
        409,
      );
    }

    const returnDays = Math.max(
      order.returnPeriodDays,
      ...order.items.map((item) => item.returnPeriodDays),
    );

    if (returnDays <= 0) {
      throw new AppError(
        "This order is not eligible for returns.",
        "RETURN_NOT_AVAILABLE",
        409,
      );
    }

    if (!order.deliveredAt) {
      throw new AppError(
        "The delivery date is missing, so the return window cannot be verified.",
        "RETURN_WINDOW_UNAVAILABLE",
        409,
      );
    }

    const returnDeadline = new Date(
      order.deliveredAt.getTime() + returnDays * DAY_MS,
    );

    if (Date.now() > returnDeadline.getTime()) {
      throw new AppError(
        `The return window closed on ${returnDeadline.toLocaleDateString(
          "en-IN",
          {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Kolkata",
          },
        )}.`,
        "RETURN_WINDOW_EXPIRED",
        409,
      );
    }
  } else if (
    order.paymentStatus !== "PAID" ||
    (order.status !== "PENDING" &&
      !(options.allowProcessing && order.status === "PROCESSING"))
  ) {
    throw new AppError(
      "Only orders that are not shipped yet and have confirmed payment can be cancelled.",
      "ORDER_NOT_CANCELLABLE",
      409,
    );
  }

  if (!order.checkout?.cashfreeOrderId) {
    throw new AppError(
      "This order has no Cashfree payment reference and cannot be refunded online.",
      "REFUND_NOT_AVAILABLE",
      409,
    );
  }

  if (
    order.checkout.cashfreeEnv &&
    order.checkout.cashfreeEnv !== getCashfreeEnvironment().toUpperCase()
  ) {
    throw new AppError(
      "This order belongs to a different payment environment.",
      "REFUND_ENV_MISMATCH",
      409,
    );
  }

  // Refunds must debit the vendor that was captured on the original payment,
  // not whichever vendor happens to be configured now. Omitting refund_splits
  // lets Cashfree debit all vendors proportionally, which would make other
  // sellers pay for this store's refund.
  const checkoutStore = order.checkout.stores[0];
  if (!checkoutStore?.vendorId) {
    throw new AppError(
      "This order was not split to a Cashfree vendor. Refund it manually from Cashfree.",
      "REFUND_SPLIT_UNAVAILABLE",
      409,
    );
  }

  const refundSplitAmount = round2(Number(checkoutStore.totalAmount));
  if (
    Math.abs(refundSplitAmount - round2(Number(order.totalAmount))) > 0.009
  ) {
    throw new AppError(
      "The stored payment split does not match this order total.",
      "REFUND_SPLIT_MISMATCH",
      409,
    );
  }

  const refundSplits: CashfreeVendorSplit[] = [
    { vendor_id: checkoutStore.vendorId, amount: refundSplitAmount },
  ];

  const refundId = `rf_${order.id}`;
  const trimmedReason = effectiveReason;
  const refundNote = (
    trimmedReason.length >= 3
      ? trimmedReason
      : `${trimmedReason || "Seller"} cancelled order`
  ).slice(0, 100);

  const refundEntity = await createCashfreeRefund(
    order.checkout.cashfreeOrderId,
    {
      refund_id: refundId,
      refund_amount: round2(Number(order.totalAmount)),
      refund_note: refundNote,
      ...(refundSplits.length > 0 ? { refund_splits: refundSplits } : {}),
    },
    refundId,
  );

  const status = mapRefundStatus(refundEntity.refund_status);
  const cfRefundId = refundEntity.cf_refund_id
    ? String(refundEntity.cf_refund_id)
    : null;
  const now = new Date();

  try {
    await prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: {
          checkoutId: order.checkout!.id,
          orderId: order.id,
          cfRefundId,
          merchantRefundId: refundId,
          cfOrderId: order.checkout!.cashfreeOrderId,
          amount: order.totalAmount,
          currency: order.currency,
          status,
          kind,
          reason: effectiveReason || null,
          returnReasonCode: returnReason?.code ?? null,
          returnFault: returnReason?.fault ?? null,
          refundSplits: refundSplits as object,
          rawPayload: refundEntity as object,
          initiatedAt: now,
          completedAt: status === "SUCCESS" ? now : null,
        },
      });

      if (options.buyerId) {
        await createRefundNotification(tx, order.storeId, refund.id);
      }

      if (
        kind === "CANCELLATION" &&
        cancellationSource === "AUTO_ACCEPTANCE_SLA"
      ) {
        await createOrderAutoCancelledNotification(
          tx,
          order.storeId,
          order.id,
        );
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: kind === "RETURN" ? "RETURNED" : "CANCELLED",
          paymentStatus: paymentStatusForRefund(status),
          cancelledAt: now,
          cancelledBy: options.buyerId ? "BUYER" : "SELLER",
          cancellationSource:
            kind === "CANCELLATION" ? cancellationSource : null,
          refundReference: cfRefundId ?? refundId,
          refundedAt: status === "SUCCESS" ? now : null,
          cancellationReason: effectiveReason || null,
        },
      });

      const byBuyer = Boolean(options.buyerId);
      if (kind === "CANCELLATION" && order.checkoutId) {
        await releaseStockHolds(tx, order.checkoutId, "RESERVED", order.storeId);
      }

      if (order.settlement) {
        await tx.settlement.update({
          where: { id: order.settlement.id },
          data: {
            status: settlementStatusForRefund(kind, byBuyer),
          },
        });

        // A cancellation refunds the full store order, so the simulated
        // settlement for that store must drop to zero once the money is back.
        if (kind === "CANCELLATION" && status === "SUCCESS") {
          await applySettlementDeduction(
            tx,
            order.settlement.id,
            round2(Number(order.totalAmount)),
            kind,
            byBuyer,
          );
        }
      }
    });
  } catch (error) {
    // Two concurrent cancel clicks can both get the same idempotent Cashfree
    // refund response. The unique cfRefundId makes only one local row win;
    // return that row's status instead of failing the second request.
    if (cfRefundId && (error as { code?: string }).code === "P2002") {
      const existing = await prisma.refund.findFirst({
        where: { cfRefundId },
        orderBy: { createdAt: "desc" },
        select: { status: true },
      });
      if (existing) {
        await refreshStoreDailyStatSafely(order.storeId, order.createdAt);
        return existing.status;
      }
    }
    throw error;
  }

  await refreshStoreDailyStatSafely(order.storeId, order.createdAt);
  if (kind === "CANCELLATION") {
    if (order.checkoutId) refreshCheckoutAvailability(order.checkoutId, order.storeId);
    queueStoreRatingRecompute(
      order.storeId,
      cancellationSource === "AUTO_ACCEPTANCE_SLA"
        ? "auto_acceptance_sla"
        : "order_cancelled",
    );
  } else if (status === "SUCCESS") {
    queueStoreRatingRecompute(order.storeId, "return_refund_success");
  }
  return status;
};

/**
 * Initiates an item-level return. Cashfree receives only the item total in
 * refund_splits so the seller's original split is debited for that item.
 */
export const initiateItemRefund = async (
  storeId: string,
  orderNumber: string,
  itemId: string,
  reason?: string,
  options: ItemRefundOptions = {},
) => {
  const order = await prisma.order.findFirst({
    where: {
      storeId,
      orderNumber,
      ...(options.buyerId ? { buyerId: options.buyerId } : {}),
    },
    include: {
      checkout: {
        select: {
          id: true,
          cashfreeOrderId: true,
          cashfreeEnv: true,
          stores: {
            where: { storeId },
            select: { vendorId: true, totalAmount: true },
          },
        },
      },
      settlement: {
        select: {
          id: true,
          status: true,
          amount: true,
          refundedAmount: true,
        },
      },
      items: {
        include: {
          refund: {
            select: {
              id: true,
              status: true,
              amount: true,
              cfRefundId: true,
              merchantRefundId: true,
              updatedAt: true,
            },
          },
          variant: {
            select: {
              name: true,
              productGroup: { select: { title: true } },
            },
          },
        },
      },
      refunds: {
        where: { orderItemId: null },
        select: { status: true },
      },
    },
  });

  if (!order) {
    throw new AppError("Order not found.", "ORDER_NOT_FOUND", 404);
  }

  const item = order.items.find((entry) => entry.id === itemId);
  if (!item) {
    throw new AppError("Order item not found.", "ORDER_ITEM_NOT_FOUND", 404);
  }

  const existingRefund = item.refund;
  if (
    existingRefund &&
    existingRefund.status !== "FAILED" &&
    existingRefund.status !== "CANCELLED"
  ) {
    await refreshStoreDailyStatSafely(order.storeId, order.createdAt);
    return existingRefund.status;
  }

  if (
    order.refunds.some(
      (refund) =>
        refund.status === "PENDING" ||
        refund.status === "PROCESSING" ||
        refund.status === "SUCCESS",
    )
  ) {
    throw new AppError(
      "This order already has an order-level refund in progress.",
      "ORDER_REFUNDED",
      409,
    );
  }

  const retrying = Boolean(existingRefund);
  const orderReturnable =
    (order.status === "DELIVERED" && order.paymentStatus === "PAID") ||
    (retrying &&
      order.status === "DELIVERED" &&
      (order.paymentStatus === "REFUND_PENDING" ||
        order.paymentStatus === "REFUND_FAILED")) ||
    (retrying &&
      order.status === "RETURNED" &&
      (order.paymentStatus === "PAID" ||
        order.paymentStatus === "REFUND_PENDING" ||
        order.paymentStatus === "REFUND_FAILED"));

  if (!orderReturnable) {
    throw new AppError(
      "Only delivered orders with confirmed payment can have items returned.",
      "ORDER_NOT_RETURNABLE",
      409,
    );
  }

  if (item.returnPeriodDays <= 0) {
    throw new AppError(
      "This item is not eligible for returns.",
      "RETURN_NOT_AVAILABLE",
      409,
    );
  }

  if (!order.deliveredAt) {
    throw new AppError(
      "The delivery date is missing, so the return window cannot be verified.",
      "RETURN_WINDOW_UNAVAILABLE",
      409,
    );
  }

  const returnDeadline = new Date(
    order.deliveredAt.getTime() + item.returnPeriodDays * DAY_MS,
  );

  if (Date.now() > returnDeadline.getTime()) {
    throw new AppError(
      `The return window for this item closed on ${returnDeadline.toLocaleDateString(
        "en-IN",
        {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        },
      )}.`,
      "RETURN_WINDOW_EXPIRED",
      409,
    );
  }

  const returnReason = resolveReturnReasonInput({
    reasonCode: options.returnReasonCode,
    notes: options.returnNotes,
    reason,
  });
  const effectiveReason = returnReason.text.slice(0, 500);

  if (!order.checkout?.cashfreeOrderId) {
    throw new AppError(
      "This order has no Cashfree payment reference and cannot be refunded online.",
      "REFUND_NOT_AVAILABLE",
      409,
    );
  }

  if (
    order.checkout.cashfreeEnv &&
    order.checkout.cashfreeEnv !== getCashfreeEnvironment().toUpperCase()
  ) {
    throw new AppError(
      "This order belongs to a different payment environment.",
      "REFUND_ENV_MISMATCH",
      409,
    );
  }

  const checkoutStore = order.checkout.stores[0];
  if (!checkoutStore?.vendorId) {
    throw new AppError(
      "This order was not split to a Cashfree vendor. Refund it manually from Cashfree.",
      "REFUND_SPLIT_UNAVAILABLE",
      409,
    );
  }

  const itemAmount = round2(
    Number(item.total) - Number(item.discountAmount),
  );
  if (itemAmount <= 0) {
    throw new AppError(
      "This item has no refundable amount.",
      "REFUND_AMOUNT_INVALID",
      409,
    );
  }

  if (itemAmount - round2(Number(checkoutStore.totalAmount)) > 0.009) {
    throw new AppError(
      "The stored payment split does not cover this item.",
      "REFUND_SPLIT_MISMATCH",
      409,
    );
  }

  const alreadyRefunded = order.items.reduce((sum, entry) => {
    if (entry.id === item.id) return sum;
    const refund = entry.refund;
    if (
      refund &&
      (refund.status === "PENDING" ||
        refund.status === "PROCESSING" ||
        refund.status === "SUCCESS")
    ) {
      return sum + round2(Number(refund.amount));
    }
    return sum;
  }, 0);

  if (
    alreadyRefunded + itemAmount - round2(Number(checkoutStore.totalAmount)) >
    0.009
  ) {
    throw new AppError(
      "The refund amount would exceed the captured payment for this store.",
      "REFUND_AMOUNT_EXCEEDED",
      409,
    );
  }

  const refundSplits: CashfreeVendorSplit[] = [
    { vendor_id: checkoutStore.vendorId, amount: itemAmount },
  ];

  if (existingRefund?.merchantRefundId) {
    let previous: CashfreeRefundEntity | null = null;
    try {
      previous = await getCashfreeRefund(
        order.checkout.cashfreeOrderId,
        existingRefund.merchantRefundId,
      );
    } catch (error) {
      if (!(error instanceof CashfreeApiError) || error.status !== 404) {
        throw error;
      }
    }

    if (previous) {
      const previousStatus = mapRefundStatus(previous.refund_status);
      if (previousStatus !== "FAILED" && previousStatus !== "CANCELLED") {
        await applyRefundUpdate(previous);
        return previousStatus;
      }
    }
  }

  const refundId = existingRefund
    ? `rfi_${item.id.slice(-12)}_${existingRefund.updatedAt.getTime().toString(36)}`
    : `rfi_${item.id}`;
  const itemTitle =
    item.variant?.productGroup.title ?? item.variant?.name ?? "item";
  const trimmedReason = effectiveReason;
  const refundNote = (
    trimmedReason.length >= 3
      ? trimmedReason
      : `Return: ${itemTitle}`
  ).slice(0, 100);

  const refundEntity = await createCashfreeRefund(
    order.checkout.cashfreeOrderId,
    {
      refund_id: refundId,
      refund_amount: itemAmount,
      refund_note: refundNote,
      refund_splits: refundSplits,
    },
    refundId,
  );

  const status = mapRefundStatus(refundEntity.refund_status);
  const cfRefundId = refundEntity.cf_refund_id
    ? String(refundEntity.cf_refund_id)
    : null;
  const now = new Date();

  try {
    await prisma.$transaction(async (tx) => {
      const refundData = {
        checkoutId: order.checkout!.id,
        orderId: order.id,
        orderItemId: item.id,
        cfRefundId,
        merchantRefundId: refundId,
        cfOrderId: order.checkout!.cashfreeOrderId,
        amount: itemAmount,
        currency: order.currency,
        status,
        kind: "RETURN" as const,
        reason: effectiveReason || null,
        returnReasonCode: returnReason.code,
        returnFault: returnReason.fault,
        refundSplits: refundSplits as object,
        rawPayload: refundEntity as object,
        initiatedAt: now,
        completedAt: status === "SUCCESS" ? now : null,
      };

      let alreadySucceeded = false;
      let storedRefundId = existingRefund?.id ?? null;

      if (existingRefund) {
        const locked = await tx.$queryRaw<{ status: string }[]>`
          SELECT "status" FROM "Refund" WHERE "id" = ${existingRefund.id} FOR UPDATE
        `;
        alreadySucceeded = locked[0]?.status === "SUCCESS";

        if (locked[0]) {
          await tx.refund.update({
            where: { id: existingRefund.id },
            data: refundData,
          });
        } else {
          const created = await tx.refund.create({ data: refundData });
          storedRefundId = created.id;
        }
      } else {
        const created = await tx.refund.create({ data: refundData });
        storedRefundId = created.id;
      }

      if (options.buyerId && storedRefundId) {
        await createRefundNotification(tx, order.storeId, storedRefundId);
      }

      await syncOrderReturnStatus(tx, order.id);

      if (status === "SUCCESS" && !alreadySucceeded && order.settlement) {
        await applySettlementDeduction(
          tx,
          order.settlement.id,
          itemAmount,
          "RETURN",
        );
      }
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      const existing = await prisma.refund.findFirst({
        where: {
          OR: [
            ...(cfRefundId ? [{ cfRefundId }] : []),
            { merchantRefundId: refundId },
            { orderItemId: item.id },
          ],
        },
        select: { status: true },
      });
      if (existing) {
        await refreshStoreDailyStatSafely(order.storeId, order.createdAt);
        return existing.status;
      }
    }
    throw error;
  }

  await refreshStoreDailyStatSafely(order.storeId, order.createdAt);
  if (status === "SUCCESS") {
    queueStoreRatingRecompute(order.storeId, "return_refund_success");
  }
  return status;
};

/**
 * Applies a refund status webhook/response to local records. Idempotent.
 */
export const applyRefundUpdate = async (
  refundEntity: CashfreeRefundEntity,
) => {
  const cfRefundId = refundEntity.cf_refund_id
    ? String(refundEntity.cf_refund_id)
    : null;
  const orderId = refundEntity.order_id ?? null;
  const merchantRefundId = refundEntity.refund_id ?? null;
  const merchantOrderId =
    merchantRefundId?.startsWith("rf_") ? merchantRefundId.slice(3) : null;

  const refund = await prisma.refund.findFirst({
    where: {
      ...(cfRefundId
        ? { cfRefundId }
        : merchantRefundId
          ? { merchantRefundId }
          : merchantOrderId
            ? { orderId: merchantOrderId, cfOrderId: orderId ?? undefined }
            : orderId
              ? { checkout: { cashfreeOrderId: orderId } }
              : { id: "__no_match__" }),
    },
    orderBy: { createdAt: "desc" },
    include: { order: { include: { settlement: true } } },
  });

  if (!refund) return false;
  if (merchantOrderId && refund.orderId !== merchantOrderId) return false;
  if (orderId && refund.cfOrderId && refund.cfOrderId !== orderId) return false;
  if (
    merchantRefundId &&
    refund.merchantRefundId &&
    refund.merchantRefundId !== merchantRefundId
  ) {
    return false;
  }

  const incomingAmount = refundEntity.refund_amount;
  if (incomingAmount != null) {
    const amount = round2(Number(incomingAmount));
    if (
      !Number.isFinite(amount) ||
      Math.abs(amount - round2(Number(refund.amount))) > 0.009
    ) {
      console.error(
        `Refund webhook amount mismatch for ${refund.id}: expected ${refund.amount}, received ${incomingAmount}`,
      );
      return false;
    }
  }

  if (
    refundEntity.refund_currency &&
    refundEntity.refund_currency !== refund.currency
  ) {
    console.error(
      `Refund webhook currency mismatch for ${refund.id}: expected ${refund.currency}, received ${refundEntity.refund_currency}`,
    );
    return false;
  }

  const status = mapRefundStatus(refundEntity.refund_status);
  const now = new Date();

  // Webhooks can be delivered out of order. Never let a stale PENDING/FAILED
  // event overwrite a terminal success, or a stale PENDING event overwrite a
  // terminal failure.
  if (refund.status === "SUCCESS" && status !== "SUCCESS") return true;
  if (
    (refund.status === "FAILED" || refund.status === "CANCELLED") &&
    (status === "PENDING" || status === "PROCESSING")
  ) {
    return true;
  }

  await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ status: string }[]>`
      SELECT "status" FROM "Refund" WHERE "id" = ${refund.id} FOR UPDATE
    `;
    const previousStatus = locked[0]?.status ?? refund.status;

    if (previousStatus === "SUCCESS" && status !== "SUCCESS") return;
    if (
      (previousStatus === "FAILED" || previousStatus === "CANCELLED") &&
      (status === "PENDING" || status === "PROCESSING")
    ) {
      return;
    }

    await tx.refund.update({
      where: { id: refund.id },
      data: {
        cfRefundId: cfRefundId ?? refund.cfRefundId,
        merchantRefundId: merchantRefundId ?? refund.merchantRefundId,
        status,
        rawPayload: refundEntity as object,
        completedAt: status === "SUCCESS" ? now : refund.completedAt,
      },
    });

    if (refund.orderId) {
      if (refund.orderItemId) {
        await syncOrderReturnStatus(tx, refund.orderId);

        if (
          status === "SUCCESS" &&
          previousStatus !== "SUCCESS" &&
          refund.order?.settlement
        ) {
          await applySettlementDeduction(
            tx,
            refund.order.settlement.id,
            round2(Number(refund.amount)),
            "RETURN",
          );
        }
      } else {
        await tx.order.update({
          where: { id: refund.orderId },
          data: {
            paymentStatus: paymentStatusForRefund(status),
            refundedAt: status === "SUCCESS" ? now : null,
            refundReference:
              cfRefundId ??
              refundEntity.refund_id ??
              refund.order?.refundReference,
          },
        });

        if (refund.order?.settlement) {
          const settlement = refund.order.settlement;
          const refundKind: RefundRequestKind =
            refund.kind === "RETURN" ? "RETURN" : "CANCELLATION";
          const byBuyer = refund.order.cancelledBy === "BUYER";
          await tx.settlement.update({
            where: { id: settlement.id },
            data: {
              status: settlementStatusForRefund(refundKind, byBuyer),
            },
          });

          // The Cashfree refund can succeed after the cancel request, so the
          // settlement deduction is applied here for cancellations.
          if (
            status === "SUCCESS" &&
            previousStatus !== "SUCCESS" &&
            refundKind === "CANCELLATION"
          ) {
            await applySettlementDeduction(
              tx,
              settlement.id,
              round2(Number(refund.amount)),
              refundKind,
              byBuyer,
            );
          }
        }
      }
    }
  });

  if (refund.order) {
    await refreshStoreDailyStatSafely(
      refund.order.storeId,
      refund.order.createdAt,
    );
    if (
      refund.kind === "RETURN" &&
      status === "SUCCESS" &&
      refund.status !== "SUCCESS"
    ) {
      queueStoreRatingRecompute(
        refund.order.storeId,
        "return_refund_success",
      );
    }
  }

  return true;
};
