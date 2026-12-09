import prisma from "../db/prisma.js";
import {
  createCashfreeRefund,
  getCashfreeEnvironment,
} from "../integrations/cashfree/client.js";
import type {
  CashfreeRefundEntity,
  CashfreeVendorSplit,
} from "../integrations/cashfree/types.js";
import { AppError } from "../utils/appError.js";

const round2 = (n: number): number => Math.round(n * 100) / 100;

const mapRefundStatus = (
  status: string | undefined,
): "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED" | "CANCELLED" => {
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
  status: "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED" | "CANCELLED",
): "REFUND_PENDING" | "REFUNDED" | "REFUND_FAILED" => {
  if (status === "SUCCESS") return "REFUNDED";
  if (status === "FAILED" || status === "CANCELLED") return "REFUND_FAILED";
  return "REFUND_PENDING";
};

const settlementStatusForRefund = (
  currentStatus: string,
): "REVERSED" | "CANCELLED" =>
  currentStatus === "SUCCESS" || currentStatus === "REVERSED"
    ? "REVERSED"
    : "CANCELLED";

const DAY_MS = 24 * 60 * 60 * 1000;

export type RefundRequestKind = "CANCELLATION" | "RETURN";

interface RefundRequestOptions {
  kind?: RefundRequestKind;
  /** When supplied, the order must belong to this buyer. */
  buyerId?: string;
}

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
        take: 1,
        select: { status: true },
      },
    },
  });

  if (!order) {
    throw new AppError("Order not found.", "ORDER_NOT_FOUND", 404);
  }

  const terminalStatus = kind === "RETURN" ? "RETURNED" : "CANCELLED";
  if (order.status === terminalStatus && order.refunds[0]) {
    // A double-click must not create a second Cashfree refund request.
    return order.refunds[0].status;
  }

  if (kind === "RETURN") {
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
          { day: "numeric", month: "short", year: "numeric" },
        )}.`,
        "RETURN_WINDOW_EXPIRED",
        409,
      );
    }
  } else if (order.status !== "PENDING" || order.paymentStatus !== "PAID") {
    throw new AppError(
      "Only pending orders with confirmed payment can be cancelled.",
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
  const trimmedReason = reason?.trim() ?? "";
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
      await tx.refund.create({
        data: {
          checkoutId: order.checkout!.id,
          orderId: order.id,
          cfRefundId,
          cfOrderId: order.checkout!.cashfreeOrderId,
          amount: order.totalAmount,
          currency: order.currency,
          status,
          reason: reason?.trim() || null,
          refundSplits: refundSplits as object,
          rawPayload: refundEntity as object,
          initiatedAt: now,
          completedAt: status === "SUCCESS" ? now : null,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: kind === "RETURN" ? "RETURNED" : "CANCELLED",
          paymentStatus: paymentStatusForRefund(status),
          cancelledAt: now,
          refundReference: cfRefundId ?? refundId,
          refundedAt: status === "SUCCESS" ? now : null,
          cancellationReason: reason?.trim() || null,
        },
      });

      if (order.settlement) {
        await tx.settlement.update({
          where: { id: order.settlement.id },
          data: {
            status: settlementStatusForRefund(order.settlement.status),
          },
        });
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
      if (existing) return existing.status;
    }
    throw error;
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
    await tx.refund.update({
      where: { id: refund.id },
      data: {
        cfRefundId: cfRefundId ?? refund.cfRefundId,
        status,
        rawPayload: refundEntity as object,
        completedAt: status === "SUCCESS" ? now : refund.completedAt,
      },
    });

    if (refund.orderId) {
      await tx.order.update({
        where: { id: refund.orderId },
        data: {
          paymentStatus: paymentStatusForRefund(status),
          refundedAt: status === "SUCCESS" ? now : null,
          refundReference:
            cfRefundId ?? refundEntity.refund_id ?? refund.order?.refundReference,
        },
      });

      if (refund.order?.settlement) {
        await tx.settlement.update({
          where: { id: refund.order.settlement.id },
          data: {
            status: settlementStatusForRefund(refund.order.settlement.status),
          },
        });
      }
    }
  });

  return true;
};
