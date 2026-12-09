import prisma from "../db/prisma.js";
import {
  getCashfreeEnvironment,
  getCashfreeOrder,
  getCashfreeOrderPayments,
  getCashfreeRefund,
} from "../integrations/cashfree/client.js";
import type { CashfreePaymentEntity } from "../integrations/cashfree/types.js";
import { finalizeCheckout } from "./checkout.service.js";
import { applyRefundUpdate } from "./refund.service.js";

interface WebhookPayload {
  type?: string;
  event_type?: string;
  data?: {
    order?: { order_id?: string };
    payment?: CashfreePaymentEntity;
    refund?: Record<string, unknown>;
    [key: string]: unknown;
  };
  order_id?: string;
  [key: string]: unknown;
}

const pickSuccessfulPayment = (
  payments: CashfreePaymentEntity[],
): CashfreePaymentEntity | null =>
  payments
    .filter((payment) => payment.payment_status === "SUCCESS")
    .sort((a, b) => {
      const aTime = a.payment_time ? new Date(a.payment_time).getTime() : 0;
      const bTime = b.payment_time ? new Date(b.payment_time).getTime() : 0;
      return bTime - aTime;
    })[0] ?? null;

const eventOrderId = (payload: WebhookPayload): string | null =>
  payload.data?.order?.order_id ?? payload.order_id ?? null;

/**
 * Processes a persisted webhook event. Cashfree order status is re-fetched as
 * the authoritative source before any order is finalized.
 */
export const processWebhookEvent = async (eventId: string): Promise<void> => {
  const event = await prisma.webhookEvent.findUnique({ where: { id: eventId } });
  if (!event || event.processedAt) return;

  const payload = (event.rawBody ?? {}) as WebhookPayload;
  const eventType = String(payload.type ?? payload.event_type ?? "");
  const orderId = eventOrderId(payload);
  const cashfreeEnv = getCashfreeEnvironment().toUpperCase();

  try {
    if (eventType.includes("PAYMENT_SUCCESS") && orderId) {
      const checkout = await prisma.checkout.findFirst({
        where: { cashfreeOrderId: orderId, cashfreeEnv },
        select: { id: true },
      });

      if (checkout) {
        const cashfreeOrder = await getCashfreeOrder(orderId);

        if (cashfreeOrder.order_status === "PAID") {
          let payment: CashfreePaymentEntity | null = payload.data?.payment ?? null;
          try {
            const payments = await getCashfreeOrderPayments(orderId);
            payment = pickSuccessfulPayment(payments) ?? payment;
          } catch {
            // The order verification above already established PAID.
          }

          await finalizeCheckout(checkout.id, { payment, cashfreeOrder });
        }

        await prisma.webhookEvent.update({
          where: { id: event.id },
          data: { checkoutId: checkout.id },
        });
      }
    } else if (
      (eventType.includes("PAYMENT_FAILED") ||
        eventType.includes("PAYMENT_USER_DROPPED")) &&
      orderId
    ) {
      const checkout = await prisma.checkout.findFirst({
        where: {
          cashfreeOrderId: orderId,
          cashfreeEnv,
          status: "PENDING",
        },
        select: { id: true },
      });

      if (checkout) {
        await prisma.checkout.update({
          where: { id: checkout.id },
          data: { status: "FAILED" },
        });
        await prisma.webhookEvent.update({
          where: { id: event.id },
          data: { checkoutId: checkout.id },
        });
      }
    } else if (eventType.includes("REFUND")) {
      const refund = (payload.data?.refund ?? payload.data ?? {}) as {
        cf_refund_id?: string | number;
        refund_id?: string;
        order_id?: string;
        refund_status?: string;
        refund_amount?: number;
        refund_currency?: string;
        refund_note?: string;
        status_description?: string;
        refund_splits?: unknown;
        created_at?: string;
        processed_at?: string;
      };

      const refundOrderId = refund.order_id ?? orderId ?? undefined;
      let authoritativeRefund = refund;
      if (refundOrderId && refund.refund_id) {
        try {
          authoritativeRefund = (await getCashfreeRefund(
            refundOrderId,
            refund.refund_id,
          )) as typeof refund;
        } catch {
          // The signed webhook is still authoritative enough to apply, and
          // the worker will retry if the local refund is not present yet.
        }
      }

      const applied = await applyRefundUpdate({
        ...authoritativeRefund,
        order_id: authoritativeRefund.order_id ?? refundOrderId,
        refund_splits: authoritativeRefund.refund_splits as never,
      });

      if (!applied) {
        const merchantRefundId = String(refund.refund_id ?? "");
        if (merchantRefundId.startsWith("rf_")) {
          // Our refund row may not have been committed yet. Retrying is safe
          // and avoids silently losing the status update.
          throw new Error(
            "Refund record not found for verified refund webhook.",
          );
        }
        // A refund created manually in the Cashfree dashboard has no local
        // order to update. Ignore it instead of retrying forever.
        console.warn(
          `Ignoring Cashfree refund webhook not created by this app: ${merchantRefundId || "unknown"}`,
        );
      }

      if (refundOrderId) {
        const checkout = await prisma.checkout.findFirst({
          where: { cashfreeOrderId: refundOrderId, cashfreeEnv },
          select: { id: true },
        });
        if (checkout) {
          await prisma.webhookEvent.update({
            where: { id: event.id },
            data: { checkoutId: checkout.id },
          });
        }
      }
    }

    await prisma.webhookEvent.update({
      where: { id: event.id },
      data: { processedAt: new Date(), error: null },
    });
  } catch (error) {
    await prisma.webhookEvent.update({
      where: { id: event.id },
      data: {
        error:
          error instanceof Error
            ? error.message.slice(0, 500)
            : "Webhook processing failed.",
      },
    });
    throw error;
  }
};
