import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { serializeReturn, type ReturnListItem } from "./return.service.js";

const round2 = (n: number): number => Math.round(n * 100) / 100;

export type NotificationTypeValue =
  | "ORDER"
  | "REFUND"
  | "ORDER_ACCEPTANCE_REMINDER"
  | "ORDER_AUTO_CANCELLED";

export interface NotificationListItem {
  id: string;
  type: NotificationTypeValue;
  title: string;
  description: string;
  orderNumber: string;
  buyerName: string;
  amount: number;
  currency: string;
  refundId: string | null;
  refund: ReturnListItem | null;
  createdAt: string;
}

export interface NotificationFeed {
  notifications: NotificationListItem[];
  unreadCount: number;
}

export const createOrderNotification = async (
  tx: Prisma.TransactionClient,
  storeId: string,
  orderId: string,
) => {
  await tx.notification.upsert({
    where: { orderId_type: { orderId, type: "ORDER" } },
    update: {},
    create: { storeId, type: "ORDER", orderId },
  });
};

export const createOrderAcceptanceReminderNotification = async (
  tx: Prisma.TransactionClient,
  storeId: string,
  orderId: string,
) => {
  await tx.notification.upsert({
    where: {
      orderId_type: { orderId, type: "ORDER_ACCEPTANCE_REMINDER" },
    },
    update: {},
    create: {
      storeId,
      type: "ORDER_ACCEPTANCE_REMINDER",
      orderId,
    },
  });
};

export const createOrderAutoCancelledNotification = async (
  tx: Prisma.TransactionClient,
  storeId: string,
  orderId: string,
) => {
  await tx.notification.upsert({
    where: {
      orderId_type: { orderId, type: "ORDER_AUTO_CANCELLED" },
    },
    update: {},
    create: { storeId, type: "ORDER_AUTO_CANCELLED", orderId },
  });
};

export const createRefundNotification = async (
  tx: Prisma.TransactionClient,
  storeId: string,
  refundId: string,
) => {
  await tx.notification.upsert({
    where: { refundId },
    update: {},
    create: { storeId, type: "REFUND", refundId },
  });
};

interface RawNotificationRow {
  id: string;
  type: string;
  created_at: Date;
  unread_count: number;
  n_order_number: string | null;
  n_total_amount: unknown;
  n_currency: string | null;
  n_buyer_name: string | null;
  n_acceptance_deadline: Date | null;
  r_id: string | null;
  r_amount: unknown;
  r_currency: string | null;
  r_status: string | null;
  r_reason: string | null;
  r_cf_refund_id: string | null;
  r_initiated_at: Date | null;
  r_completed_at: Date | null;
  r_created_at: Date | null;
  r_order_number: string | null;
  r_order_status: string | null;
  r_cancelled_by: string | null;
  r_cancellation_reason: string | null;
  r_buyer_name: string | null;
  r_quantity: number | null;
  r_sku: string | null;
  r_variant_name: string | null;
  r_product_title: string | null;
}

