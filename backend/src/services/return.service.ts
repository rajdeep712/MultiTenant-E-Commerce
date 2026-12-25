import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";

const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface ReturnListItem {
  id: string;
  orderNumber: string;
  orderStatus: string;
  cancelledBy: "SELLER" | "BUYER" | null;
  buyerName: string;
  itemName: string | null;
  itemSku: string | null;
  quantity: number | null;
  amount: number;
  currency: string;
  status: string;
  reason: string | null;
  reference: string | null;
  requestedAt: string;
  completedAt: string | null;
}

export interface ReturnsPage {
  returns: ReturnListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const returnRefundSelect = {
  id: true,
  amount: true,
  currency: true,
  status: true,
  reason: true,
  cfRefundId: true,
  initiatedAt: true,
  completedAt: true,
  createdAt: true,
  order: {
    select: {
      orderNumber: true,
      status: true,
      cancelledBy: true,
      cancellationReason: true,
      buyer: { select: { name: true } },
    },
  },
  orderItem: {
    select: {
      quantity: true,
      variant: {
        select: {
          sku: true,
          name: true,
          productGroup: { select: { title: true } },
        },
      },
    },
  },
} satisfies Prisma.RefundSelect;

type ReturnRefundRow = Prisma.RefundGetPayload<{
  select: typeof returnRefundSelect;
}>;

export const serializeReturn = (row: ReturnRefundRow): ReturnListItem => {
  const variant = row.orderItem?.variant;
  const itemName =
    variant && variant.name.includes(variant.productGroup.title)
      ? variant.name
      : variant
        ? `${variant.productGroup.title} · ${variant.name}`
        : null;

  const isCancelled = row.order?.status === "CANCELLED";
  const cancelledBy =
    isCancelled &&
    (row.order?.cancelledBy === "SELLER" ||
      row.order?.cancelledBy === "BUYER")
      ? row.order.cancelledBy
      : null;
  const cancellationReason = row.order?.cancellationReason?.trim() || null;
  const reason = isCancelled
    ? (cancellationReason ?? row.reason)
    : row.reason;

  return {
    id: row.id,
    orderNumber: row.order?.orderNumber ?? "Unknown order",
    orderStatus: row.order?.status ?? "UNKNOWN",
    cancelledBy,
    buyerName: row.order?.buyer?.name ?? "Guest",
    itemName: itemName || null,
    itemSku: variant?.sku ?? null,
    quantity: row.orderItem?.quantity ?? null,
    amount: round2(Number(row.amount)),
    currency: row.currency,
    status: row.status,
    reason,
    reference: row.cfRefundId,
    requestedAt: (row.initiatedAt ?? row.createdAt).toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
  };
};

export const getReturns = async (
  storeId: string,
  options: { page: number; limit: number },
): Promise<ReturnsPage> => {
  const { page, limit } = options;
  const where = { order: { is: { storeId } } };

  const [rows, total] = await Promise.all([
    prisma.refund.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: returnRefundSelect,
    }),
    prisma.refund.count({ where }),
  ]);

  return {
    returns: rows.map(serializeReturn),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};
