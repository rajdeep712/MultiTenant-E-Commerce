import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { initiateOrderRefund } from "./refund.service.js";
import { queueStoreRatingRecompute } from "./storeRating.service.js";
import {
  loadStoreDailyStats,
  type StoreDayStat,
} from "./storeDailyStat.service.js";
import {
  getAnalyticsWindow,
  resolveStoreAnalyticsRange,
  type AnalyticsRange,
  type AnalyticsWindow,
} from "./analytics-window.service.js";

export type { AnalyticsRange, AnalyticsWindow };

const DAY_MS = 24 * 60 * 60 * 1000;
const EXCLUDED_REVENUE_STATUSES = ["CANCELLED", "RETURNED"] as const;

const round2 = (n: number): number => Math.round(n * 100) / 100;

const daysAgo = (days: number, from = new Date()): Date =>
  new Date(from.getTime() - days * DAY_MS);

const pctChange = (current: number, previous: number): number => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return round2(((current - previous) / previous) * 100);
};

const relativeTime = (date: Date, now = new Date()): string => {
  const diff = Math.max(0, now.getTime() - date.getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months === 1 ? "" : "s"} ago`;
};

export interface Metric {
  value: number;
  change: number;
}

export interface DashboardStats {
  revenue: Metric;
  orders: Metric;
  visitors: Metric;
  conversion: Metric;
}

export interface UserStoreSummary {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string;
}

export const getUserStores = async (
  userId: string,
): Promise<UserStoreSummary[]> => {
  const rows = await prisma.$queryRaw<
    Array<{
      id: string;
      name: string;
      slug: string;
      logo: string | null;
      role: string;
    }>
  >(Prisma.sql`
    SELECT
      s.id,
      s.name,
      s.slug,
      s.logo,
      'OWNER'::text AS role,
      s."createdAt" AS sort_at,
      0 AS group_order
    FROM "Store" s
    WHERE s."ownerId" = ${userId}
    UNION ALL
    SELECT
      st.id,
      st.name,
      st.slug,
      st.logo,
      sm.role::text AS role,
      sm."joinedAt" AS sort_at,
      1 AS group_order
    FROM "StoreMember" sm
    JOIN "Store" st ON st.id = sm."storeId"
    WHERE sm."userId" = ${userId}
    ORDER BY group_order ASC, sort_at ASC
  `);

  const byId = new Map<string, UserStoreSummary>();
  for (const row of rows) {
    if (!byId.has(row.id)) {
      byId.set(row.id, {
        id: row.id,
        name: row.name,
        slug: row.slug,
        logo: row.logo,
        role: row.role,
      });
    }
  }
  return [...byId.values()];
};

export const getDashboardStats = async (
  storeId: string,
): Promise<DashboardStats> => {
  const now = new Date();
  const last30 = daysAgo(30, now);
  const prev60 = daysAgo(60, now);

  const rows = await prisma.$queryRaw<
    Array<{
      revenue_all: unknown;
      revenue_30: unknown;
      revenue_prev_30: unknown;
      orders_all: number;
      orders_30: number;
      orders_prev_30: number;
      visitors_30: number;
      visitors_prev_30: number;
    }>
  >(Prisma.sql`
    SELECT
      COALESCE(SUM(o."totalAmount") FILTER (
        WHERE o.status::text NOT IN ('CANCELLED', 'RETURNED')
      ), 0) AS revenue_all,
      COALESCE(SUM(o."totalAmount") FILTER (
        WHERE o.status::text NOT IN ('CANCELLED', 'RETURNED')
          AND o."createdAt" >= ${last30}
      ), 0) AS revenue_30,
      COALESCE(SUM(o."totalAmount") FILTER (
        WHERE o.status::text NOT IN ('CANCELLED', 'RETURNED')
          AND o."createdAt" >= ${prev60}
          AND o."createdAt" < ${last30}
      ), 0) AS revenue_prev_30,
      count(*)::int AS orders_all,
      count(*) FILTER (WHERE o."createdAt" >= ${last30})::int AS orders_30,
      count(*) FILTER (
        WHERE o."createdAt" >= ${prev60} AND o."createdAt" < ${last30}
      )::int AS orders_prev_30,
      (
        SELECT count(DISTINCT e."visitorId")::int
        FROM "StoreAnalyticsEvent" e
        WHERE e."storeId" = ${storeId}
          AND e."createdAt" >= ${last30}
      ) AS visitors_30,
      (
        SELECT count(DISTINCT e."visitorId")::int
        FROM "StoreAnalyticsEvent" e
        WHERE e."storeId" = ${storeId}
          AND e."createdAt" >= ${prev60}
          AND e."createdAt" < ${last30}
      ) AS visitors_prev_30
    FROM "Order" o
    WHERE o."storeId" = ${storeId}
  `);

  const row = rows[0];
  const revenueAll = Number(row?.revenue_all ?? 0);
  const revenue30 = Number(row?.revenue_30 ?? 0);
  const revenuePrev30 = Number(row?.revenue_prev_30 ?? 0);
  const ordersAll = row?.orders_all ?? 0;
  const orders30 = row?.orders_30 ?? 0;
  const ordersPrev30 = row?.orders_prev_30 ?? 0;
  const visitors30 = row?.visitors_30 ?? 0;
  const visitorsPrev30 = row?.visitors_prev_30 ?? 0;

  const conversion30 = visitors30 > 0 ? (orders30 / visitors30) * 100 : 0;
  const conversionPrev30 =
    visitorsPrev30 > 0 ? (ordersPrev30 / visitorsPrev30) * 100 : 0;

  return {
    revenue: {
      value: round2(revenueAll),
      change: pctChange(revenue30, revenuePrev30),
    },
    orders: {
      value: ordersAll,
      change: pctChange(orders30, ordersPrev30),
    },
    visitors: {
      value: visitors30,
      change: pctChange(visitors30, visitorsPrev30),
    },
    conversion: {
      value: round2(conversion30),
      change: pctChange(conversion30, conversionPrev30),
    },
  };
};

export interface RevenuePoint {
  month: string;
  revenue: number;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export const getRevenueTrend = async (
  storeId: string,
): Promise<RevenuePoint[]> => {
  const year = new Date().getFullYear();
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year + 1, 0, 1));

  const orders = await prisma.order.findMany({
    where: {
      storeId,
      status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
      createdAt: { gte: start, lt: end },
    },
    select: { createdAt: true, totalAmount: true },
  });

  const totals = new Array(12).fill(0);
  for (const order of orders) {
    const monthIndex = order.createdAt.getMonth();
    totals[monthIndex] += Number(order.totalAmount);
  }

  return MONTHS.map((month, i) => ({ month, revenue: round2(totals[i]) }));
};

export interface OrdersDay {
  day: string;
  orders: number;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const getOrdersWeek = async (storeId: string): Promise<OrdersDay[]> => {
  const now = new Date();
  const jsDay = now.getDay();
  const mondayOffset = (jsDay + 6) % 7;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - mondayOffset);
  const nextMonday = new Date(monday);
  nextMonday.setDate(nextMonday.getDate() + 7);

  const orders = await prisma.order.findMany({
    where: { storeId, createdAt: { gte: monday, lt: nextMonday } },
    select: { createdAt: true },
  });

  const counts = new Array(7).fill(0);
  for (const order of orders) {
    const index = (order.createdAt.getDay() + 6) % 7;
    counts[index] += 1;
  }

  return WEEKDAYS.map((day, i) => ({ day, orders: counts[i] }));
};

export interface RecentOrder {
  id: string;
  customer: string;
  amount: number;
  status: string;
  createdAt: string;
}

export const getRecentOrders = async (
  storeId: string,
  limit = 5,
): Promise<RecentOrder[]> => {
  const orders = await prisma.$queryRaw<
    Array<{
      order_number: string;
      total_amount: unknown;
      status: string;
      created_at: Date;
      buyer_name: string | null;
    }>
  >(Prisma.sql`
    SELECT
      o."orderNumber" AS order_number,
      o."totalAmount" AS total_amount,
      o.status::text AS status,
      o."createdAt" AS created_at,
      u.name AS buyer_name
    FROM "Order" o
    LEFT JOIN "User" u ON u.id = o."buyerId"
    WHERE o."storeId" = ${storeId}
    ORDER BY o."createdAt" DESC
    LIMIT ${limit}::int
  `);

  return orders.map((order) => ({
    id: order.order_number,
    customer: order.buyer_name ?? "Guest",
    amount: round2(Number(order.total_amount)),
    status: order.status,
    createdAt: order.created_at.toISOString(),
  }));
};

export interface StoreHealthItem {
  label: string;
  done: boolean;
}

export interface StoreHealth {
  score: number;
  label: string;
  items: StoreHealthItem[];
}

export const getStoreHealth = async (
  storeId: string,
): Promise<StoreHealth> => {
  const rows = await prisma.$queryRaw<
    Array<{
      editor_state: string | null;
      is_verified: boolean | null;
      order_count: number;
      product_count: number;
    }>
  >(Prisma.sql`
    SELECT
      s."editorState" AS editor_state,
      u."isVerified" AS is_verified,
      (
        SELECT count(*)::int
        FROM "Order" o
        WHERE o."storeId" = s.id
      ) AS order_count,
      (
        SELECT count(*)::int
        FROM "ProductGroup" pg
        WHERE pg."storeId" = s.id
      ) AS product_count
    FROM "Store" s
    LEFT JOIN "User" u ON u.id = s."ownerId"
    WHERE s.id = ${storeId}
  `);
  const store = rows[0];
  const orderCount = store?.order_count ?? 0;
  const productCount = store?.product_count ?? 0;

  const items: StoreHealthItem[] = [
    { label: "Products added", done: productCount > 0 },
    { label: "Store verified", done: Boolean(store?.is_verified) },
    { label: "Store customized", done: Boolean(store?.editor_state) },
    { label: "Complete 10 orders", done: orderCount >= 10 },
  ];

  const done = items.filter((item) => item.done).length;
  const score = Math.round((done / items.length) * 100);
  const label =
    score >= 90
      ? "Excellent"
      : score >= 70
        ? "Good"
        : score >= 50
          ? "Fair"
          : "Needs work";

  return { score, label, items };
};

export interface ActivityItem {
  text: string;
  time: string;
  type: "order" | "alert" | "payout" | "review";
}

interface SortableActivity extends ActivityItem {
  sortAt: Date;
}

export const getActivity = async (
  storeId: string,
  limit = 6,
): Promise<ActivityItem[]> => {
  const now = new Date();

  const rows = await prisma.$queryRaw<
    Array<{
      orders:
        | Array<{ orderNumber: string; createdAt: string }>
        | null;
      low_stock:
        | Array<{
            quantity: number;
            name: string;
            updatedAt: string | null;
          }>
        | null;
      payouts:
        | Array<{
            amount: unknown;
            paidAt: string | null;
            createdAt: string;
          }>
        | null;
      reviews:
        | Array<{
            rating: number;
            createdAt: string;
            title: string;
          }>
        | null;
    }>
  >(Prisma.sql`
    SELECT
      COALESCE((
        SELECT json_agg(
          json_build_object(
            'orderNumber', o."orderNumber",
            'createdAt', o."createdAt"
          )
          ORDER BY o."createdAt" DESC
        )
        FROM (
          SELECT "orderNumber", "createdAt"
          FROM "Order"
          WHERE "storeId" = ${storeId}
          ORDER BY "createdAt" DESC
          LIMIT 4
        ) o
      ), '[]'::json) AS orders,
      COALESCE((
        SELECT json_agg(
          json_build_object(
            'quantity', q.quantity,
            'name', q.name,
            'updatedAt', q.updated_at
          )
          ORDER BY q.quantity ASC
        )
        FROM (
          SELECT
            i.quantity,
            pv.name,
            pv."updatedAt" AS updated_at
          FROM "Inventory" i
          JOIN "ProductVariant" pv ON pv.id = i."productVariantId"
          JOIN "ProductGroup" pg ON pg.id = pv."productGroupId"
          WHERE pg."storeId" = ${storeId}
            AND i.quantity <= i."lowStockThreshold"
          ORDER BY i.quantity ASC
          LIMIT 2
        ) q
      ), '[]'::json) AS low_stock,
      COALESCE((
        SELECT json_agg(
          json_build_object(
            'amount', p.amount,
            'paidAt', p."paidAt",
            'createdAt', p."createdAt"
          )
          ORDER BY p."paidAt" DESC, p."createdAt" DESC
        )
        FROM (
          SELECT amount, "paidAt", "createdAt"
          FROM "Payout"
          WHERE "storeId" = ${storeId}
            AND status::text = 'PAID'
          ORDER BY "paidAt" DESC, "createdAt" DESC
          LIMIT 2
        ) p
      ), '[]'::json) AS payouts,
      COALESCE((
        SELECT json_agg(
          json_build_object(
            'rating', r.rating,
            'createdAt', r."createdAt",
            'title', r.title
          )
          ORDER BY r."createdAt" DESC
        )
        FROM (
          SELECT
            pr.rating,
            pr."createdAt",
            pg.title
          FROM "ProductReview" pr
          JOIN "ProductGroup" pg ON pg.id = pr."productGroupId"
          WHERE pg."storeId" = ${storeId}
          ORDER BY pr."createdAt" DESC
          LIMIT 2
        ) r
      ), '[]'::json) AS reviews
  `);

  const data = rows[0];
  const events: SortableActivity[] = [];

  for (const order of data?.orders ?? []) {
    const createdAt = new Date(order.createdAt);
    events.push({
      text: `New order ${order.orderNumber} received`,
      time: relativeTime(createdAt, now),
      type: "order",
      sortAt: createdAt,
    });
  }

  for (const item of data?.low_stock ?? []) {
    const at = item.updatedAt ? new Date(item.updatedAt) : now;
    events.push({
      text:
        item.quantity <= 0
          ? `${item.name} is out of stock`
          : `${item.name} low stock (${item.quantity} left)`,
      time: relativeTime(at, now),
      type: "alert",
      sortAt: at,
    });
  }

  for (const payout of data?.payouts ?? []) {
    const at = payout.paidAt
      ? new Date(payout.paidAt)
      : new Date(payout.createdAt);
    events.push({
      text: `Payout of ₹${round2(Number(payout.amount)).toLocaleString("en-IN")} processed`,
      time: relativeTime(at, now),
      type: "payout",
      sortAt: at,
    });
  }

  for (const review of data?.reviews ?? []) {
    const createdAt = new Date(review.createdAt);
    events.push({
      text: `New review (${review.rating}★) on ${review.title}`,
      time: relativeTime(createdAt, now),
      type: "review",
      sortAt: createdAt,
    });
  }

  events.sort((a, b) => b.sortAt.getTime() - a.sortAt.getTime());

  return events.slice(0, limit).map(({ text, time, type }) => ({
    text,
    time,
    type,
  }));
};

export interface OrderActions {
  canConfirm: boolean;
  canCancel: boolean;
  canUndo: boolean;
  canShip: boolean;
  canDeliver: boolean;
}

export type ItemRefundState = "PENDING" | "REFUNDED";

export interface OrderListItem {
  id: string;
  customer: string;
  email: string | null;
  items: number;
  amount: number;
  status: string;
  cancelledBy: "SELLER" | "BUYER" | null;
  paymentStatus: string;
  createdAt: string;
  actions: OrderActions;
  itemRefundState: ItemRefundState | null;
  refundedItemCount: number;
  pendingRefundCount: number;
}

export interface PaginatedOrders {
  orders: OrderListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface OrderDetailItem {
  id: string;
  name: string;
  sizeLabel: string | null;
  sku: string | null;
  productTitle: string | null;
  brand: string | null;
  image: string | null;
  quantity: number;
  unitPrice: number;
  actualPrice: number;
  total: number;
  discountAmount: number;
  returnPeriodDays: number;
  refund: OrderRefundDetail | null;
}

export interface OrderRefundDetail {
  status: string;
  amount: number;
  currency: string;
  reference: string | null;
  reason: string | null;
  requestedAt: string | null;
  completedAt: string | null;
}

export interface OrderStoreAddress {
  line1: string | null;
  area: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country: string | null;
}

export interface OrderStoreInfo {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  description: string | null;
  legalName: string;
  email: string | null;
  phone: string | null;
  gstNumber: string | null;
  address: OrderStoreAddress | null;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  cancelledBy: "SELLER" | "BUYER" | null;
  cancellationSource: string | null;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
  confirmedOnceAt: string | null;
  acceptanceDeadline: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  subtotal: number;
  taxAmount: number;
  shippingAmount: number;
  shippingQuote: unknown;
  discountAmount: number;
  couponCode: string | null;
  totalAmount: number;
  currency: string;
  notes: string | null;
  payment: {
    method: string | null;
    reference: string | null;
    gatewayOrderId: string | null;
    paidAt: string | null;
    refundReference: string | null;
    refundedAt: string | null;
  };
  buyer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatar: string | null;
  };
  store: OrderStoreInfo;
  shippingAddress: unknown;
  returnPeriodDays: number;
  returnDeadline: string | null;
  returnWindowExpired: boolean;
  refund: OrderRefundDetail | null;
  items: OrderDetailItem[];
  actions: OrderActions;
}

export interface OrderMetrics {
  total: number;
  pending: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  returned: number;
  /** Pending orders whose payment is confirmed — the seller's actionable queue. */
  newOrders: number;
}

export interface OrderCounts {
  newOrders: number;
}

/** Business rules for the seller-facing order actions. */
const deriveActions = (order: {
  status: string;
  paymentStatus: string;
  confirmedAt: Date | null;
  confirmedOnceAt: Date | null;
  acceptanceDeadline: Date | null;
  acceptanceSlaClaimedAt: Date | null;
  cancelledAt: Date | null;
}): OrderActions => {
  const isPaid = order.paymentStatus === "PAID";
  const isPending = order.status === "PENDING";

  // Once a seller confirms an order it can never be cancelled again, even if
  // the order was moved back to pending with Undo.
  const isCancellable = isPending && isPaid && !order.confirmedOnceAt;
  const deadlineOpen =
    !order.acceptanceDeadline ||
    order.acceptanceDeadline.getTime() > Date.now();
  const canConfirm =
    isPending &&
    isPaid &&
    (order.confirmedOnceAt !== null ||
      (deadlineOpen && order.acceptanceSlaClaimedAt === null));

  return {
    canConfirm,
    canCancel: isCancellable,
    canUndo: order.status === "PROCESSING" && order.confirmedAt !== null,
    canShip: order.status === "PROCESSING",
    canDeliver: order.status === "SHIPPED",
  };
};

export class OrderActionError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode = 400,
  ) {
    super(message);
    this.name = "OrderActionError";
  }
}

export const getOrders = async (
  storeId: string,
  options: { page: number; limit: number; status?: string; customerId?: string },
): Promise<PaginatedOrders> => {
  const { page, limit, status, customerId } = options;
  const where = {
    storeId,
    ...(status ? { status: status as never } : {}),
    ...(customerId ? { buyerId: customerId } : {}),
  };
  const whereSql = Prisma.sql`
    o."storeId" = ${storeId}
    ${status ? Prisma.sql`AND o.status::text = ${status}` : Prisma.empty}
    ${customerId ? Prisma.sql`AND o."buyerId" = ${customerId}` : Prisma.empty}
  `;

  const [rows, total] = await Promise.all([
    prisma.$queryRaw<
      Array<{
        order_number: string;
        total_amount: unknown;
        status: string;
        cancelled_by: string | null;
        payment_status: string;
        confirmed_at: Date | null;
        confirmed_once_at: Date | null;
        acceptance_deadline: Date | null;
        acceptance_claimed_at: Date | null;
        cancelled_at: Date | null;
        created_at: Date;
        buyer_name: string | null;
        buyer_email: string | null;
        item_count: number;
        pending_refund_count: number;
        refunded_item_count: number;
      }>
    >(Prisma.sql`
      SELECT
        o."orderNumber" AS order_number,
        o."totalAmount" AS total_amount,
        o.status::text AS status,
        o."cancelledBy"::text AS cancelled_by,
        o."paymentStatus"::text AS payment_status,
        o."confirmedAt" AS confirmed_at,
        o."confirmedOnceAt" AS confirmed_once_at,
        o."acceptanceDeadline" AS acceptance_deadline,
        o."acceptanceSlaClaimedAt" AS acceptance_claimed_at,
        o."cancelledAt" AS cancelled_at,
        o."createdAt" AS created_at,
        u.name AS buyer_name,
        u.email AS buyer_email,
        (SELECT count(*) FROM "OrderItem" oi WHERE oi."orderId" = o.id)::int AS item_count,
        (SELECT count(*) FROM "Refund" r
          WHERE r."orderId" = o.id
            AND r."orderItemId" IS NOT NULL
            AND r.status::text IN ('PENDING', 'PROCESSING'))::int AS pending_refund_count,
        (SELECT count(*) FROM "Refund" r
          WHERE r."orderId" = o.id
            AND r."orderItemId" IS NOT NULL
            AND r.status::text = 'SUCCESS')::int AS refunded_item_count
      FROM "Order" o
      LEFT JOIN "User" u ON u.id = o."buyerId"
      WHERE ${whereSql}
      ORDER BY o."createdAt" DESC, o.id DESC
      LIMIT ${limit}::int OFFSET ${(page - 1) * limit}::int
    `),
    prisma.order.count({ where }),
  ]);

  return {
    orders: rows.map((row) => {
      const pendingRefundCount = row.pending_refund_count;
      const refundedItemCount = row.refunded_item_count;

      return {
        id: row.order_number,
        customer: row.buyer_name ?? "Guest",
        email: row.buyer_email ?? null,
        items: row.item_count,
        amount: round2(Number(row.total_amount)),
        status: row.status,
        cancelledBy:
          row.cancelled_by === "SELLER" || row.cancelled_by === "BUYER"
            ? row.cancelled_by
            : null,
        paymentStatus: row.payment_status,
        createdAt: row.created_at.toISOString(),
        actions: deriveActions({
          status: row.status,
          paymentStatus: row.payment_status,
          confirmedAt: row.confirmed_at,
          confirmedOnceAt: row.confirmed_once_at,
          acceptanceDeadline: row.acceptance_deadline,
          acceptanceSlaClaimedAt: row.acceptance_claimed_at,
          cancelledAt: row.cancelled_at,
        }),
        itemRefundState:
          pendingRefundCount > 0
            ? ("PENDING" as const)
            : refundedItemCount > 0
              ? ("REFUNDED" as const)
              : null,
        refundedItemCount,
        pendingRefundCount,
      };
    }),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

const orderDetailSelect = {
  orderNumber: true,
  status: true,
  cancelledBy: true,
  cancellationSource: true,
  paymentStatus: true,
  createdAt: true,
  updatedAt: true,
  confirmedAt: true,
  confirmedOnceAt: true,
  acceptanceDeadline: true,
  acceptanceSlaClaimedAt: true,
  shippedAt: true,
  deliveredAt: true,
  cancelledAt: true,
  cancellationReason: true,
  returnPeriodDays: true,
  subtotal: true,
  taxAmount: true,
  shippingAmount: true,
  shippingQuote: true,
  discountAmount: true,
  couponCode: true,
  totalAmount: true,
  currency: true,
  notes: true,
  paymentMethod: true,
  paymentReference: true,
  gatewayOrderId: true,
  paidAt: true,
  refundReference: true,
  refundedAt: true,
  shippingAddress: true,
  buyer: {
    select: { id: true, name: true, email: true, phone: true, avatar: true },
  },
  store: {
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      description: true,
      owner: {
        select: {
          name: true,
          email: true,
          phone: true,
          sellerApplication: {
            select: {
              businessEmail: true,
              businessPhone: true,
              businessAddress: true,
              extraInfo: true,
            },
          },
        },
      },
    },
  },
  refunds: {
    orderBy: { createdAt: "desc" as const },
    select: {
      status: true,
      amount: true,
      currency: true,
      cfRefundId: true,
      reason: true,
      initiatedAt: true,
      completedAt: true,
      orderItemId: true,
    },
  },
  checkout: {
    select: {
      items: {
        select: {
          variantId: true,
          actualPrice: true,
        },
      },
    },
  },
  items: {
    select: {
      id: true,
      variantId: true,
      sizeLabel: true,
      sku: true,
      quantity: true,
      unitPrice: true,
      total: true,
      discountAmount: true,
      returnPeriodDays: true,
      variant: {
        select: {
          name: true,
          sku: true,
          actualPrice: true,
          images: {
            select: { url: true, isCover: true },
            orderBy: { isCover: "desc" as const },
            take: 1,
          },
          productGroup: { select: { title: true, brand: true } },
        },
      },
    },
  },
} satisfies Prisma.OrderSelect;

const serializeRefundDetail = (refund: {
  status: string;
  amount: unknown;
  currency: string;
  cfRefundId: string | null;
  reason: string | null;
  initiatedAt: Date | null;
  completedAt: Date | null;
}): OrderRefundDetail => ({
  status: refund.status,
  amount: round2(Number(refund.amount)),
  currency: refund.currency,
  reference: refund.cfRefundId,
  reason: refund.reason,
  requestedAt: refund.initiatedAt?.toISOString() ?? null,
  completedAt: refund.completedAt?.toISOString() ?? null,
});

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const nonEmptyString = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const firstString = (
  record: Record<string, unknown> | null,
  keys: string[],
): string | null => {
  if (!record) return null;
  for (const key of keys) {
    const value = nonEmptyString(record[key]);
    if (value) return value;
  }
  return null;
};

const serializeStoreAddress = (
  value: unknown,
): OrderStoreAddress | null => {
  const address = asRecord(value);
  if (!address) return null;

  const normalized: OrderStoreAddress = {
    line1: firstString(address, ["fullAddress", "line1"]),
    area: firstString(address, ["district", "area"]),
    city: firstString(address, ["city"]),
    state: firstString(address, ["state"]),
    pincode: firstString(address, ["pinCode", "pincode"]),
    country: firstString(address, ["country"]),
  };

  return Object.values(normalized).some(Boolean) ? normalized : null;
};

const serializeStoreInfo = (
  store: Prisma.OrderGetPayload<{ select: typeof orderDetailSelect }>["store"],
): OrderStoreInfo => {
  const application = store.owner.sellerApplication;
  const extraInfo = asRecord(application?.extraInfo);

  return {
    id: store.id,
    name: store.name,
    slug: store.slug,
    logo: store.logo,
    description: store.description,
    legalName:
      firstString(extraInfo, [
        "businessName",
        "brandName",
        "legalEntityName",
        "fullLegalName",
      ]) ?? store.name,
    email:
      nonEmptyString(application?.businessEmail) ??
      nonEmptyString(store.owner.email),
    phone:
      nonEmptyString(application?.businessPhone) ??
      nonEmptyString(store.owner.phone),
    gstNumber: firstString(extraInfo, ["gstNumber", "gstin", "gst"]),
    address: serializeStoreAddress(application?.businessAddress),
  };
};

const serializeOrderDetail = (
  order: Prisma.OrderGetPayload<{ select: typeof orderDetailSelect }>,
): OrderDetail => {
  const returnDays = Math.max(
    order.returnPeriodDays,
    ...order.items.map((item) => item.returnPeriodDays),
  );
  const returnDeadline = order.deliveredAt
    ? new Date(order.deliveredAt.getTime() + returnDays * 24 * 60 * 60 * 1000)
    : null;
  const refund =
    order.refunds.find((itemRefund) => itemRefund.orderItemId === null) ??
    null;
  const itemRefunds = new Map(
    order.refunds
      .filter((itemRefund) => itemRefund.orderItemId !== null)
      .map((itemRefund) => [
        itemRefund.orderItemId as string,
        itemRefund,
      ]),
  );
  const checkoutActualPrices = new Map<string, number>();
  for (const item of order.checkout?.items ?? []) {
    if (item.variantId) {
      checkoutActualPrices.set(
        item.variantId,
        round2(Number(item.actualPrice)),
      );
    }
  }

  return ({
  id: order.orderNumber,
  orderNumber: order.orderNumber,
  status: order.status,
  cancelledBy:
    order.cancelledBy === "SELLER" || order.cancelledBy === "BUYER"
      ? order.cancelledBy
      : null,
  cancellationSource: order.cancellationSource
    ? String(order.cancellationSource)
    : null,
  paymentStatus: order.paymentStatus,
  createdAt: order.createdAt.toISOString(),
  updatedAt: order.updatedAt.toISOString(),
  confirmedAt: order.confirmedAt?.toISOString() ?? null,
  confirmedOnceAt: order.confirmedOnceAt?.toISOString() ?? null,
  acceptanceDeadline: order.acceptanceDeadline?.toISOString() ?? null,
  shippedAt: order.shippedAt?.toISOString() ?? null,
  deliveredAt: order.deliveredAt?.toISOString() ?? null,
  cancelledAt: order.cancelledAt?.toISOString() ?? null,
  cancellationReason: order.cancellationReason,
  subtotal: round2(Number(order.subtotal)),
  taxAmount: round2(Number(order.taxAmount)),
  shippingAmount: round2(Number(order.shippingAmount)),
  shippingQuote: order.shippingQuote,
  discountAmount: round2(Number(order.discountAmount)),
  couponCode: order.couponCode,
  totalAmount: round2(Number(order.totalAmount)),
  currency: order.currency,
  notes: order.notes,
  payment: {
    method: order.paymentMethod,
    reference: order.paymentReference,
    gatewayOrderId: order.gatewayOrderId,
    paidAt: order.paidAt?.toISOString() ?? null,
    refundReference: order.refundReference,
    refundedAt: order.refundedAt?.toISOString() ?? null,
  },
  buyer: {
    id: order.buyer.id,
    name: order.buyer.name,
    email: order.buyer.email,
    phone: order.buyer.phone,
    avatar: order.buyer.avatar,
  },
  store: serializeStoreInfo(order.store),
  shippingAddress: order.shippingAddress,
  returnPeriodDays: returnDays,
  returnDeadline: returnDeadline?.toISOString() ?? null,
  returnWindowExpired: returnDeadline
    ? Date.now() > returnDeadline.getTime()
    : false,
  refund: refund ? serializeRefundDetail(refund) : null,
  items: order.items.map((item) => {
    const itemRefund = itemRefunds.get(item.id) ?? null;

    return {
      id: item.id,
      name: item.variant?.name ?? "Item",
      sizeLabel: item.sizeLabel || null,
      sku: item.sku ?? item.variant?.sku ?? null,
      productTitle: item.variant?.productGroup.title ?? null,
      brand: item.variant?.productGroup.brand ?? null,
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
      refund: itemRefund ? serializeRefundDetail(itemRefund) : null,
    };
  }),
  actions: deriveActions(order),
  });
};

export const getOrderDetail = async (
  storeId: string,
  orderNumber: string,
): Promise<OrderDetail> => {
  const order = await prisma.order.findFirst({
    where: {
      storeId,
      OR: [{ orderNumber }, { id: orderNumber }],
    },
    select: orderDetailSelect,
  });

  if (!order) {
    throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
  }

  return serializeOrderDetail(order);
};

export const confirmOrder = async (
  storeId: string,
  orderNumber: string,
): Promise<OrderDetail> => {
  const order = await prisma.order.findFirst({
    where: { storeId, orderNumber },
    select: {
      id: true,
      storeId: true,
      status: true,
      paymentStatus: true,
      confirmedOnceAt: true,
      acceptanceDeadline: true,
      acceptanceSlaClaimedAt: true,
    },
  });

  if (!order) {
    throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
  }
  if (order.status !== "PENDING" || order.paymentStatus !== "PAID") {
    throw new OrderActionError(
      "ORDER_NOT_CONFIRMABLE",
      "Only pending orders with confirmed payment can be confirmed.",
      409,
    );
  }

  const now = new Date();
  const hasPriorConfirmation = order.confirmedOnceAt !== null;
  if (
    !hasPriorConfirmation &&
    order.acceptanceDeadline &&
    order.acceptanceDeadline.getTime() <= now.getTime()
  ) {
    throw new OrderActionError(
      "ORDER_ACCEPTANCE_EXPIRED",
      "This order's acceptance deadline has passed and it can no longer be accepted.",
      409,
    );
  }

  const updated = await prisma.order.updateMany({
    where: {
      id: order.id,
      status: "PENDING",
      paymentStatus: "PAID",
      ...(hasPriorConfirmation
        ? {}
        : {
            acceptanceSlaClaimedAt: null,
            OR: [
              { acceptanceDeadline: null },
              { acceptanceDeadline: { gt: now } },
            ],
          }),
    },
    data: {
      status: "PROCESSING",
      confirmedAt: now,
      // Keep the first confirmation time. Undo does not clear it.
      confirmedOnceAt: order.confirmedOnceAt ?? now,
    },
  });

  if (updated.count === 0) {
    throw new OrderActionError(
      "ORDER_NOT_CONFIRMABLE",
      "This order changed before it could be confirmed. Refresh and try again.",
      409,
    );
  }

  queueStoreRatingRecompute(order.storeId, "order_accepted");
  return getOrderDetail(storeId, orderNumber);
};

export const cancelOrder = async (
  storeId: string,
  orderNumber: string,
  reason?: string,
): Promise<OrderDetail> => {
  const order = await prisma.order.findFirst({
    where: { storeId, orderNumber },
    select: { id: true, status: true, confirmedOnceAt: true },
  });

  if (!order) {
    throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
  }

  // The buyer already saw the order as accepted by the store, so a confirmed
  // order can no longer be cancelled. Undo does not reopen cancelling.
  if (order.confirmedOnceAt) {
    throw new OrderActionError(
      "ORDER_ALREADY_CONFIRMED",
      "This order was confirmed and can no longer be cancelled.",
      409,
    );
  }

  await initiateOrderRefund(storeId, orderNumber, reason);
  return getOrderDetail(storeId, orderNumber);
};

export const undoOrder = async (
  storeId: string,
  orderNumber: string,
): Promise<OrderDetail> => {
  const order = await prisma.order.findFirst({
    where: { storeId, orderNumber },
    select: {
      id: true,
      status: true,
      confirmedAt: true,
      cancelledAt: true,
    },
  });

  if (!order) {
    throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
  }

  if (order.status === "PROCESSING" && order.confirmedAt !== null) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "PENDING", confirmedAt: null, shippedAt: null },
    });
  } else {
    throw new OrderActionError(
      "ORDER_NOT_UNDOABLE",
      "This order can no longer be undone. Cancelled orders require a new refund.",
      409,
    );
  }

  return getOrderDetail(storeId, orderNumber);
};

export const shipOrder = async (
  storeId: string,
  orderNumber: string,
): Promise<OrderDetail> => {
  const order = await prisma.order.findFirst({
    where: { storeId, orderNumber },
    select: { id: true, status: true },
  });

  if (!order) {
    throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
  }

  if (order.status !== "PROCESSING") {
    throw new OrderActionError(
      "ORDER_NOT_SHIPPABLE",
      "Only processing orders can be marked as shipped.",
      409,
    );
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { status: "SHIPPED", shippedAt: new Date() },
  });

  return getOrderDetail(storeId, orderNumber);
};

export const deliverOrder = async (
  storeId: string,
  orderNumber: string,
): Promise<OrderDetail> => {
  const order = await prisma.order.findFirst({
    where: { storeId, orderNumber },
    select: {
      id: true,
      storeId: true,
      status: true,
      returnPeriodDays: true,
      settlement: { select: { id: true, status: true, eligibleAt: true } },
    },
  });

  if (!order) {
    throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
  }

  if (order.status !== "SHIPPED") {
    throw new OrderActionError(
      "ORDER_NOT_DELIVERABLE",
      "Only shipped orders can be marked as delivered.",
      409,
    );
  }

  const deliveredAt = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { status: "DELIVERED", deliveredAt },
    });

    if (order.settlement && order.settlement.status === "PENDING") {
      await tx.settlement.update({
        where: { id: order.settlement.id },
        data: {
          eligibleAt: new Date(
            deliveredAt.getTime() +
              order.returnPeriodDays * 24 * 60 * 60 * 1000,
          ),
        },
      });
    }
  });

  queueStoreRatingRecompute(order.storeId, "order_delivered");
  return getOrderDetail(storeId, orderNumber);
};

export const getOrderMetrics = async (
  storeId: string,
): Promise<OrderMetrics> => {
  const rows = await prisma.$queryRaw<
    Array<{
      total: number;
      pending: number;
      processing: number;
      shipped: number;
      delivered: number;
      cancelled: number;
      returned: number;
      new_orders: number;
    }>
  >(Prisma.sql`
    SELECT
      count(*)::int AS total,
      count(*) FILTER (WHERE status::text = 'PENDING')::int AS pending,
      count(*) FILTER (WHERE status::text = 'PROCESSING')::int AS processing,
      count(*) FILTER (WHERE status::text = 'SHIPPED')::int AS shipped,
      count(*) FILTER (WHERE status::text = 'DELIVERED')::int AS delivered,
      count(*) FILTER (WHERE status::text = 'CANCELLED')::int AS cancelled,
      count(*) FILTER (WHERE status::text = 'RETURNED')::int AS returned,
      count(*) FILTER (
        WHERE status::text = 'PENDING' AND "paymentStatus"::text = 'PAID'
      )::int AS new_orders
    FROM "Order"
    WHERE "storeId" = ${storeId}
  `);

  const row = rows[0];
  return {
    total: row?.total ?? 0,
    pending: row?.pending ?? 0,
    processing: row?.processing ?? 0,
    shipped: row?.shipped ?? 0,
    delivered: row?.delivered ?? 0,
    cancelled: row?.cancelled ?? 0,
    returned: row?.returned ?? 0,
    newOrders: row?.new_orders ?? 0,
  };
};

/** New orders awaiting seller action: status PENDING + payment confirmed. */
export const getOrderCounts = async (storeId: string): Promise<OrderCounts> => {
  const newOrders = await prisma.order.count({
    where: { storeId, status: "PENDING", paymentStatus: "PAID" },
  });

  return { newOrders };
};

// ─────────────────────────────────────────────────────────────────────────────
// Customers — every user who has at least one order in this store, regardless
// of the order's later status (cancelled / refunded / returned still count).
// ─────────────────────────────────────────────────────────────────────────────

export interface CustomerListItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  joinedAt: string;
  orders: number;
  returns: number;
  /** Sum of every order's total (cancelled / refunded included). */
  grossSpent: number;
  /** Sum of orders that were not cancelled, returned or refunded. */
  netSpent: number;
  lastOrderAt: string;
}

export interface PaginatedCustomers {
  customers: CustomerListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CustomerDetail {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  platformRole: string;
  isVerified: boolean;
  isActive: boolean;
  provider: string;
  joinedAt: string;
  lastLoginAt: string | null;
  stats: {
    orders: number;
    returns: number;
    grossSpent: number;
    netSpent: number;
    averageOrderValue: number;
    firstOrderAt: string | null;
    lastOrderAt: string | null;
    byStatus: Record<string, number>;
    byPayment: Record<string, number>;
  };
  shippingAddress: unknown | null;
}

export interface CustomerMetrics {
  total: number;
  /** Customers whose first order in this store is within the last 30 days. */
  newThisMonth: number;
  /** Customers with more than one order. */
  repeat: number;
  /** Gross revenue contributed by all customers. */
  grossRevenue: number;
}

export const getCustomers = async (
  storeId: string,
  options: { page: number; limit: number; search?: string },
): Promise<PaginatedCustomers> => {
  const { page, limit, search } = options;
  const term = search?.trim();

  const rows = await prisma.$queryRaw<
    Array<{
      total: number;
      id: string | null;
      name: string | null;
      email: string | null;
      phone: string | null;
      avatar: string | null;
      joined_at: Date | null;
      orders: number | null;
      returns: number | null;
      gross_spent: unknown;
      net_spent: unknown;
      last_order_at: Date | null;
    }>
  >(Prisma.sql`
    WITH filtered_orders AS (
      SELECT
        o."buyerId" AS buyer_id,
        o."totalAmount" AS total_amount,
        o.status::text AS status,
        o."paymentStatus"::text AS payment_status,
        o."createdAt" AS created_at
      FROM "Order" o
      JOIN "User" u ON u.id = o."buyerId"
      WHERE o."storeId" = ${storeId}
      ${
        term
          ? Prisma.sql`AND (
              strpos(lower(u.name), lower(${term})) > 0
              OR strpos(lower(u.email), lower(${term})) > 0
              OR strpos(COALESCE(u.phone, ''), ${term}) > 0
            )`
          : Prisma.empty
      }
    ),
    grouped AS (
      SELECT
        buyer_id,
        count(*)::int AS orders,
        COALESCE(SUM(total_amount), 0) AS gross_spent,
        COALESCE(SUM(CASE
          WHEN status NOT IN ('CANCELLED', 'RETURNED')
            AND payment_status <> 'REFUNDED'
          THEN total_amount
          ELSE 0
        END), 0) AS net_spent,
        MAX(created_at) AS last_order_at
      FROM filtered_orders
      GROUP BY buyer_id
    ),
    total_counts AS (
      SELECT count(*)::int AS total FROM grouped
    ),
    page_rows AS (
      SELECT *
      FROM grouped
      ORDER BY last_order_at DESC, buyer_id ASC
      LIMIT ${limit}::int OFFSET ${(page - 1) * limit}::int
    ),
    return_counts AS (
      SELECT o."buyerId" AS buyer_id, count(r.id)::int AS returns
      FROM "Order" o
      JOIN "Refund" r ON r."orderId" = o.id
      WHERE o."storeId" = ${storeId}
        AND o."buyerId" IN (SELECT buyer_id FROM page_rows)
      GROUP BY o."buyerId"
    ),
    results AS (
      SELECT
        p.buyer_id AS id,
        u.name,
        u.email,
        u.phone,
        u.avatar,
        u."createdAt" AS joined_at,
        p.orders,
        COALESCE(rc.returns, 0)::int AS returns,
        p.gross_spent,
        p.net_spent,
        p.last_order_at
      FROM page_rows p
      JOIN "User" u ON u.id = p.buyer_id
      LEFT JOIN return_counts rc ON rc.buyer_id = p.buyer_id
    )
    SELECT tc.total, r.*
    FROM total_counts tc
    LEFT JOIN results r ON true
    ORDER BY r.last_order_at DESC NULLS LAST, r.id ASC NULLS LAST
  `);

  const total = rows[0]?.total ?? 0;
  const customers = rows.flatMap((row) => {
    if (!row.id || !row.joined_at) return [];
    return [
      {
        id: row.id,
        name: row.name ?? "Guest",
        email: row.email ?? "",
        phone: row.phone,
        avatar: row.avatar,
        joinedAt: row.joined_at.toISOString(),
        orders: row.orders ?? 0,
        returns: row.returns ?? 0,
        grossSpent: round2(Number(row.gross_spent ?? 0)),
        netSpent: round2(Number(row.net_spent ?? 0)),
        lastOrderAt: (row.last_order_at ?? row.joined_at).toISOString(),
      } satisfies CustomerListItem,
    ];
  });

  return {
    customers,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

export const getCustomerDetail = async (
  storeId: string,
  customerId: string,
): Promise<CustomerDetail> => {
  const aggregate = await prisma.order.aggregate({
    where: { storeId, buyerId: customerId },
    _count: { _all: true },
    _sum: { totalAmount: true },
    _min: { createdAt: true },
    _max: { createdAt: true },
  });

  if (aggregate._count._all === 0) {
    throw new OrderActionError("CUSTOMER_NOT_FOUND", "Customer not found.", 404);
  }

  const [user, netAggregate, returnCount, byStatus, byPayment, latestOrder] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: customerId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatar: true,
          platformRole: true,
          isVerified: true,
          isActive: true,
          provider: true,
          createdAt: true,
          lastLoginAt: true,
        },
      }),
      prisma.order.aggregate({
        where: {
          storeId,
          buyerId: customerId,
          status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
          paymentStatus: { not: "REFUNDED" },
        },
        _sum: { totalAmount: true },
      }),
      prisma.refund.count({
        where: { order: { is: { storeId, buyerId: customerId } } },
      }),
      prisma.order.groupBy({
        by: ["status"],
        where: { storeId, buyerId: customerId },
        _count: { _all: true },
      }),
      prisma.order.groupBy({
        by: ["paymentStatus"],
        where: { storeId, buyerId: customerId },
        _count: { _all: true },
      }),
      prisma.order.findFirst({
        where: { storeId, buyerId: customerId },
        orderBy: { createdAt: "desc" },
        select: { shippingAddress: true },
      }),
    ]);

  if (!user) {
    throw new OrderActionError("CUSTOMER_NOT_FOUND", "Customer not found.", 404);
  }

  const orders = aggregate._count._all;
  const grossSpent = round2(Number(aggregate._sum.totalAmount ?? 0));

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    platformRole: user.platformRole,
    isVerified: user.isVerified,
    isActive: user.isActive,
    provider: user.provider,
    joinedAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    stats: {
      orders,
      returns: returnCount,
      grossSpent,
      netSpent: round2(Number(netAggregate._sum.totalAmount ?? 0)),
      averageOrderValue: orders > 0 ? round2(grossSpent / orders) : 0,
      firstOrderAt: aggregate._min.createdAt
        ? aggregate._min.createdAt.toISOString()
        : null,
      lastOrderAt: aggregate._max.createdAt
        ? aggregate._max.createdAt.toISOString()
        : null,
      byStatus: Object.fromEntries(
        byStatus.map((row) => [row.status, row._count._all]),
      ),
      byPayment: Object.fromEntries(
        byPayment.map((row) => [row.paymentStatus, row._count._all]),
      ),
    },
    shippingAddress: latestOrder?.shippingAddress ?? null,
  };
};

export const getCustomerMetrics = async (
  storeId: string,
): Promise<CustomerMetrics> => {
  const thirtyDaysAgo = daysAgo(30);

  const [metrics] = await prisma.$queryRaw<
    Array<{
      total: number;
      new_this_month: number;
      repeat: number;
      gross_revenue: unknown;
    }>
  >(Prisma.sql`
    SELECT
      count(*)::int AS total,
      count(*) FILTER (WHERE first_order_at >= ${thirtyDaysAgo})::int AS new_this_month,
      count(*) FILTER (WHERE orders > 1)::int AS repeat,
      COALESCE(SUM(gross), 0) AS gross_revenue
    FROM (
      SELECT
        "buyerId",
        count(*)::int AS orders,
        SUM("totalAmount") AS gross,
        MIN("createdAt") AS first_order_at
      FROM "Order"
      WHERE "storeId" = ${storeId}
      GROUP BY "buyerId"
    ) grouped
  `);

  return {
    total: metrics?.total ?? 0,
    newThisMonth: metrics?.new_this_month ?? 0,
    repeat: metrics?.repeat ?? 0,
    grossRevenue: round2(Number(metrics?.gross_revenue ?? 0)),
  };
};

/* -------------------------------------------------------------------------- */
/*                        Analytics overview (date range)                      */
/* -------------------------------------------------------------------------- */

export interface RangeMeta {
  /** ISO timestamp of the inclusive range start. */
  start: string | null;
  /** ISO timestamp of the inclusive range end (last day of the range). */
  end: string | null;
  /** Number of whole days covered by the range. */
  days: number;
  isAllTime: boolean;
}

export interface AnalyticsMetric {
  value: number;
  /** Percentage change vs the previous equal-length period; null for all-time. */
  change: number | null;
}

export type AnalyticsGranularity = "day" | "week" | "month";

export interface AnalyticsOverview {
  range: RangeMeta;
  revenue: AnalyticsMetric;
  orders: AnalyticsMetric;
  averageOrderValue: AnalyticsMetric;
  unitsSold: AnalyticsMetric;
  customers: AnalyticsMetric;
  cancellationRate: AnalyticsMetric;
}

export interface RevenueTrendPoint {
  date: string;
  label: string;
  revenue: number;
  orders: number;
  visitors: number;
}

export interface AnalyticsRevenueTrend {
  range: RangeMeta;
  granularity: AnalyticsGranularity;
  points: RevenueTrendPoint[];
}

export interface TrafficPoint {
  date: string;
  label: string;
  visitors: number;
  pageViews: number;
  orders: number;
}

export interface AnalyticsTraffic {
  range: RangeMeta;
  granularity: AnalyticsGranularity;
  points: TrafficPoint[];
}

export type AnalyticsChannelName = "MARKETPLACE" | "STOREFRONT";

export interface ChannelEngagementRow {
  channel: AnalyticsChannelName;
  visitors: number;
  sessions: number;
  pageViews: number;
  productViews: number;
  productClicks: number;
}

export interface ProductEngagementRow {
  productGroupId: string;
  title: string;
  brand: string;
  image: string | null;
  productViews: number;
  productClicks: number;
  clickedVisitors: number;
}

export interface SourceEngagementRow {
  source: string;
  visitors: number;
  sessions: number;
  pageViews: number;
  productViews: number;
  productClicks: number;
  bounceRate: number;
}

export interface CampaignEngagementRow {
  campaign: string;
  visitors: number;
  sessions: number;
  productClicks: number;
}

export interface AnalyticsVisitors {
  range: RangeMeta;
  visitors: AnalyticsMetric;
  sessions: AnalyticsMetric;
  pageViews: AnalyticsMetric;
  productViews: AnalyticsMetric;
  productClicks: AnalyticsMetric;
  storefrontOpens: AnalyticsMetric;
  bounceRate: AnalyticsMetric;
  averageSessionSeconds: AnalyticsMetric;
  byChannel: ChannelEngagementRow[];
  topProducts: ProductEngagementRow[];
}

export interface TrafficSourcesSummary {
  visitors: AnalyticsMetric;
  sessions: AnalyticsMetric;
  pageViews: AnalyticsMetric;
  productViews: AnalyticsMetric;
  productClicks: AnalyticsMetric;
  bounceRate: AnalyticsMetric;
}

export interface AnalyticsTrafficSources {
  range: RangeMeta;
  summary: TrafficSourcesSummary;
  sources: SourceEngagementRow[];
  campaigns: CampaignEngagementRow[];
  byChannel: ChannelEngagementRow[];
}

export interface StorefrontPageRow {
  path: string;
  visitors: number;
  pageViews: number;
}

export interface StorefrontSourceRow {
  source: string;
  visitors: number;
  sessions: number;
}

export interface StorefrontTrafficPoint {
  date: string;
  label: string;
  visitors: number;
  pageViews: number;
  productViews: number;
  productClicks: number;
}

export interface AnalyticsStorefront {
  range: RangeMeta;
  granularity: AnalyticsGranularity;
  storefrontOpens: AnalyticsMetric;
  visitors: AnalyticsMetric;
  sessions: AnalyticsMetric;
  pageViews: AnalyticsMetric;
  productViews: AnalyticsMetric;
  productClicks: AnalyticsMetric;
  bounceRate: AnalyticsMetric;
  averageSessionSeconds: AnalyticsMetric;
  clickedVisitorRate: AnalyticsMetric;
  byChannel: ChannelEngagementRow[];
  topPages: StorefrontPageRow[];
  topProducts: ProductEngagementRow[];
  sources: StorefrontSourceRow[];
  points: StorefrontTrafficPoint[];
}

export interface AnalyticsDailyStats {
  range: RangeMeta;
  granularity: AnalyticsGranularity;
  points: StoreDayStat[];
}

export interface BreakdownRow {
  status: string;
  count: number;
}

export interface AnalyticsBreakdown {
  range: RangeMeta;
  byStatus: BreakdownRow[];
  byPayment: BreakdownRow[];
}

export interface TopProduct {
  productGroupId: string;
  title: string;
  brand: string;
  image: string | null;
  unitsSold: number;
  revenue: number;
}

export interface AnalyticsTopProducts {
  range: RangeMeta;
  products: TopProduct[];
}

export interface WeekdayPoint {
  day: string;
  orders: number;
  revenue: number;
}

export interface AnalyticsWeekday {
  range: RangeMeta;
  days: WeekdayPoint[];
}

export interface OrderValueBucket {
  label: string;
  count: number;
}

export interface AnalyticsOrderValue {
  range: RangeMeta;
  buckets: OrderValueBucket[];
}

export interface CustomerGrowthPoint {
  date: string;
  label: string;
  newCustomers: number;
  returningCustomers: number;
}

export interface AnalyticsCustomerGrowth {
  range: RangeMeta;
  granularity: AnalyticsGranularity;
  points: CustomerGrowthPoint[];
}

export interface TopCustomer {
  id: string;
  name: string;
  email: string;
  orders: number;
  revenue: number;
  averageOrderValue: number;
  lastOrderAt: string | null;
}

export interface AnalyticsTopCustomers {
  range: RangeMeta;
  customers: TopCustomer[];
}

export interface ProductAnalyticsRow {
  productGroupId: string;
  title: string;
  brand: string;
  category: string;
  image: string | null;
  unitsSold: number;
  revenue: number;
  productViews: number;
  productClicks: number;
  clickedVisitors: number;
}

export interface ProductCategoryRow {
  category: string;
  revenue: number;
  unitsSold: number;
  productViews: number;
  productClicks: number;
}

export interface AnalyticsProductSummary {
  range: RangeMeta;
  productRevenue: AnalyticsMetric;
  unitsSold: AnalyticsMetric;
  productsSold: AnalyticsMetric;
  averageUnitsPerOrder: AnalyticsMetric;
  productViews: AnalyticsMetric;
  productClicks: AnalyticsMetric;
  clickedVisitors: AnalyticsMetric;
  viewToClickRate: AnalyticsMetric;
  products: ProductAnalyticsRow[];
  categories: ProductCategoryRow[];
}

export interface ProductChannelEngagement {
  views: number;
  clicks: number;
}

export interface ProductClicksViewsRow {
  productGroupId: string;
  title: string;
  brand: string;
  category: string;
  image: string | null;
  skus: string[];
  variantCount: number;
  marketly: ProductChannelEngagement;
  direct: ProductChannelEngagement;
}

export interface AnalyticsProductClicksViews {
  range: RangeMeta;
  products: ProductClicksViewsRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CustomerValueBand {
  label: string;
  customers: number;
}

export interface AnalyticsCustomerSummary {
  range: RangeMeta;
  customers: AnalyticsMetric;
  newCustomers: AnalyticsMetric;
  returningCustomers: AnalyticsMetric;
  repeatRate: AnalyticsMetric;
  revenue: AnalyticsMetric;
  revenuePerCustomer: AnalyticsMetric;
  ordersPerCustomer: AnalyticsMetric;
  averageOrderValue: AnalyticsMetric;
  valueBands: CustomerValueBand[];
}

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const ANALYTICS_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Analytics days, weeks, months and hours follow India Standard Time
 * (UTC+05:30). The database still stores UTC; these helpers only move the
 * day, month and hour edges. A mobile-friendly constant offset is used on
 * purpose: India has no daylight saving time.
 */
export const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
export const IST_TIME_ZONE = "Asia/Kolkata";

/** Same instant, moved 5.5 hours ahead so UTC parts read as the IST clock. */
const toIstWallClock = (d: Date): Date =>
  new Date(d.getTime() + IST_OFFSET_MS);

/** Turns an IST wall-clock date back into the real UTC instant. */
const fromIstWallClock = (d: Date): Date =>
  new Date(d.getTime() - IST_OFFSET_MS);

/** Start of the IST day that contains `d`, as a UTC instant. */
const istDayStart = (d: Date): Date => {
  const wall = toIstWallClock(d);
  return fromIstWallClock(
    new Date(
      Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()),
    ),
  );
};

/** Start of the next IST day, as a UTC instant. */
const istDayAfter = (d: Date): Date =>
  new Date(istDayStart(d).getTime() + DAY_MS);

/** `YYYY-MM-DD` key of an IST wall-clock date. */
const istDateKey = (wall: Date): string =>
  `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(
    wall.getUTCDate(),
  )}`;

const pad = (n: number): string => String(n).padStart(2, "0");

const formatDayLabel = (d: Date): string =>
  `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;