export const getNotifications = async (
  storeId: string,
): Promise<NotificationFeed> => {
  const rows = await prisma.$queryRaw<RawNotificationRow[]>(Prisma.sql`
    SELECT
      n.id,
      n.type::text AS type,
      n."createdAt" AS created_at,
      (
        SELECT count(*)::int
        FROM "Notification" n2
        WHERE n2."storeId" = ${storeId} AND n2."seenAt" IS NULL
      ) AS unread_count,
      o."orderNumber" AS n_order_number,
      o."totalAmount" AS n_total_amount,
      o.currency AS n_currency,
      bu.name AS n_buyer_name,
      o."acceptanceDeadline" AS n_acceptance_deadline,
      r.id AS r_id,
      r.amount AS r_amount,
      r.currency AS r_currency,
      r.status::text AS r_status,
      r.reason AS r_reason,
      r."cfRefundId" AS r_cf_refund_id,
      r."initiatedAt" AS r_initiated_at,
      r."completedAt" AS r_completed_at,
      r."createdAt" AS r_created_at,
      ro."orderNumber" AS r_order_number,
      ro.status::text AS r_order_status,
      ro."cancelledBy"::text AS r_cancelled_by,
      ro."cancellationReason" AS r_cancellation_reason,
      ru.name AS r_buyer_name,
      oi.quantity AS r_quantity,
      COALESCE(oi.sku, v.sku) AS r_sku,
      v.name AS r_variant_name,
      pg.title AS r_product_title
    FROM "Notification" n
    LEFT JOIN "Order" o ON o.id = n."orderId"
    LEFT JOIN "User" bu ON bu.id = o."buyerId"
    LEFT JOIN "Refund" r ON r.id = n."refundId"
    LEFT JOIN "Order" ro ON ro.id = r."orderId"
    LEFT JOIN "User" ru ON ru.id = ro."buyerId"
    LEFT JOIN "OrderItem" oi ON oi.id = r."orderItemId"
    LEFT JOIN "ProductVariant" v ON v.id = oi."variantId"
    LEFT JOIN "ProductGroup" pg ON pg.id = v."productGroupId"
    WHERE n."storeId" = ${storeId} AND n."seenAt" IS NULL
    ORDER BY n."createdAt" DESC, n.id DESC
    LIMIT 50
  `);

  const notifications: NotificationListItem[] = [];

  for (const row of rows) {
    if (row.type === "REFUND" && row.r_id) {
      const refund = serializeReturn({
        id: row.r_id,
        amount: row.r_amount,
        currency: row.r_currency ?? "INR",
        status: row.r_status ?? "UNKNOWN",
        reason: row.r_reason,
        cfRefundId: row.r_cf_refund_id,
        initiatedAt: row.r_initiated_at,
        completedAt: row.r_completed_at,
        createdAt: row.r_created_at ?? row.created_at,
        order: row.r_order_number
          ? {
              orderNumber: row.r_order_number,
              status: row.r_order_status ?? "UNKNOWN",
              cancelledBy: row.r_cancelled_by,
              cancellationReason: row.r_cancellation_reason,
              buyer: row.r_buyer_name ? { name: row.r_buyer_name } : null,
            }
          : null,
        orderItem:
          row.r_quantity !== null
            ? {
                quantity: row.r_quantity,
                sku: row.r_sku,
                variant:
                  row.r_variant_name !== null &&
                  row.r_sku !== null &&
                  row.r_product_title !== null
                    ? {
                        sku: row.r_sku,
                        name: row.r_variant_name,
                        productGroup: { title: row.r_product_title },
                      }
                    : null,
              }
            : null,
      });
      notifications.push({
        id: row.id,
        type: "REFUND",
        title: "Refund requested",
        description: refund.itemName
          ? `${refund.buyerName} requested a return for ${refund.itemName}`
          : `${refund.buyerName} requested a refund for order ${refund.orderNumber}`,
        orderNumber: refund.orderNumber,
        buyerName: refund.buyerName,
        amount: refund.amount,
        currency: refund.currency,
        refundId: refund.id,
        refund,
        createdAt: row.created_at.toISOString(),
      });
      continue;
    }

    if (row.type === "ORDER" && row.n_order_number) {
      const buyerName = row.n_buyer_name ?? "Guest";
      notifications.push({
        id: row.id,
        type: "ORDER",
        title: "New order received",
        description: `${buyerName} placed order ${row.n_order_number}`,
        orderNumber: row.n_order_number,
        buyerName,
        amount: round2(Number(row.n_total_amount ?? 0)),
        currency: row.n_currency ?? "INR",
        refundId: null,
        refund: null,
        createdAt: row.created_at.toISOString(),
      });
      continue;
    }

    if (row.type === "ORDER_ACCEPTANCE_REMINDER" && row.n_order_number) {
      const buyerName = row.n_buyer_name ?? "Guest";
      const deadlineText = row.n_acceptance_deadline
        ? row.n_acceptance_deadline.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "numeric",
            minute: "2-digit",
            timeZone: "Asia/Kolkata",
          })
        : null;
      notifications.push({
        id: row.id,
        type: "ORDER_ACCEPTANCE_REMINDER",
        title: "Order waiting for acceptance",
        description: deadlineText
          ? `Accept or cancel order ${row.n_order_number} by ${deadlineText} to avoid automatic cancellation.`
          : `Accept or cancel order ${row.n_order_number} to avoid automatic cancellation.`,
        orderNumber: row.n_order_number,
        buyerName,
        amount: round2(Number(row.n_total_amount ?? 0)),
        currency: row.n_currency ?? "INR",
        refundId: null,
        refund: null,
        createdAt: row.created_at.toISOString(),
      });
      continue;
    }

    if (row.type === "ORDER_AUTO_CANCELLED" && row.n_order_number) {
      const buyerName = row.n_buyer_name ?? "Guest";
      notifications.push({
        id: row.id,
        type: "ORDER_AUTO_CANCELLED",
        title: "Order automatically cancelled",
        description: `Order ${row.n_order_number} was cancelled because it was not accepted within 48 hours. The buyer's refund has been started.`,
        orderNumber: row.n_order_number,
        buyerName,
        amount: round2(Number(row.n_total_amount ?? 0)),
        currency: row.n_currency ?? "INR",
        refundId: null,
        refund: null,
        createdAt: row.created_at.toISOString(),
      });
    }
  }

  return {
    notifications,
    unreadCount: rows[0]?.unread_count ?? 0,
  };
};

export const markNotificationSeen = async (
  storeId: string,
  notificationId: string,
): Promise<number> => {
  const result = await prisma.notification.updateMany({
    where: { id: notificationId, storeId, seenAt: null },
    data: { seenAt: new Date() },
  });
  return result.count;
};

export const markAllNotificationsSeen = async (
  storeId: string,
): Promise<number> => {
  const result = await prisma.notification.updateMany({
    where: { storeId, seenAt: null },
    data: { seenAt: new Date() },
  });
  return result.count;
};
