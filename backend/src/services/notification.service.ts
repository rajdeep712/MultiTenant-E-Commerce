import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import {
  returnRefundSelect,
  serializeReturn,
  type ReturnListItem,
} from "./return.service.js";

const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface NotificationListItem {
  id: string;
  type: "ORDER" | "REFUND";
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
    where: { orderId },
    update: {},
    create: { storeId, type: "ORDER", orderId },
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

export const getNotifications = async (
  storeId: string,
): Promise<NotificationFeed> => {
  const where = { storeId, seenAt: null };

  const [rows, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        type: true,
        createdAt: true,
        order: {
          select: {
            orderNumber: true,
            totalAmount: true,
            currency: true,
            buyer: { select: { name: true } },
          },
        },
        refund: { select: returnRefundSelect },
      },
    }),
    prisma.notification.count({ where }),
  ]);

  const notifications: NotificationListItem[] = [];

  for (const row of rows) {
    if (row.type === "REFUND" && row.refund) {
      const refund = serializeReturn(row.refund);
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
        createdAt: row.createdAt.toISOString(),
      });
      continue;
    }

    if (row.type === "ORDER" && row.order) {
      const buyerName = row.order.buyer?.name ?? "Guest";
      notifications.push({
        id: row.id,
        type: "ORDER",
        title: "New order received",
        description: `${buyerName} placed order ${row.order.orderNumber}`,
        orderNumber: row.order.orderNumber,
        buyerName,
        amount: round2(Number(row.order.totalAmount)),
        currency: row.order.currency,
        refundId: null,
        refund: null,
        createdAt: row.createdAt.toISOString(),
      });
    }
  }

  return { notifications, unreadCount };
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
