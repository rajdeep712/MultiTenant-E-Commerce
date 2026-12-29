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

export interface ReturnRefundInput {
  id: string;
  amount: unknown;
  currency: string;
  status: string;
  reason: string | null;
  cfRefundId: string | null;
  initiatedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  order: {
    orderNumber: string;
    status: string;
    cancelledBy: string | null;
    cancellationReason: string | null;
    buyer: { name: string } | null;
  } | null;
  orderItem: {
    quantity: number;
    sku?: string | null;
    variant: {
      sku: string;
      name: string;
      productGroup: { title: string };
    } | null;
  } | null;
}

export const serializeReturn = (row: ReturnRefundInput): ReturnListItem => {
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
    itemSku: row.orderItem?.sku ?? variant?.sku ?? null,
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

interface RawReturnRow {
  id: string;
  amount: unknown;
  currency: string;
  status: string;
  reason: string | null;
  cf_refund_id: string | null;
  initiated_at: Date | null;
  completed_at: Date | null;
  created_at: Date;
  order_number: string;
  order_status: string;
  cancelled_by: string | null;
  cancellation_reason: string | null;
  buyer_name: string | null;
  quantity: number | null;
  sku: string | null;
  variant_name: string | null;
  product_title: string | null;
}

const toReturnRefundInput = (row: RawReturnRow): ReturnRefundInput => ({
  id: row.id,
  amount: row.amount,
  currency: row.currency,
  status: row.status,
  reason: row.reason,
  cfRefundId: row.cf_refund_id,
  initiatedAt: row.initiated_at,
  completedAt: row.completed_at,
  createdAt: row.created_at,
  order: {
    orderNumber: row.order_number,
    status: row.order_status,
    cancelledBy: row.cancelled_by,
    cancellationReason: row.cancellation_reason,
    buyer: row.buyer_name ? { name: row.buyer_name } : null,
  },
  orderItem:
    row.quantity !== null
      ? {
          quantity: row.quantity,
          sku: row.sku,
          variant:
            row.variant_name !== null &&
            row.sku !== null &&
            row.product_title !== null
              ? {
                  sku: row.sku,
                  name: row.variant_name,
                  productGroup: { title: row.product_title },
                }
              : null,
        }
      : null,
});

export const getReturns = async (
  storeId: string,
  options: { page: number; limit: number },
): Promise<ReturnsPage> => {
  const { page, limit } = options;

  const [rows, total] = await Promise.all([
    prisma.$queryRaw<RawReturnRow[]>(Prisma.sql`
      SELECT
        r.id,
        r.amount,
        r.currency,
        r.status::text AS status,
        r.reason,
        r."cfRefundId" AS cf_refund_id,
        r."initiatedAt" AS initiated_at,
        r."completedAt" AS completed_at,
        r."createdAt" AS created_at,
        o."orderNumber" AS order_number,
        o.status::text AS order_status,
        o."cancelledBy"::text AS cancelled_by,
        o."cancellationReason" AS cancellation_reason,
        u.name AS buyer_name,
        oi.quantity,
        COALESCE(oi.sku, v.sku) AS sku,
        v.name AS variant_name,
        pg.title AS product_title
      FROM "Refund" r
      JOIN "Order" o ON o.id = r."orderId"
      LEFT JOIN "User" u ON u.id = o."buyerId"
      LEFT JOIN "OrderItem" oi ON oi.id = r."orderItemId"
      LEFT JOIN "ProductVariant" v ON v.id = oi."variantId"
      LEFT JOIN "ProductGroup" pg ON pg.id = v."productGroupId"
      WHERE o."storeId" = ${storeId}
      ORDER BY r."createdAt" DESC, r.id DESC
      LIMIT ${limit}::int OFFSET ${(page - 1) * limit}::int
    `),
    prisma.refund.count({ where: { order: { is: { storeId } } } }),
  ]);

  return {
    returns: rows.map((row) => serializeReturn(toReturnRefundInput(row))),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};
