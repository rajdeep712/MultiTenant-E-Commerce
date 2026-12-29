import type { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import {
  sendOrderAcceptanceReminderEmail,
  sendOrderAutoCancelledEmail,
} from "./email.service.js";
import { createOrderAcceptanceReminderNotification } from "./notification.service.js";
import { initiateOrderRefund } from "./refund.service.js";

export const AUTO_ACCEPTANCE_SLA_REASON = "Not accepted within 48 hours";
const REMINDER_AFTER_MS = 24 * 60 * 60 * 1000;
const STALE_CLAIM_AFTER_MS = 10 * 60 * 1000;

const slaOrderSelect = {
  id: true,
  storeId: true,
  orderNumber: true,
  status: true,
  paymentStatus: true,
  confirmedOnceAt: true,
  paidAt: true,
  totalAmount: true,
  currency: true,
  acceptanceDeadline: true,
  acceptanceReminderSentAt: true,
  acceptanceSlaClaimedAt: true,
  acceptanceAutoCancelledEmailSentAt: true,
  cancellationSource: true,
  buyer: { select: { name: true } },
  store: {
    select: {
      name: true,
      owner: { select: { name: true, email: true } },
    },
  },
} satisfies Prisma.OrderSelect;

type SlaOrder = Prisma.OrderGetPayload<{ select: typeof slaOrderSelect }>;

const round2 = (value: unknown): number => Math.round(Number(value) * 100) / 100;

export interface AcceptanceSlaActionResult {
  action: "reminder" | "auto_cancel" | "skipped";
  reason?: string;
  emailSent?: boolean;
  notificationCreated?: boolean;
  cancelled?: boolean;
  refundStatus?: string;
}

const orderUrlData = (order: SlaOrder) => ({
  to: order.store.owner?.email ?? null,
  sellerName: order.store.owner?.name ?? order.store.name,
  storeName: order.store.name,
  orderNumber: order.orderNumber,
  buyerName: order.buyer?.name ?? "Guest",
  amount: round2(order.totalAmount),
  currency: order.currency,
});

const sendAutoCancelledEmailIfNeeded = async (
  orderId: string,
): Promise<{ sent: boolean; skipped: boolean }> => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: slaOrderSelect,
  });

  if (
    !order ||
    order.status !== "CANCELLED" ||
    order.cancellationSource !== "AUTO_ACCEPTANCE_SLA" ||
    order.acceptanceAutoCancelledEmailSentAt
  ) {
    return { sent: false, skipped: true };
  }

  const claimAt = new Date();
  const claimed = await prisma.order.updateMany({
    where: {
      id: order.id,
      status: "CANCELLED",
      cancellationSource: "AUTO_ACCEPTANCE_SLA",
      acceptanceAutoCancelledEmailSentAt: null,
    },
    data: { acceptanceAutoCancelledEmailSentAt: claimAt },
  });
  if (claimed.count === 0) return { sent: false, skipped: true };

  const recipient = order.store.owner?.email;
  if (!recipient) {
    return { sent: false, skipped: false };
  }

  const result = await sendOrderAutoCancelledEmail({
    ...orderUrlData(order),
    to: recipient,
  });
  if (!result.success) {
    await prisma.order.updateMany({
      where: { id: order.id, acceptanceAutoCancelledEmailSentAt: claimAt },
      data: { acceptanceAutoCancelledEmailSentAt: null },
    });
    throw new Error(
      `Could not send auto-cancellation email: ${result.error ?? "unknown error"}`,
    );
  }

  return { sent: true, skipped: false };
};