const formatMonthLabel = (d: Date): string =>
  `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

/**
 * Resolves the effective query window against the store's verification
 * timestamp and rolling one-year cap.
 */
export const resolveAnalyticsRange = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsRange> =>
  resolveStoreAnalyticsRange(storeId, start, endExclusive);

export { getAnalyticsWindow };

const serializeRange = (range: AnalyticsRange): RangeMeta => ({
  start: range.start.toISOString(),
  end: new Date(range.endExclusive.getTime() - DAY_MS).toISOString(),
  days: range.days,
  isAllTime: range.isAllTime,
});

const chooseGranularity = (days: number): AnalyticsGranularity =>
  days <= 31 ? "day" : days <= 120 ? "week" : "month";

interface Bucket {
  start: Date;
  endExclusive: Date;
  label: string;
  date: string;
}

const buildBuckets = (
  start: Date,
  endExclusive: Date,
  granularity: AnalyticsGranularity,
): Bucket[] => {
  const buckets: Bucket[] = [];

  // Build the edges on the IST clock, then convert back to UTC instants.
  const wallStart = toIstWallClock(start);
  const wallEnd = toIstWallClock(endExclusive);

  if (granularity === "month") {
    let cursor = new Date(
      Date.UTC(wallStart.getUTCFullYear(), wallStart.getUTCMonth(), 1),
    );
    while (cursor < wallEnd) {
      const next = new Date(
        Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1),
      );
      buckets.push({
        start: fromIstWallClock(cursor < wallStart ? wallStart : cursor),
        endExclusive: fromIstWallClock(next),
        label: formatMonthLabel(cursor),
        date: `${cursor.getUTCFullYear()}-${pad(cursor.getUTCMonth() + 1)}-01`,
      });
      cursor = next;
    }
    return buckets;
  }

  const step = granularity === "week" ? 7 * DAY_MS : DAY_MS;
  let cursor = new Date(wallStart);
  while (cursor < wallEnd) {
    let next = new Date(cursor.getTime() + step);
    if (next > wallEnd) next = wallEnd;
    buckets.push({
      start: fromIstWallClock(cursor),
      endExclusive: fromIstWallClock(next),
      label: formatDayLabel(cursor),
      date: istDateKey(cursor),
    });
    cursor = next;
  }
  return buckets;
};

const bucketIndex = (buckets: Bucket[], date: Date): number => {
  const t = date.getTime();
  for (let i = 0; i < buckets.length; i += 1) {
    if (t >= buckets[i].start.getTime() && t < buckets[i].endExclusive.getTime()) {
      return i;
    }
  }
  return -1;
};

interface SessionStats {
  first: number;
  last: number;
  pageViews: number;
}

interface ChannelAccumulator {
  visitorIds: Set<string>;
  sessionIds: Set<string>;
  pageViews: number;
  productViews: number;
  productClicks: number;
}

interface SourceAccumulator {
  visitorIds: Set<string>;
  sessionIds: Set<string>;
  sessionPageViews: Map<string, number>;
  pageViews: number;
  productViews: number;
  productClicks: number;
}

interface PageAccumulator {
  visitorIds: Set<string>;
  pageViews: number;
}

interface ProductAccumulator {
  productViews: number;
  productClicks: number;
  clickedVisitorIds: Set<string>;
}

interface CampaignAccumulator {
  visitorIds: Set<string>;
  sessionIds: Set<string>;
  productClicks: number;
}

interface EventAccumulator {
  visitorIds: Set<string>;
  sessions: Map<string, SessionStats>;
  pageViews: number;
  productViews: number;
  productClicks: number;
  productClickVisitorIds: Set<string>;
  storefrontOpenSessions: Set<string>;
  channels: Map<AnalyticsChannelName, ChannelAccumulator>;
  sources: Map<string, SourceAccumulator>;
  pages: Map<string, PageAccumulator>;
  products: Map<string, ProductAccumulator>;
  campaigns: Map<string, CampaignAccumulator>;
}

const analyticsMetric = (
  value: number,
  previous?: number | null,
): AnalyticsMetric => ({
  value,
  change: previous == null ? null : pctChange(value, previous),
});

const emptyChannel = (): ChannelAccumulator => ({
  visitorIds: new Set(),
  sessionIds: new Set(),
  pageViews: 0,
  productViews: 0,
  productClicks: 0,
});

const emptySource = (): SourceAccumulator => ({
  visitorIds: new Set(),
  sessionIds: new Set(),
  sessionPageViews: new Map(),
  pageViews: 0,
  productViews: 0,
  productClicks: 0,
});

const emptyEventAccumulator = (): EventAccumulator => ({
  visitorIds: new Set(),
  sessions: new Map(),
  pageViews: 0,
  productViews: 0,
  productClicks: 0,
  productClickVisitorIds: new Set(),
  storefrontOpenSessions: new Set(),
  channels: new Map(),
  sources: new Map(),
  pages: new Map(),
  products: new Map(),
  campaigns: new Map(),
});

const loadAnalyticsEvents = (
  storeId: string,
  gte: Date,
  lt: Date,
  channel?: AnalyticsChannelName,
) =>
  prisma.storeAnalyticsEvent.findMany({
    where: {
      storeId,
      createdAt: { gte, lt },
      ...(channel ? { channel } : {}),
    },
    select: {
      type: true,
      channel: true,
      visitorId: true,
      sessionId: true,
      path: true,
      productGroupId: true,
      source: true,
      utmCampaign: true,
      createdAt: true,
    },
  });

type AnalyticsEventRow = Awaited<ReturnType<typeof loadAnalyticsEvents>>[number];

const accumulateEvents = (events: AnalyticsEventRow[]): EventAccumulator => {
  const scope = emptyEventAccumulator();

  for (const event of events) {
    const time = event.createdAt.getTime();
    scope.visitorIds.add(event.visitorId);

    const session = scope.sessions.get(event.sessionId) ?? {
      first: time,
      last: time,
      pageViews: 0,
    };
    session.first = Math.min(session.first, time);
    session.last = Math.max(session.last, time);
    if (event.type === "PAGE_VIEW") session.pageViews += 1;
    scope.sessions.set(event.sessionId, session);

    const channel =
      scope.channels.get(event.channel) ?? emptyChannel();
    channel.visitorIds.add(event.visitorId);
    channel.sessionIds.add(event.sessionId);

    const sourceKey = event.source || "direct";
    const source = scope.sources.get(sourceKey) ?? emptySource();
    source.visitorIds.add(event.visitorId);
    source.sessionIds.add(event.sessionId);

    if (event.type === "PAGE_VIEW") {
      scope.pageViews += 1;
      channel.pageViews += 1;
      source.pageViews += 1;
      const sessionViews = source.sessionPageViews.get(event.sessionId) ?? 0;
      source.sessionPageViews.set(event.sessionId, sessionViews + 1);

      const page = scope.pages.get(event.path) ?? {
        visitorIds: new Set<string>(),
        pageViews: 0,
      };
      page.visitorIds.add(event.visitorId);
      page.pageViews += 1;
      scope.pages.set(event.path, page);

      if (event.channel === "STOREFRONT") {
        scope.storefrontOpenSessions.add(event.sessionId);
      }
    } else if (event.type === "PRODUCT_VIEW") {
      scope.productViews += 1;
      channel.productViews += 1;
      source.productViews += 1;
    } else {
      scope.productClicks += 1;
      scope.productClickVisitorIds.add(event.visitorId);
      channel.productClicks += 1;
      source.productClicks += 1;
    }

    scope.channels.set(event.channel, channel);
    scope.sources.set(sourceKey, source);

    if (event.productGroupId) {
      const product =
        scope.products.get(event.productGroupId) ?? {
          productViews: 0,
          productClicks: 0,
          clickedVisitorIds: new Set<string>(),
        };
      if (event.type === "PRODUCT_VIEW") {
        product.productViews += 1;
      } else if (event.type === "PRODUCT_CLICK") {
        product.productClicks += 1;
        product.clickedVisitorIds.add(event.visitorId);
      }
      scope.products.set(event.productGroupId, product);
    }

    if (event.utmCampaign) {
      const campaign =
        scope.campaigns.get(event.utmCampaign) ?? {
          visitorIds: new Set<string>(),
          sessionIds: new Set<string>(),
          productClicks: 0,
        };
      campaign.visitorIds.add(event.visitorId);
      campaign.sessionIds.add(event.sessionId);
      if (event.type === "PRODUCT_CLICK") campaign.productClicks += 1;
      scope.campaigns.set(event.utmCampaign, campaign);
    }
  }

  return scope;
};

const bounceRateOf = (sessions: Map<string, SessionStats>): number => {
  const withPageViews = [...sessions.values()].filter(
    (session) => session.pageViews > 0,
  );
  if (withPageViews.length === 0) return 0;
  const bounced = withPageViews.filter(
    (session) => session.pageViews === 1,
  ).length;
  return round2((bounced / withPageViews.length) * 100);
};

const averageSessionSecondsOf = (sessions: Map<string, SessionStats>): number => {
  if (sessions.size === 0) return 0;
  let totalMs = 0;
  for (const session of sessions.values()) {
    totalMs += Math.max(0, session.last - session.first);
  }
  return round2(totalMs / sessions.size / 1000);
};

const buildChannelRows = (
  scope: EventAccumulator,
): ChannelEngagementRow[] =>
  [...scope.channels.entries()]
    .map(([channel, row]) => ({
      channel,
      visitors: row.visitorIds.size,
      sessions: row.sessionIds.size,
      pageViews: row.pageViews,
      productViews: row.productViews,
      productClicks: row.productClicks,
    }))
    .sort((a, b) => b.visitors - a.visitors);

const buildSourceRows = (scope: EventAccumulator): SourceEngagementRow[] =>
  [...scope.sources.entries()]
    .map(([source, row]) => ({
      source,
      visitors: row.visitorIds.size,
      sessions: row.sessionIds.size,
      pageViews: row.pageViews,
      productViews: row.productViews,
      productClicks: row.productClicks,
      bounceRate: bounceRateOf(
        new Map(
          [...row.sessionPageViews.entries()].map(([sessionId, pageViews]) => [
            sessionId,
            { first: 0, last: 0, pageViews },
          ]),
        ),
      ),
    }))
    .sort((a, b) => b.visitors - a.visitors || b.sessions - a.sessions);

const buildCampaignRows = (scope: EventAccumulator): CampaignEngagementRow[] =>
  [...scope.campaigns.entries()]
    .map(([campaign, row]) => ({
      campaign,
      visitors: row.visitorIds.size,
      sessions: row.sessionIds.size,
      productClicks: row.productClicks,
    }))
    .sort((a, b) => b.visitors - a.visitors || b.productClicks - a.productClicks)
    .slice(0, 6);

const buildTopPages = (scope: EventAccumulator, limit = 6): StorefrontPageRow[] =>
  [...scope.pages.entries()]
    .map(([path, row]) => ({
      path,
      visitors: row.visitorIds.size,
      pageViews: row.pageViews,
    }))
    .sort((a, b) => b.pageViews - a.pageViews || b.visitors - a.visitors)
    .slice(0, limit);

const buildStorefrontSources = (
  scope: EventAccumulator,
  limit = 5,
): StorefrontSourceRow[] =>
  [...scope.sources.entries()]
    .map(([source, row]) => ({
      source,
      visitors: row.visitorIds.size,
      sessions: row.sessionIds.size,
    }))
    .sort((a, b) => b.sessions - a.sessions || b.visitors - a.visitors)
    .slice(0, limit);

const buildProductRows = async (
  storeId: string,
  scope: EventAccumulator,
  limit = 5,
): Promise<ProductEngagementRow[]> => {
  const ranked = [...scope.products.entries()]
    .map(([productGroupId, row]) => ({
      productGroupId,
      productViews: row.productViews,
      productClicks: row.productClicks,
      clickedVisitors: row.clickedVisitorIds.size,
    }))
    .sort(
      (a, b) =>
        b.productViews - a.productViews || b.productClicks - a.productClicks,
    )
    .slice(0, limit);

  if (ranked.length === 0) return [];

  const groups = await prisma.$queryRaw<
    Array<{
      id: string;
      title: string;
      brand: string;
      image: string | null;
    }>
  >(Prisma.sql`
    SELECT
      pg.id,
      pg.title,
      pg.brand,
      cover.url AS image
    FROM "ProductGroup" pg
    LEFT JOIN LATERAL (
      SELECT img.url
      FROM "ProductVariant" pv
      JOIN "ProductImage" img ON img."productVariantId" = pv.id
      WHERE pv.id = (
        SELECT first_variant.id
        FROM "ProductVariant" first_variant
        WHERE first_variant."productGroupId" = pg.id
        ORDER BY first_variant."createdAt" ASC, first_variant.id ASC
        LIMIT 1
      )
      ORDER BY img."isCover" DESC, img."createdAt" ASC
      LIMIT 1
    ) cover ON true
    WHERE pg."storeId" = ${storeId}
      AND pg.id IN (${Prisma.join(ranked.map((row) => row.productGroupId))})
  `);

  const groupMap = new Map(groups.map((group) => [group.id, group]));

  return ranked.map((row) => {
    const group = groupMap.get(row.productGroupId);
    return {
      ...row,
      title: group?.title ?? "Product",
      brand: group?.brand ?? "",
      image: group?.image ?? null,
    };
  });
};

const buildStorefrontTrend = (
  events: AnalyticsEventRow[],
  range: AnalyticsRange,
): {
  granularity: AnalyticsGranularity;
  points: StorefrontTrafficPoint[];
} => {
  const granularity = chooseGranularity(range.days);
  const buckets = buildBuckets(range.start, range.endExclusive, granularity);
  const points: StorefrontTrafficPoint[] = buckets.map((bucket) => ({
    date: bucket.date,
    label: bucket.label,
    visitors: 0,
    pageViews: 0,
    productViews: 0,
    productClicks: 0,
  }));
  const visitors = buckets.map(() => new Set<string>());

  for (const event of events) {
    const index = bucketIndex(buckets, event.createdAt);
    if (index < 0) continue;
    visitors[index].add(event.visitorId);

    if (event.type === "PAGE_VIEW") {
      points[index].pageViews += 1;
    } else if (event.type === "PRODUCT_VIEW") {
      points[index].productViews += 1;
    } else {
      points[index].productClicks += 1;
    }
  }

  points.forEach((point, index) => {
    point.visitors = visitors[index].size;
  });

  return { granularity, points };
};

const computeOverviewWindow = async (storeId: string, gte: Date, lt: Date) => {
  const [row] = await prisma.$queryRaw<
    Array<{
      revenue: unknown;
      orders: number;
      valid_orders: number;
      cancelled: number;
      customers: number;
      units_sold: number;
    }>
  >(Prisma.sql`
    SELECT
      COALESCE(SUM(o."totalAmount") FILTER (
        WHERE o.status::text NOT IN ('CANCELLED', 'RETURNED')
      ), 0) AS revenue,
      count(*)::int AS orders,
      count(*) FILTER (
        WHERE o.status::text NOT IN ('CANCELLED', 'RETURNED')
      )::int AS valid_orders,
      count(*) FILTER (
        WHERE o.status::text IN ('CANCELLED', 'RETURNED')
      )::int AS cancelled,
      count(DISTINCT o."buyerId")::int AS customers,
      COALESCE((
        SELECT SUM(oi.quantity)
        FROM "OrderItem" oi
        JOIN "Order" o2 ON o2.id = oi."orderId"
        WHERE o2."storeId" = ${storeId}
          AND o2."createdAt" >= ${gte}
          AND o2."createdAt" < ${lt}
          AND o2.status::text NOT IN ('CANCELLED', 'RETURNED')
      ), 0)::int AS units_sold
    FROM "Order" o
    WHERE o."storeId" = ${storeId}
      AND o."createdAt" >= ${gte}
      AND o."createdAt" < ${lt}
  `);

  const revenue = Number(row?.revenue ?? 0);
  const ordersCount = row?.orders ?? 0;
  const validOrders = row?.valid_orders ?? 0;

  return {
    revenue: round2(revenue),
    orders: ordersCount,
    averageOrderValue: validOrders > 0 ? round2(revenue / validOrders) : 0,
    unitsSold: row?.units_sold ?? 0,
    customers: row?.customers ?? 0,
    cancellationRate:
      ordersCount > 0 ? round2(((row?.cancelled ?? 0) / ordersCount) * 100) : 0,
  };
};

export const getAnalyticsOverview = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsOverview> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const [current, previous] = await Promise.all([
    computeOverviewWindow(storeId, range.start, range.endExclusive),
    range.prevStart && range.prevEnd
      ? computeOverviewWindow(storeId, range.prevStart, range.prevEnd)
      : Promise.resolve(null),
  ]);

  const metric = (key: keyof typeof current): AnalyticsMetric => ({
    value: current[key],
    change: previous ? pctChange(current[key], previous[key]) : null,
  });

  return {
    range: serializeRange(range),
    revenue: metric("revenue"),
    orders: metric("orders"),
    averageOrderValue: metric("averageOrderValue"),
    unitsSold: metric("unitsSold"),
    customers: metric("customers"),
    cancellationRate: metric("cancellationRate"),
  };
};

export const getAnalyticsRevenueTrend = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsRevenueTrend> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const granularity = chooseGranularity(range.days);
  const buckets = buildBuckets(range.start, range.endExclusive, granularity);

  const [orders, events] = await Promise.all([
    prisma.order.findMany({
      where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
      select: { createdAt: true, totalAmount: true, status: true },
    }),
    loadAnalyticsEvents(storeId, range.start, range.endExclusive),
  ]);

  const points: RevenueTrendPoint[] = buckets.map((bucket) => ({
    date: bucket.date,
    label: bucket.label,
    revenue: 0,
    orders: 0,
    visitors: 0,
  }));
  const visitorIds = buckets.map(() => new Set<string>());

  for (const order of orders) {
    const index = bucketIndex(buckets, order.createdAt);
    if (index < 0) continue;
    points[index].orders += 1;
    if (
      order.status !== "CANCELLED" &&
      order.status !== "RETURNED"
    ) {
      points[index].revenue += Number(order.totalAmount);
    }
  }

  for (const event of events) {
    const index = bucketIndex(buckets, event.createdAt);
    if (index >= 0) visitorIds[index].add(event.visitorId);
  }

  points.forEach((point, index) => {
    point.visitors = visitorIds[index].size;
    point.revenue = round2(point.revenue);
  });

  return { range: serializeRange(range), granularity, points };
};

export const getAnalyticsTraffic = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsTraffic> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const granularity = chooseGranularity(range.days);
  const buckets = buildBuckets(range.start, range.endExclusive, granularity);

  const [events, orders] = await Promise.all([
    loadAnalyticsEvents(storeId, range.start, range.endExclusive),
    prisma.order.findMany({
      where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
      select: { createdAt: true },
    }),
  ]);

  const points: TrafficPoint[] = buckets.map((bucket) => ({
    date: bucket.date,
    label: bucket.label,
    visitors: 0,
    pageViews: 0,
    orders: 0,
  }));
  const visitorIds = buckets.map(() => new Set<string>());

  for (const event of events) {
    const index = bucketIndex(buckets, event.createdAt);
    if (index < 0) continue;
    visitorIds[index].add(event.visitorId);
    if (event.type === "PAGE_VIEW") points[index].pageViews += 1;
  }

  for (const order of orders) {
    const index = bucketIndex(buckets, order.createdAt);
    if (index >= 0) points[index].orders += 1;
  }

  points.forEach((point, index) => {
    point.visitors = visitorIds[index].size;
  });

  return { range: serializeRange(range), granularity, points };
};

export const getAnalyticsBreakdown = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsBreakdown> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const where = {
    storeId,
    createdAt: { gte: range.start, lt: range.endExclusive },
  };

  const [byStatus, byPayment] = await Promise.all([
    prisma.order.groupBy({
      by: ["status"],
      where,
      _count: { _all: true },
    }),
    prisma.order.groupBy({
      by: ["paymentStatus"],
      where,
      _count: { _all: true },
    }),
  ]);

  return {
    range: serializeRange(range),
    byStatus: byStatus.map((row) => ({
      status: row.status,
      count: row._count._all,
    })),
    byPayment: byPayment.map((row) => ({
      status: row.paymentStatus,
      count: row._count._all,
    })),
  };
};

export const getAnalyticsTopProducts = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
  limit = 5,
): Promise<AnalyticsTopProducts> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);

  const rows = await prisma.$queryRaw<
    Array<{
      product_group_id: string;
      title: string;
      brand: string;
      image: string | null;
      units_sold: number;
      revenue: unknown;
    }>
  >(Prisma.sql`
    SELECT
      pg.id AS product_group_id,
      pg.title,
      pg.brand,
      (
        SELECT img.url
        FROM "ProductImage" img
        JOIN "ProductVariant" pv ON pv.id = img."productVariantId"
        WHERE pv."productGroupId" = pg.id
        ORDER BY img."isCover" DESC, img."createdAt" ASC
        LIMIT 1
      ) AS image,
      SUM(oi.quantity)::int AS units_sold,
      SUM(oi.total) AS revenue
    FROM "OrderItem" oi
    JOIN "Order" o ON o.id = oi."orderId"
    JOIN "ProductVariant" pv ON pv.id = oi."variantId"
    JOIN "ProductGroup" pg ON pg.id = pv."productGroupId"
    WHERE o."storeId" = ${storeId}
      AND o."createdAt" >= ${range.start}
      AND o."createdAt" < ${range.endExclusive}
      AND o.status::text NOT IN ('CANCELLED', 'RETURNED')
      AND oi."variantId" IS NOT NULL
    GROUP BY pg.id, pg.title, pg.brand
    ORDER BY SUM(oi.total) DESC
    LIMIT ${limit}::int
  `);

  const products: TopProduct[] = rows.map((row) => ({
    productGroupId: row.product_group_id,
    title: row.title,
    brand: row.brand,
    image: row.image ?? null,
    unitsSold: row.units_sold,
    revenue: round2(Number(row.revenue ?? 0)),
  }));

  return { range: serializeRange(range), products };
};

interface ProductWindowMetrics {
  revenue: number;
  unitsSold: number;
  productsSold: number;
  averageUnitsPerOrder: number;
  productViews: number;
  productClicks: number;
  clickedVisitors: number;
  viewToClickRate: number;
}

const computeProductWindow = async (
  storeId: string,
  gte: Date,
  lt: Date,
): Promise<{
  metrics: ProductWindowMetrics;
  sales: Map<string, { unitsSold: number; revenue: number }>;
  engagement: Map<string, ProductAccumulator>;
}> => {
  const [salesRows, eventRows] = await Promise.all([
    prisma.$queryRaw<
      Array<{
        valid_orders: number;
        sales:
          | Array<{
              product_group_id: string;
              units_sold: number;
              revenue: unknown;
            }>
          | null;
      }>
    >(Prisma.sql`
      SELECT
        (
          SELECT count(*)::int
          FROM "Order" o
          WHERE o."storeId" = ${storeId}
            AND o."createdAt" >= ${gte}
            AND o."createdAt" < ${lt}
            AND o.status::text NOT IN ('CANCELLED', 'RETURNED')
        ) AS valid_orders,
        COALESCE((
          SELECT json_agg(s)
          FROM (
            SELECT
              pv."productGroupId" AS product_group_id,
              SUM(oi.quantity)::int AS units_sold,
              SUM(oi.total) AS revenue
            FROM "OrderItem" oi
            JOIN "Order" o ON o.id = oi."orderId"
            JOIN "ProductVariant" pv ON pv.id = oi."variantId"
            WHERE o."storeId" = ${storeId}
              AND o."createdAt" >= ${gte}
              AND o."createdAt" < ${lt}
              AND o.status::text NOT IN ('CANCELLED', 'RETURNED')
              AND oi."variantId" IS NOT NULL
            GROUP BY pv."productGroupId"
          ) s
        ), '[]'::json) AS sales
    `),
    prisma.$queryRaw<
      Array<{
        product_views: number;
        product_clicks: number;
        clicked_visitors: number;
        groups:
          | Array<{
              product_group_id: string;
              product_views: number;
              product_clicks: number;
              clicked_visitors: string[] | null;
            }>
          | null;
      }>
    >(Prisma.sql`
      SELECT
        count(*) FILTER (WHERE e.type::text = 'PRODUCT_VIEW')::int AS product_views,
        count(*) FILTER (WHERE e.type::text = 'PRODUCT_CLICK')::int AS product_clicks,
        count(DISTINCT e."visitorId") FILTER (
          WHERE e.type::text = 'PRODUCT_CLICK'
        )::int AS clicked_visitors,
        COALESCE((
          SELECT json_agg(g)
          FROM (
            SELECT
              e."productGroupId" AS product_group_id,
              count(*) FILTER (WHERE e.type::text = 'PRODUCT_VIEW')::int AS product_views,
              count(*) FILTER (WHERE e.type::text = 'PRODUCT_CLICK')::int AS product_clicks,
              json_agg(DISTINCT e."visitorId") FILTER (
                WHERE e.type::text = 'PRODUCT_CLICK'
              ) AS clicked_visitors
            FROM "StoreAnalyticsEvent" e
            WHERE e."storeId" = ${storeId}
              AND e."createdAt" >= ${gte}
              AND e."createdAt" < ${lt}
              AND e.type::text IN ('PRODUCT_VIEW', 'PRODUCT_CLICK')
              AND e."productGroupId" IS NOT NULL
            GROUP BY e."productGroupId"
          ) g
        ), '[]'::json) AS groups
      FROM "StoreAnalyticsEvent" e
      WHERE e."storeId" = ${storeId}
        AND e."createdAt" >= ${gte}
        AND e."createdAt" < ${lt}
        AND e.type::text IN ('PRODUCT_VIEW', 'PRODUCT_CLICK')
    `),
  ]);

  const salesSummary = salesRows[0];
  const sales = new Map<string, { unitsSold: number; revenue: number }>();
  for (const row of salesSummary?.sales ?? []) {
    sales.set(row.product_group_id, {
      unitsSold: row.units_sold ?? 0,
      revenue: Number(row.revenue ?? 0),
    });
  }

  const eventSummary = eventRows[0];
  const engagement = new Map<string, ProductAccumulator>();
  for (const group of eventSummary?.groups ?? []) {
    engagement.set(group.product_group_id, {
      productViews: group.product_views ?? 0,
      productClicks: group.product_clicks ?? 0,
      clickedVisitorIds: new Set(group.clicked_visitors ?? []),
    });
  }

  const validOrders = salesSummary?.valid_orders ?? 0;
  const unitsSold = [...sales.values()].reduce(
    (sum, entry) => sum + entry.unitsSold,
    0,
  );
  const revenue = [...sales.values()].reduce(
    (sum, entry) => sum + entry.revenue,
    0,
  );
  const productsSold = [...sales.values()].filter(
    (entry) => entry.unitsSold > 0,
  ).length;
  const productViews = eventSummary?.product_views ?? 0;
  const productClicks = eventSummary?.product_clicks ?? 0;

  return {
    metrics: {
      revenue: round2(revenue),
      unitsSold,
      productsSold,
      averageUnitsPerOrder:
        validOrders > 0 ? round2(unitsSold / validOrders) : 0,
      productViews,
      productClicks,
      clickedVisitors: eventSummary?.clicked_visitors ?? 0,
      viewToClickRate:
        productViews > 0 ? round2((productClicks / productViews) * 100) : 0,
    },
    sales,
    engagement,
  };
};

export const getAnalyticsProductSummary = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
  limit = 10,
): Promise<AnalyticsProductSummary> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);

  const [current, previous] = await Promise.all([
    computeProductWindow(storeId, range.start, range.endExclusive),
    range.prevStart && range.prevEnd
      ? computeProductWindow(storeId, range.prevStart, range.prevEnd)
      : Promise.resolve(null),
  ]);

  const productIds = new Set([
    ...current.sales.keys(),
    ...current.engagement.keys(),
  ]);

  const productGroups = productIds.size
    ? await prisma.$queryRaw<
        Array<{
          id: string;
          title: string;
          brand: string;
          category: string;
          image: string | null;
        }>
      >(Prisma.sql`
        SELECT
          pg.id,
          pg.title,
          pg.brand,
          cat.name AS category,
          (
            SELECT img.url
            FROM "ProductImage" img
            JOIN "ProductVariant" pv ON pv.id = img."productVariantId"
            WHERE pv."productGroupId" = pg.id
            ORDER BY img."isCover" DESC, img."createdAt" ASC
            LIMIT 1
          ) AS image
        FROM "ProductGroup" pg
        JOIN "Category" cat ON cat.id = pg."categoryId"
        WHERE pg."storeId" = ${storeId}
          AND pg.id IN (${Prisma.join([...productIds])})
      `)
    : [];

  const rows: ProductAnalyticsRow[] = productGroups.map((group) => {
    const sale = current.sales.get(group.id);
    const engagement = current.engagement.get(group.id);

    return {
      productGroupId: group.id,
      title: group.title,
      brand: group.brand,
      category: group.category,
      image: group.image ?? null,
      unitsSold: sale?.unitsSold ?? 0,
      revenue: round2(sale?.revenue ?? 0),
      productViews: engagement?.productViews ?? 0,
      productClicks: engagement?.productClicks ?? 0,
      clickedVisitors: engagement?.clickedVisitorIds.size ?? 0,
    };
  });

  const categoryMap = new Map<string, ProductCategoryRow>();

  for (const row of rows) {
    const category = categoryMap.get(row.category) ?? {
      category: row.category,
      revenue: 0,
      unitsSold: 0,
      productViews: 0,
      productClicks: 0,
    };
    category.revenue += row.revenue;
    category.unitsSold += row.unitsSold;
    category.productViews += row.productViews;
    category.productClicks += row.productClicks;
    categoryMap.set(row.category, category);
  }

  const metric = (key: keyof ProductWindowMetrics): AnalyticsMetric =>
    analyticsMetric(
      current.metrics[key],
      previous ? previous.metrics[key] : null,
    );

  const products = rows
    .sort(
      (a, b) =>
        b.revenue - a.revenue ||
        b.unitsSold - a.unitsSold ||
        b.productViews - a.productViews,
    )
    .slice(0, limit);

  const categories = [...categoryMap.values()]
    .map((category) => ({
      ...category,
      revenue: round2(category.revenue),
    }))
    .sort(
      (a, b) =>
        b.revenue - a.revenue ||
        b.unitsSold - a.unitsSold ||
        b.productViews - a.productViews,
    )
    .slice(0, 8);

  return {
    range: serializeRange(range),
    productRevenue: metric("revenue"),
    unitsSold: metric("unitsSold"),
    productsSold: metric("productsSold"),
    averageUnitsPerOrder: metric("averageUnitsPerOrder"),
    productViews: metric("productViews"),
    productClicks: metric("productClicks"),
    clickedVisitors: metric("clickedVisitors"),
    viewToClickRate: metric("viewToClickRate"),
    products,
    categories,
  };
};

export const getAnalyticsProductClicksViews = async (
  storeId: string,
  options: {
    page: number;
    limit: number;
    search?: string;
    start?: Date | null;
    endExclusive?: Date | null;
  },
): Promise<AnalyticsProductClicksViews> => {
  const { page, limit, search } = options;
  const range = await resolveAnalyticsRange(
    storeId,
    options.start,
    options.endExclusive,
  );

  const searchFilter = search
    ? Prisma.sql`AND (
        strpos(lower(pg.title), lower(${search})) > 0
        OR strpos(lower(pg.brand), lower(${search})) > 0
        OR strpos(lower(cat.name), lower(${search})) > 0
        OR EXISTS (
          SELECT 1
          FROM "ProductVariant" sv
          WHERE sv."productGroupId" = pg.id
            AND (
              strpos(lower(sv.sku), lower(${search})) > 0
              OR strpos(lower(sv.name), lower(${search})) > 0
              OR strpos(lower(COALESCE(sv."variantValue", '')), lower(${search})) > 0
              OR EXISTS (
                SELECT 1
                FROM "VariantSizeInventory" size_search
                WHERE size_search."productVariantId" = sv.id
                  AND strpos(lower(size_search.sku), lower(${search})) > 0
              )
            )
        )
      )`
    : Prisma.empty;
  const skip = (page - 1) * limit;

  const [countRows, rows] = await Promise.all([
    prisma.$queryRaw<Array<{ total: number }>>(Prisma.sql`
      SELECT count(*)::int AS total
      FROM "ProductGroup" pg
      JOIN "Category" cat ON cat.id = pg."categoryId"
      WHERE pg."storeId" = ${storeId}
        ${searchFilter}
    `),
    prisma.$queryRaw<
      Array<{
        id: string;
        title: string;
        brand: string;
        category: string;
        image: string | null;
        skus: string[] | null;
        variant_count: number;
        marketly_views: number;
        marketly_clicks: number;
        direct_views: number;
        direct_clicks: number;
      }>
    >(Prisma.sql`
      SELECT
        pg.id,
        pg.title,
        pg.brand,
        cat.name AS category,
        (
          SELECT img.url
          FROM "ProductImage" img
          JOIN "ProductVariant" pv ON pv.id = img."productVariantId"
          WHERE pv."productGroupId" = pg.id
          ORDER BY img."isCover" DESC, img."createdAt" ASC
          LIMIT 1
        ) AS image,
        COALESCE((
          SELECT json_agg(x.sku ORDER BY x.first_created ASC, x.id ASC)
          FROM (
            SELECT DISTINCT ON (sku_row.sku)
              sku_row.sku,
              sku_row.first_created,
              sku_row.id
            FROM (
              SELECT
                pv.sku,
                pv."createdAt" AS first_created,
                pv.id
              FROM "ProductVariant" pv
              WHERE pv."productGroupId" = pg.id
                AND pv.sku <> ''
              UNION ALL
              SELECT
                si.sku,
                si."createdAt" AS first_created,
                si.id
              FROM "VariantSizeInventory" si
              JOIN "ProductVariant" pv ON pv.id = si."productVariantId"
              WHERE pv."productGroupId" = pg.id
                AND si.sku <> ''
            ) sku_row
            ORDER BY sku_row.sku, sku_row.first_created ASC, sku_row.id ASC
          ) x
        ), '[]'::json) AS skus,
        (
          SELECT count(*)::int
          FROM "ProductVariant" cv
          WHERE cv."productGroupId" = pg.id
        ) AS variant_count,
        COALESCE(eng.marketly_views, 0)::int AS marketly_views,
        COALESCE(eng.marketly_clicks, 0)::int AS marketly_clicks,
        COALESCE(eng.direct_views, 0)::int AS direct_views,
        COALESCE(eng.direct_clicks, 0)::int AS direct_clicks
      FROM "ProductGroup" pg
      JOIN "Category" cat ON cat.id = pg."categoryId"
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (
            WHERE e.channel::text = 'MARKETPLACE' AND e.type::text = 'PRODUCT_VIEW'
          )::int AS marketly_views,
          count(*) FILTER (
            WHERE e.channel::text = 'MARKETPLACE' AND e.type::text = 'PRODUCT_CLICK'
          )::int AS marketly_clicks,
          count(*) FILTER (
            WHERE e.channel::text <> 'MARKETPLACE' AND e.type::text = 'PRODUCT_VIEW'
          )::int AS direct_views,
          count(*) FILTER (
            WHERE e.channel::text <> 'MARKETPLACE' AND e.type::text = 'PRODUCT_CLICK'
          )::int AS direct_clicks
        FROM "StoreAnalyticsEvent" e
        WHERE e."storeId" = ${storeId}
          AND e."productGroupId" = pg.id
          AND e."createdAt" >= ${range.start}
          AND e."createdAt" < ${range.endExclusive}
          AND e.type::text IN ('PRODUCT_VIEW', 'PRODUCT_CLICK')
      ) eng ON true
      WHERE pg."storeId" = ${storeId}
        ${searchFilter}
      ORDER BY pg.title ASC, pg.id ASC
      LIMIT ${limit}::int OFFSET ${skip}::int
    `),
  ]);

  const total = countRows[0]?.total ?? 0;
  const products: ProductClicksViewsRow[] = rows.map((row) => ({
    productGroupId: row.id,
    title: row.title,
    brand: row.brand,
    category: row.category,
    image: row.image ?? null,
    skus: row.skus ?? [],
    variantCount: row.variant_count ?? 0,
    marketly: {
      views: row.marketly_views ?? 0,
      clicks: row.marketly_clicks ?? 0,
    },
    direct: {
      views: row.direct_views ?? 0,
      clicks: row.direct_clicks ?? 0,
    },
  }));

  return {
    range: serializeRange(range),
    products,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

export const getAnalyticsWeekday = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsWeekday> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);

  const orders = await prisma.order.findMany({
    where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
    select: { createdAt: true, totalAmount: true, status: true },
  });

  const days: WeekdayPoint[] = ANALYTICS_WEEKDAYS.map((day) => ({
    day,
    orders: 0,
    revenue: 0,
  }));

  for (const order of orders) {
    const index = (toIstWallClock(order.createdAt).getUTCDay() + 6) % 7;
    days[index].orders += 1;
    if (
      order.status !== "CANCELLED" &&
      order.status !== "RETURNED"
    ) {
      days[index].revenue += Number(order.totalAmount);
    }
  }

  for (const day of days) day.revenue = round2(day.revenue);

  return { range: serializeRange(range), days };
};

const ORDER_VALUE_BUCKETS: { label: string; min: number; max: number }[] = [
  { label: "₹0–10k", min: 0, max: 10000 },
  { label: "₹10k–25k", min: 10000, max: 25000 },
  { label: "₹25k–50k", min: 25000, max: 50000 },
  { label: "₹50k–100k", min: 50000, max: 100000 },
  { label: "₹100k–250k", min: 100000, max: 250000 },
  { label: "₹250k–500k", min: 250000, max: 500000 },
  { label: "₹500k+", min: 500000, max: Number.POSITIVE_INFINITY },
];

export const getAnalyticsOrderValue = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsOrderValue> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);

  const orders = await prisma.order.findMany({
    where: {
      storeId,
      createdAt: { gte: range.start, lt: range.endExclusive },
      status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
    },
    select: { totalAmount: true },
  });

  const buckets: OrderValueBucket[] = ORDER_VALUE_BUCKETS.map((bucket) => ({
    label: bucket.label,
    count: 0,
  }));

  for (const order of orders) {
    const value = Number(order.totalAmount);
    const index = ORDER_VALUE_BUCKETS.findIndex(
      (bucket) => value >= bucket.min && value < bucket.max,
    );
    if (index >= 0) buckets[index].count += 1;
  }

  return { range: serializeRange(range), buckets };
};

export const getAnalyticsCustomerGrowth = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsCustomerGrowth> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const granularity = chooseGranularity(range.days);
  const buckets = buildBuckets(range.start, range.endExclusive, granularity);

  const [firstOrders, orders] = await Promise.all([
    prisma.order.groupBy({
      by: ["buyerId"],
      where: { storeId },
      _min: { createdAt: true },
    }),
    prisma.order.findMany({
      where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
      select: { buyerId: true, createdAt: true },
    }),
  ]);

  const firstOrderMap = new Map(
    firstOrders
      .filter((row) => row._min.createdAt)
      .map((row) => [row.buyerId, row._min.createdAt as Date]),
  );

  const newSets = buckets.map(() => new Set<string>());
  const returningSets = buckets.map(() => new Set<string>());

  for (const order of orders) {
    const index = bucketIndex(buckets, order.createdAt);
    if (index < 0) continue;

    const first = firstOrderMap.get(order.buyerId);
    const isNew =
      first !== undefined &&
      first >= buckets[index].start &&
      first < buckets[index].endExclusive;

    if (isNew) newSets[index].add(order.buyerId);
    else returningSets[index].add(order.buyerId);
  }

  const points: CustomerGrowthPoint[] = buckets.map((bucket, index) => ({
    date: bucket.date,
    label: bucket.label,
    newCustomers: newSets[index].size,
    returningCustomers: returningSets[index].size,
  }));

  return { range: serializeRange(range), granularity, points };
};

export const getAnalyticsTopCustomers = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
  limit = 5,
): Promise<AnalyticsTopCustomers> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);

  const orders = await prisma.order.findMany({
    where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
    select: {
      buyerId: true,
      totalAmount: true,
      status: true,
      createdAt: true,
    },
  });

  const totals = new Map<
    string,
    {
      orders: number;
      validOrders: number;
      revenue: number;
      lastOrderAt: Date;
    }
  >();

  for (const order of orders) {
    const entry = totals.get(order.buyerId) ?? {
      orders: 0,
      validOrders: 0,
      revenue: 0,
      lastOrderAt: order.createdAt,
    };
    entry.orders += 1;
    entry.lastOrderAt =
      order.createdAt > entry.lastOrderAt ? order.createdAt : entry.lastOrderAt;
    if (
      order.status !== "CANCELLED" &&
      order.status !== "RETURNED"
    ) {
      entry.validOrders += 1;
      entry.revenue += Number(order.totalAmount);
    }
    totals.set(order.buyerId, entry);
  }

  const sorted = [...totals.entries()]
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, limit);

  const users = sorted.length
    ? await prisma.user.findMany({
        where: { id: { in: sorted.map(([id]) => id) } },
        select: { id: true, name: true, email: true },
      })
    : [];

  const userMap = new Map(users.map((user) => [user.id, user]));

  const customers: TopCustomer[] = sorted.map(([id, value]) => ({
    id,
    name: userMap.get(id)?.name ?? "Unknown customer",
    email: userMap.get(id)?.email ?? "",
    orders: value.orders,
    revenue: round2(value.revenue),
    averageOrderValue:
      value.validOrders > 0 ? round2(value.revenue / value.validOrders) : 0,
    lastOrderAt: value.lastOrderAt.toISOString(),
  }));

  return { range: serializeRange(range), customers };
};

interface CustomerWindowMetrics {
  customers: number;
  newCustomers: number;
  returningCustomers: number;
  repeatRate: number;
  revenue: number;
  revenuePerCustomer: number;
  ordersPerCustomer: number;
  averageOrderValue: number;
}

const computeCustomerWindow = async (
  storeId: string,
  gte: Date,
  lt: Date,
): Promise<{
  metrics: CustomerWindowMetrics;
  valueBands: CustomerValueBand[];
}> => {
  const [orders, firstOrders] = await Promise.all([
    prisma.order.findMany({
      where: { storeId, createdAt: { gte, lt } },
      select: { buyerId: true, totalAmount: true, status: true },
    }),
    prisma.order.groupBy({
      by: ["buyerId"],
      where: { storeId },
      _min: { createdAt: true },
    }),
  ]);

  const firstOrderMap = new Map(
    firstOrders
      .filter((row) => row._min.createdAt)
      .map((row) => [row.buyerId, row._min.createdAt as Date]),
  );

  const customerIds = new Set<string>();
  const newCustomerIds = new Set<string>();
  const returningCustomerIds = new Set<string>();
  const orderCounts = new Map<string, number>();
  const revenueByCustomer = new Map<string, number>();
  let revenue = 0;
  let validOrders = 0;

  for (const order of orders) {
    customerIds.add(order.buyerId);
    orderCounts.set(
      order.buyerId,
      (orderCounts.get(order.buyerId) ?? 0) + 1,
    );

    const firstOrder = firstOrderMap.get(order.buyerId);
    if (firstOrder && firstOrder >= gte && firstOrder < lt) {
      newCustomerIds.add(order.buyerId);
    } else {
      returningCustomerIds.add(order.buyerId);
    }

    if (
      order.status !== "CANCELLED" &&
      order.status !== "RETURNED"
    ) {
      validOrders += 1;
      revenue += Number(order.totalAmount);
      revenueByCustomer.set(
        order.buyerId,
        (revenueByCustomer.get(order.buyerId) ?? 0) + Number(order.totalAmount),
      );
    }
  }

  const customers = customerIds.size;
  const repeatCustomers = [...orderCounts.values()].filter(
    (count) => count > 1,
  ).length;

  const valueBands: CustomerValueBand[] = ORDER_VALUE_BUCKETS.map((bucket) => ({
    label: bucket.label,
    customers: 0,
  }));

  for (const buyerId of customerIds) {
    const spend = revenueByCustomer.get(buyerId) ?? 0;
    const index = ORDER_VALUE_BUCKETS.findIndex(
      (bucket) => spend >= bucket.min && spend < bucket.max,
    );
    if (index >= 0) valueBands[index].customers += 1;
  }

  return {
    metrics: {
      customers,
      newCustomers: newCustomerIds.size,
      returningCustomers: returningCustomerIds.size,
      repeatRate:
        customers > 0 ? round2((repeatCustomers / customers) * 100) : 0,
      revenue: round2(revenue),
      revenuePerCustomer:
        customers > 0 ? round2(revenue / customers) : 0,
      ordersPerCustomer:
        customers > 0 ? round2(orders.length / customers) : 0,
      averageOrderValue:
        validOrders > 0 ? round2(revenue / validOrders) : 0,
    },
    valueBands,
  };
};

export const getAnalyticsCustomerSummary = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsCustomerSummary> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);

  const [current, previous] = await Promise.all([
    computeCustomerWindow(storeId, range.start, range.endExclusive),
    range.prevStart && range.prevEnd
      ? computeCustomerWindow(storeId, range.prevStart, range.prevEnd)
      : Promise.resolve(null),
  ]);

  const metric = (key: keyof CustomerWindowMetrics): AnalyticsMetric =>
    analyticsMetric(
      current.metrics[key],
      previous ? previous.metrics[key] : null,
    );

  return {
    range: serializeRange(range),
    customers: metric("customers"),
    newCustomers: metric("newCustomers"),
    returningCustomers: metric("returningCustomers"),
    repeatRate: metric("repeatRate"),
    revenue: metric("revenue"),
    revenuePerCustomer: metric("revenuePerCustomer"),
    ordersPerCustomer: metric("ordersPerCustomer"),
    averageOrderValue: metric("averageOrderValue"),
    valueBands: current.valueBands,
  };
};

/* -------------------------------------------------------------------------- */
/*                          Analytics sales (date range)                      */
/* -------------------------------------------------------------------------- */

export interface SalesOriginRow {
  origin: string;
  orders: number;
  revenue: number;
}

export interface SalesOriginPerformance extends SalesOriginRow {
  netRevenue: number;
  averageOrderValue: number;
  unitsSold: number;
  discountTotal: number;
  refundedAmount: number;
  cancelledOrders: number;
  cancellationRate: number;
}

export interface SalesPaymentMethodRow {
  method: string;
  orders: number;
  revenue: number;
}

export interface SalesTopCoupon {
  code: string;
  name: string;
  orders: number;
  discountTotal: number;
}

export interface SalesCouponSummary {
  orders: number;
  ordersWithCoupon: number;
  uniqueCoupons: number;
  couponDiscountTotal: number;
  revenueFromCouponOrders: number;
  topCoupon: SalesTopCoupon | null;
}

export interface AnalyticsSalesSummary {
  range: RangeMeta;
  grossRevenue: AnalyticsMetric;
  netRevenue: AnalyticsMetric;
  orders: AnalyticsMetric;
  averageOrderValue: AnalyticsMetric;
  unitsSold: AnalyticsMetric;
  discountTotal: AnalyticsMetric;
  refundedAmount: AnalyticsMetric;
  cancellationRate: AnalyticsMetric;
  refundRate: AnalyticsMetric;
  byOrigin: SalesOriginPerformance[];
  paymentMethods: SalesPaymentMethodRow[];
  coupons: SalesCouponSummary;
}

/** Refund rows that still count as money leaving the store. */
const REFUND_COUNTED_STATUSES = ["PENDING", "PROCESSING", "SUCCESS"] as const;

interface SalesWindow {
  grossRevenue: number;
  refundedAmount: number;
  orders: number;
  averageOrderValue: number;
  unitsSold: number;
  discountTotal: number;
  cancellationRate: number;
  refundRate: number;
  byOrigin: SalesOriginPerformance[];
  paymentMethods: SalesPaymentMethodRow[];
  coupons: SalesCouponSummary;
}

const computeSalesWindow = async (
  storeId: string,
  gte: Date,
  lt: Date,
): Promise<SalesWindow> => {
  const [orders, refundRows] = await Promise.all([
    prisma.$queryRaw<
      Array<{
        id: string;
        total_amount: unknown;
        discount_amount: unknown;
        status: string;
        origin: string;
        payment_method: string | null;
        units_sold: number;
        coupon_id: string | null;
        coupon_discount: unknown | null;
        coupon_code: string | null;
        coupon_name: string | null;
      }>
    >(Prisma.sql`
      SELECT
        o.id,
        o."totalAmount" AS total_amount,
        o."discountAmount" AS discount_amount,
        o.status::text AS status,
        o.origin::text AS origin,
        o."paymentMethod" AS payment_method,
        COALESCE((
          SELECT SUM(oi.quantity)
          FROM "OrderItem" oi
          WHERE oi."orderId" = o.id
        ), 0)::int AS units_sold,
        cr."couponId" AS coupon_id,
        cr."discountAmount" AS coupon_discount,
        c.code AS coupon_code,
        c.name AS coupon_name
      FROM "Order" o
      LEFT JOIN "CouponRedemption" cr ON cr."orderId" = o.id
      LEFT JOIN "Coupon" c ON c.id = cr."couponId"
      WHERE o."storeId" = ${storeId}
        AND o."createdAt" >= ${gte}
        AND o."createdAt" < ${lt}
    `),
    prisma.$queryRaw<Array<{ origin: string; total: unknown }>>(Prisma.sql`
      SELECT
        o.origin::text AS origin,
        SUM(r.amount) AS total
      FROM "Refund" r
      JOIN "Order" o ON o.id = r."orderId"
      WHERE o."storeId" = ${storeId}
        AND r."createdAt" >= ${gte}
        AND r."createdAt" < ${lt}
        AND r.status::text IN ('PENDING', 'PROCESSING', 'SUCCESS')
      GROUP BY o.origin
    `),
  ]);

  let grossRevenue = 0;
  let validOrders = 0;
  let cancelled = 0;
  let discountTotal = 0;
  let ordersWithCoupon = 0;
  let couponDiscountTotal = 0;
  let revenueFromCouponOrders = 0;
  let refundedAmount = 0;
  let totalUnitsSold = 0;

  const originMap = new Map<string, SalesOriginPerformance>();
  const methodMap = new Map<string, SalesPaymentMethodRow>();
  const couponMap = new Map<string, SalesTopCoupon>();

  for (const order of orders) {
    const amount = Number(order.total_amount);
    const discount = Number(order.discount_amount);
    const isRevenueOrder =
      order.status !== "CANCELLED" && order.status !== "RETURNED";

    const origin = originMap.get(order.origin) ?? {
      origin: order.origin,
      orders: 0,
      revenue: 0,
      netRevenue: 0,
      averageOrderValue: 0,
      unitsSold: 0,
      discountTotal: 0,
      refundedAmount: 0,
      cancelledOrders: 0,
      cancellationRate: 0,
    };
    origin.orders += 1;

    const method = order.payment_method?.trim() || "Unknown";
    const payment = methodMap.get(method) ?? {
      method,
      orders: 0,
      revenue: 0,
    };
    payment.orders += 1;

    if (isRevenueOrder) {
      grossRevenue += amount;
      validOrders += 1;
      discountTotal += discount;
      origin.revenue += amount;
      origin.discountTotal += discount;
      origin.unitsSold += order.units_sold ?? 0;
      totalUnitsSold += order.units_sold ?? 0;
      payment.revenue += amount;
      if (order.coupon_id) {
        const couponDiscount = Number(order.coupon_discount ?? 0);
        ordersWithCoupon += 1;
        couponDiscountTotal += couponDiscount;
        revenueFromCouponOrders += amount;
        const coupon = couponMap.get(order.coupon_id) ?? {
          code: order.coupon_code ?? "",
          name: order.coupon_name ?? "",
          orders: 0,
          discountTotal: 0,
        };
        coupon.orders += 1;
        coupon.discountTotal += couponDiscount;
        couponMap.set(order.coupon_id, coupon);
      }
    } else {
      cancelled += 1;
      origin.cancelledOrders += 1;
    }

    originMap.set(order.origin, origin);
    methodMap.set(method, payment);
  }

  for (const refund of refundRows) {
    const amount = Number(refund.total ?? 0);
    refundedAmount += amount;
    const origin = originMap.get(refund.origin);
    if (origin) origin.refundedAmount += amount;
  }

  const topCoupon =
    [...couponMap.values()].sort(
      (a, b) =>
        b.orders - a.orders ||
        b.discountTotal - a.discountTotal ||
        a.code.localeCompare(b.code),
    )[0] ?? null;

  return {
    grossRevenue: round2(grossRevenue),
    refundedAmount: round2(refundedAmount),
    orders: orders.length,
    averageOrderValue:
      validOrders > 0 ? round2(grossRevenue / validOrders) : 0,
    unitsSold: totalUnitsSold,
    discountTotal: round2(discountTotal),
    cancellationRate:
      orders.length > 0 ? round2((cancelled / orders.length) * 100) : 0,
    refundRate:
      grossRevenue > 0 ? round2((refundedAmount / grossRevenue) * 100) : 0,
    byOrigin: [...originMap.values()]
      .map((row) => {
        const paidOrders = row.orders - row.cancelledOrders;
        return {
          ...row,
          revenue: round2(row.revenue),
          netRevenue: round2(row.revenue - row.refundedAmount),
          averageOrderValue:
            paidOrders > 0 ? round2(row.revenue / paidOrders) : 0,
          discountTotal: round2(row.discountTotal),
          refundedAmount: round2(row.refundedAmount),
          cancellationRate:
            row.orders > 0
              ? round2((row.cancelledOrders / row.orders) * 100)
              : 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue),
    paymentMethods: [...methodMap.values()]
      .map((row) => ({ ...row, revenue: round2(row.revenue) }))
      .sort((a, b) => b.orders - a.orders),
    coupons: {
      orders: validOrders,
      ordersWithCoupon,
      uniqueCoupons: couponMap.size,
      couponDiscountTotal: round2(couponDiscountTotal),
      revenueFromCouponOrders: round2(revenueFromCouponOrders),
      topCoupon: topCoupon
        ? { ...topCoupon, discountTotal: round2(topCoupon.discountTotal) }
        : null,
    },
  };
};

export const getAnalyticsSalesSummary = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsSalesSummary> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const [current, previous] = await Promise.all([
    computeSalesWindow(storeId, range.start, range.endExclusive),
    range.prevStart && range.prevEnd
      ? computeSalesWindow(storeId, range.prevStart, range.prevEnd)
      : Promise.resolve(null),
  ]);

  const metric = (value: number, prev?: number): AnalyticsMetric => ({
    value,
    change: prev === undefined ? null : pctChange(value, prev),
  });

  return {
    range: serializeRange(range),
    grossRevenue: metric(current.grossRevenue, previous?.grossRevenue),
    netRevenue: metric(
      round2(current.grossRevenue - current.refundedAmount),
      previous
        ? round2(previous.grossRevenue - previous.refundedAmount)
        : undefined,
    ),
    orders: metric(current.orders, previous?.orders),
    averageOrderValue: metric(
      current.averageOrderValue,
      previous?.averageOrderValue,
    ),
    unitsSold: metric(current.unitsSold, previous?.unitsSold),
    discountTotal: metric(current.discountTotal, previous?.discountTotal),
    refundedAmount: metric(current.refundedAmount, previous?.refundedAmount),
    cancellationRate: metric(
      current.cancellationRate,
      previous?.cancellationRate,
    ),
    refundRate: metric(current.refundRate, previous?.refundRate),
    byOrigin: current.byOrigin,
    paymentMethods: current.paymentMethods,
    coupons: current.coupons,
  };
};

interface VisitorsWindow {
  visitors: number;
  sessions: number;
  pageViews: number;
  productViews: number;
  productClicks: number;
  storefrontOpens: number;
  bounceRate: number;
  averageSessionSeconds: number;
  byChannel: ChannelEngagementRow[];
  topProducts: ProductEngagementRow[];
}

const computeVisitorsWindow = async (
  storeId: string,
  gte: Date,
  lt: Date,
  includeTopProducts = true,
): Promise<VisitorsWindow> => {
  const events = await loadAnalyticsEvents(storeId, gte, lt);
  const scope = accumulateEvents(events);

  return {
    visitors: scope.visitorIds.size,
    sessions: scope.sessions.size,
    pageViews: scope.pageViews,
    productViews: scope.productViews,
    productClicks: scope.productClicks,
    storefrontOpens: scope.storefrontOpenSessions.size,
    bounceRate: bounceRateOf(scope.sessions),
    averageSessionSeconds: averageSessionSecondsOf(scope.sessions),
    byChannel: buildChannelRows(scope),
    topProducts: includeTopProducts
      ? await buildProductRows(storeId, scope)
      : [],
  };
};

export const getAnalyticsVisitors = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsVisitors> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const [current, previous] = await Promise.all([
    computeVisitorsWindow(storeId, range.start, range.endExclusive),
    range.prevStart && range.prevEnd
      ? computeVisitorsWindow(
          storeId,
          range.prevStart,
          range.prevEnd,
          false,
        )
      : Promise.resolve(null),
  ]);

  return {
    range: serializeRange(range),
    visitors: analyticsMetric(current.visitors, previous?.visitors),
    sessions: analyticsMetric(current.sessions, previous?.sessions),
    pageViews: analyticsMetric(current.pageViews, previous?.pageViews),
    productViews: analyticsMetric(current.productViews, previous?.productViews),
    productClicks: analyticsMetric(
      current.productClicks,
      previous?.productClicks,
    ),
    storefrontOpens: analyticsMetric(
      current.storefrontOpens,
      previous?.storefrontOpens,
    ),
    bounceRate: analyticsMetric(current.bounceRate, previous?.bounceRate),
    averageSessionSeconds: analyticsMetric(
      current.averageSessionSeconds,
      previous?.averageSessionSeconds,
    ),
    byChannel: current.byChannel,
    topProducts: current.topProducts,
  };
};

export const getAnalyticsTrafficSources = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsTrafficSources> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const [currentEvents, previousEvents] = await Promise.all([
    loadAnalyticsEvents(storeId, range.start, range.endExclusive),
    range.prevStart && range.prevEnd
      ? loadAnalyticsEvents(storeId, range.prevStart, range.prevEnd)
      : Promise.resolve(null),
  ]);
  const current = accumulateEvents(currentEvents);
  const previous = previousEvents ? accumulateEvents(previousEvents) : null;

  return {
    range: serializeRange(range),
    summary: {
      visitors: analyticsMetric(current.visitorIds.size, previous?.visitorIds.size),
      sessions: analyticsMetric(current.sessions.size, previous?.sessions.size),
      pageViews: analyticsMetric(current.pageViews, previous?.pageViews),
      productViews: analyticsMetric(
        current.productViews,
        previous?.productViews,
      ),
      productClicks: analyticsMetric(
        current.productClicks,
        previous?.productClicks,
      ),
      bounceRate: analyticsMetric(
        bounceRateOf(current.sessions),
        previous ? bounceRateOf(previous.sessions) : null,
      ),
    },
    sources: buildSourceRows(current),
    campaigns: buildCampaignRows(current),
    byChannel: buildChannelRows(current),
  };
};

export const getAnalyticsStorefront = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsStorefront> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const [currentEvents, previousEvents] = await Promise.all([
    loadAnalyticsEvents(
      storeId,
      range.start,
      range.endExclusive,
      "STOREFRONT",
    ),
    range.prevStart && range.prevEnd
      ? loadAnalyticsEvents(
          storeId,
          range.prevStart,
          range.prevEnd,
          "STOREFRONT",
        )
      : Promise.resolve(null),
  ]);
  const current = accumulateEvents(currentEvents);
  const previous = previousEvents ? accumulateEvents(previousEvents) : null;

  const visitors = current.visitorIds.size;
  const clickedVisitors = current.productClickVisitorIds.size;
  const previousVisitors = previous?.visitorIds.size ?? 0;
  const previousClickedVisitors = previous?.productClickVisitorIds.size ?? 0;

  const clickedVisitorRate =
    visitors > 0 ? round2((clickedVisitors / visitors) * 100) : 0;
  const previousClickedVisitorRate =
    previousVisitors > 0
      ? round2((previousClickedVisitors / previousVisitors) * 100)
      : 0;

  const trend = buildStorefrontTrend(currentEvents, range);

  return {
    range: serializeRange(range),
    granularity: trend.granularity,
    storefrontOpens: analyticsMetric(
      current.storefrontOpenSessions.size,
      previous?.storefrontOpenSessions.size,
    ),
    visitors: analyticsMetric(visitors, previous?.visitorIds.size),
    sessions: analyticsMetric(current.sessions.size, previous?.sessions.size),
    pageViews: analyticsMetric(current.pageViews, previous?.pageViews),
    productViews: analyticsMetric(
      current.productViews,
      previous?.productViews,
    ),
    productClicks: analyticsMetric(
      current.productClicks,
      previous?.productClicks,
    ),
    bounceRate: analyticsMetric(
      bounceRateOf(current.sessions),
      previous ? bounceRateOf(previous.sessions) : null,
    ),
    averageSessionSeconds: analyticsMetric(
      averageSessionSecondsOf(current.sessions),
      previous ? averageSessionSecondsOf(previous.sessions) : null,
    ),
    clickedVisitorRate: analyticsMetric(
      clickedVisitorRate,
      previous ? previousClickedVisitorRate : null,
    ),
    byChannel: buildChannelRows(current),
    topPages: buildTopPages(current),
    topProducts: await buildProductRows(storeId, current),
    sources: buildStorefrontSources(current),
    points: trend.points,
  };
};

export const getAnalyticsDailyStats = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsDailyStats> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const points = await loadStoreDailyStats(
    storeId,
    range.start,
    range.endExclusive,
  );

  return {
    range: serializeRange(range),
    granularity: "day",
    points,
  };
};

export interface SalesHourPoint {
  hour: number;
  label: string;
  orders: number;
  revenue: number;
}

export interface AnalyticsSalesHours {
  range: RangeMeta;
  points: SalesHourPoint[];
}

export const getAnalyticsSalesHours = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsSalesHours> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);

  const orders = await prisma.order.findMany({
    where: {
      storeId,
      createdAt: { gte: range.start, lt: range.endExclusive },
    },
    select: { createdAt: true, totalAmount: true, status: true },
  });

  const points: SalesHourPoint[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: String(hour).padStart(2, "0"),
    orders: 0,
    revenue: 0,
  }));

  for (const order of orders) {
    const point = points[toIstWallClock(order.createdAt).getUTCHours()];
    point.orders += 1;
    if (
      order.status !== "CANCELLED" &&
      order.status !== "RETURNED"
    ) {
      point.revenue += Number(order.totalAmount);
    }
  }

  for (const point of points) point.revenue = round2(point.revenue);

  return { range: serializeRange(range), points };
};

export interface RefundTrendPoint {
  date: string;
  label: string;
  amount: number;
  count: number;
}

export interface RefundReasonRow {
  reason: string;
  count: number;
  amount: number;
}

export interface AnalyticsRefunds {
  range: RangeMeta;
  granularity: AnalyticsGranularity;
  totalAmount: number;
  totalCount: number;
  points: RefundTrendPoint[];
  reasons: RefundReasonRow[];
}

export const getAnalyticsRefunds = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsRefunds> => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const granularity = chooseGranularity(range.days);
  const buckets = buildBuckets(range.start, range.endExclusive, granularity);

  const refunds = await prisma.refund.findMany({
    where: {
      order: { is: { storeId } },
      createdAt: { gte: range.start, lt: range.endExclusive },
      status: { in: [...REFUND_COUNTED_STATUSES] },
    },
    select: { createdAt: true, amount: true, reason: true },
  });

  const points: RefundTrendPoint[] = buckets.map((bucket) => ({
    date: bucket.date,
    label: bucket.label,
    amount: 0,
    count: 0,
  }));

  const reasonMap = new Map<string, RefundReasonRow>();
  let totalAmount = 0;

  for (const refund of refunds) {
    const amount = Number(refund.amount);
    totalAmount += amount;

    const index = bucketIndex(buckets, refund.createdAt);
    if (index >= 0) {
      points[index].amount += amount;
      points[index].count += 1;
    }

    const reason = refund.reason?.trim() || "No reason given";
    const row = reasonMap.get(reason) ?? { reason, count: 0, amount: 0 };
    row.count += 1;
    row.amount += amount;
    reasonMap.set(reason, row);
  }

  for (const point of points) point.amount = round2(point.amount);

  return {
    range: serializeRange(range),
    granularity,
    totalAmount: round2(totalAmount),
    totalCount: refunds.length,
    points,
    reasons: [...reasonMap.values()]
      .map((row) => ({ ...row, amount: round2(row.amount) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
  };
};