export const handleAcceptanceReminder = async (
  orderId: string,
): Promise<AcceptanceSlaActionResult> => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: slaOrderSelect,
  });
  if (!order) return { action: "skipped", reason: "order_not_found" };

  if (
    order.status !== "PENDING" ||
    order.paymentStatus !== "PAID" ||
    order.confirmedOnceAt ||
    !order.acceptanceDeadline ||
    order.acceptanceReminderSentAt
  ) {
    return { action: "skipped", reason: "not_eligible" };
  }

  const now = new Date();
  if (order.acceptanceDeadline.getTime() <= now.getTime()) {
    return { action: "skipped", reason: "deadline_passed" };
  }

  const reminderAt = order.paidAt
    ? new Date(order.paidAt.getTime() + REMINDER_AFTER_MS)
    : new Date(order.acceptanceDeadline.getTime() - REMINDER_AFTER_MS);
  if (now.getTime() < reminderAt.getTime()) {
    return { action: "skipped", reason: "reminder_not_due" };
  }

  const claimAt = now;
  let claimed = false;
  await prisma.$transaction(async (tx) => {
    const result = await tx.order.updateMany({
      where: {
        id: order.id,
        status: "PENDING",
        paymentStatus: "PAID",
        confirmedOnceAt: null,
        acceptanceReminderSentAt: null,
        acceptanceDeadline: { gt: now },
      },
      data: { acceptanceReminderSentAt: claimAt },
    });
    if (result.count === 0) return;

    await createOrderAcceptanceReminderNotification(
      tx,
      order.storeId,
      order.id,
    );
    claimed = true;
  });

  if (!claimed) return { action: "skipped", reason: "already_handled" };

  const recipient = order.store.owner?.email;
  let emailSent = false;
  if (recipient) {
    const result = await sendOrderAcceptanceReminderEmail({
      ...orderUrlData(order),
      to: recipient,
      deadline: order.acceptanceDeadline,
    });
    if (!result.success) {
      await prisma.order.updateMany({
        where: { id: order.id, acceptanceReminderSentAt: claimAt },
        data: { acceptanceReminderSentAt: null },
      });
      throw new Error(
        `Could not send acceptance reminder email: ${result.error ?? "unknown error"}`,
      );
    }
    emailSent = true;
  }

  return {
    action: "reminder",
    notificationCreated: true,
    emailSent,
  };
};

export const handleAcceptanceAutoCancel = async (
  orderId: string,
): Promise<AcceptanceSlaActionResult> => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: slaOrderSelect,
  });
  if (!order) return { action: "skipped", reason: "order_not_found" };

  if (
    order.status === "CANCELLED" &&
    order.cancellationSource === "AUTO_ACCEPTANCE_SLA"
  ) {
    const email = await sendAutoCancelledEmailIfNeeded(order.id);
    return {
      action: "auto_cancel",
      cancelled: true,
      emailSent: email.sent,
    };
  }

  if (
    order.status !== "PENDING" ||
    order.paymentStatus !== "PAID" ||
    order.confirmedOnceAt ||
    !order.acceptanceDeadline
  ) {
    return { action: "skipped", reason: "not_eligible" };
  }

  const now = new Date();
  if (order.acceptanceDeadline.getTime() > now.getTime()) {
    return { action: "skipped", reason: "not_due" };
  }

  const staleBefore = new Date(now.getTime() - STALE_CLAIM_AFTER_MS);
  const claimAt = now;
  const claim = await prisma.order.updateMany({
    where: {
      id: order.id,
      status: "PENDING",
      paymentStatus: "PAID",
      confirmedOnceAt: null,
      acceptanceDeadline: { lte: now },
      OR: [
        { acceptanceSlaClaimedAt: null },
        { acceptanceSlaClaimedAt: { lt: staleBefore } },
      ],
    },
    data: { acceptanceSlaClaimedAt: claimAt },
  });

  if (claim.count === 0) {
    const latest = await prisma.order.findUnique({
      where: { id: order.id },
      select: { status: true, cancellationSource: true },
    });
    if (
      latest?.status === "CANCELLED" &&
      latest.cancellationSource === "AUTO_ACCEPTANCE_SLA"
    ) {
      const email = await sendAutoCancelledEmailIfNeeded(order.id);
      return {
        action: "auto_cancel",
        cancelled: true,
        emailSent: email.sent,
      };
    }
    return { action: "skipped", reason: "already_claimed_or_handled" };
  }

  let refundStatus: string;
  try {
    refundStatus = await initiateOrderRefund(
      order.storeId,
      order.orderNumber,
      AUTO_ACCEPTANCE_SLA_REASON,
      {
        kind: "CANCELLATION",
        cancellationSource: "AUTO_ACCEPTANCE_SLA",
      },
    );
  } catch (error) {
    await prisma.order.updateMany({
      where: {
        id: order.id,
        status: "PENDING",
        acceptanceSlaClaimedAt: claimAt,
      },
      data: { acceptanceSlaClaimedAt: null },
    });
    throw error;
  }

  const latest = await prisma.order.findUnique({
    where: { id: order.id },
    select: { status: true, cancellationSource: true },
  });

  if (
    latest?.status === "CANCELLED" &&
    latest.cancellationSource === "AUTO_ACCEPTANCE_SLA"
  ) {
    const email = await sendAutoCancelledEmailIfNeeded(order.id);
    return {
      action: "auto_cancel",
      cancelled: true,
      refundStatus,
      emailSent: email.sent,
    };
  }

  return {
    action: "auto_cancel",
    cancelled: false,
    refundStatus,
    reason: "another_cancellation_path_won",
  };
};

export interface AcceptanceSlaSweepResult {
  remindersSent: number;
  autoCancelled: number;
  autoCancelEmailsSent: number;
  failed: number;
}

export const reconcileOrderAcceptanceSla =
  async (): Promise<AcceptanceSlaSweepResult> => {
    const now = new Date();
    const reminderCutoff = new Date(now.getTime() - REMINDER_AFTER_MS);
    const staleBefore = new Date(now.getTime() - STALE_CLAIM_AFTER_MS);

    const [reminderOrders, autoCancelOrders, emailOrders] = await Promise.all([
      prisma.order.findMany({
        where: {
          status: "PENDING",
          paymentStatus: "PAID",
          confirmedOnceAt: null,
          acceptanceDeadline: { gt: now },
          acceptanceReminderSentAt: null,
          paidAt: { lte: reminderCutoff },
        },
        select: { id: true },
      }),
      prisma.order.findMany({
        where: {
          status: "PENDING",
          paymentStatus: "PAID",
          confirmedOnceAt: null,
          acceptanceDeadline: { lte: now },
          OR: [
            { acceptanceSlaClaimedAt: null },
            { acceptanceSlaClaimedAt: { lt: staleBefore } },
          ],
        },
        select: { id: true },
      }),
      prisma.order.findMany({
        where: {
          status: "CANCELLED",
          cancellationSource: "AUTO_ACCEPTANCE_SLA",
          acceptanceAutoCancelledEmailSentAt: null,
        },
        select: { id: true },
      }),
    ]);

    const result: AcceptanceSlaSweepResult = {
      remindersSent: 0,
      autoCancelled: 0,
      autoCancelEmailsSent: 0,
      failed: 0,
    };

    for (const order of reminderOrders) {
      try {
        const outcome = await handleAcceptanceReminder(order.id);
        if (outcome.action === "reminder") result.remindersSent += 1;
      } catch (error) {
        result.failed += 1;
        console.error(
          `Acceptance reminder failed for order ${order.id}:`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    for (const order of autoCancelOrders) {
      try {
        const outcome = await handleAcceptanceAutoCancel(order.id);
        if (outcome.action === "auto_cancel" && outcome.cancelled) {
          result.autoCancelled += 1;
        }
      } catch (error) {
        result.failed += 1;
        console.error(
          `Acceptance auto-cancel failed for order ${order.id}:`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    for (const order of emailOrders) {
      try {
        const email = await sendAutoCancelledEmailIfNeeded(order.id);
        if (email.sent) result.autoCancelEmailsSent += 1;
      } catch (error) {
        result.failed += 1;
        console.error(
          `Auto-cancel email retry failed for order ${order.id}:`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    return result;
  };
