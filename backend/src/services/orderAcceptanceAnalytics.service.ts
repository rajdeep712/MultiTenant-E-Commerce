import prisma from "../db/prisma.js";
import { resolveAnalyticsRange } from "./dashboard.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export type OrderOutcomeKey =
  | "ACCEPTED"
  | "ACCEPTED_THEN_BUYER_CANCELLED"
  | "AUTO_CANCELLED"
  | "SELLER_CANCELLED"
  | "BUYER_CANCELLED"
  | "AWAITING_ACCEPTANCE"
  | "OTHER";

export type OrderRetentionStatus =
  | "RECOVERED"
  | "RETURNED_NOT_RETAINED"
  | "NEVER_RETURNED";

export type OrderRetentionStatusFilter = "ALL" | OrderRetentionStatus;
export type OrderRetentionSort =
  | "recent"
  | "value"
  | "cancellations"
  | "name";

export interface OrderAcceptanceRangeMeta {
  start: string;
  end: string;
  days: number;
  isAllTime: boolean;
}

export interface OrderAcceptanceMetrics {
  totalOrders: number;
  acceptedOrders: number;
  sellerCancelledOrders: number;
  buyerCancelledOrders: number;
  autoCancelledOrders: number;
  awaitingAcceptanceOrders: number;
  acceptedThenBuyerCancelledOrders: number;
  acceptanceRate: number;
  sellerCancellationRate: number;
  buyerCancellationRate: number;
  autoCancellationRate: number;
  sellerCancelledValue: number;
  autoCancelledValue: number;
  averageAcceptanceHours: number | null;
  averageSellerCancelHours: number | null;
}

export interface OrderOutcomeRow {
  key: OrderOutcomeKey;
  label: string;
  count: number;
  value: number;
}

export interface OrderTrendPoint {
  date: string;
  label: string;
  totalOrders: number;
  acceptedOrders: number;
  sellerCancelledOrders: number;
  buyerCancelledOrders: number;
  autoCancelledOrders: number;
}

export interface CancellationReasonRow {
  reason: string;
  orders: number;
  value: number;
}

export interface RetentionSummary {
  affectedCustomers: number;
  returnedCustomers: number;
  recoveredCustomers: number;
  returnedNotRetainedCustomers: number;
  neverReturnedCustomers: number;
  returnedRate: number;
  recoveryRate: number;
  notRecoveredRate: number;
  sellerCancelledOrders: number;
  sellerCancelledValue: number;
  recoveredOrders: number;
  recoveredRevenue: number;
}

export interface OrderRetentionCustomerRow {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  joinedAt: string;
  sellerCancelledOrders: number;
  sellerCancelledValue: number;
  firstCancelledAt: string;
  lastCancelledAt: string;
  lastReason: string;
  returnedAfterFirstCancel: boolean;
  recovered: boolean;
  status: OrderRetentionStatus;
  ordersAfterLastCancel: number;
  validOrdersAfterLastCancel: number;
  revenueAfterLastCancel: number;
  nextOrderAt: string | null;
  lastOrderAt: string | null;
}

export interface OrderAcceptanceSummary {
  range: OrderAcceptanceRangeMeta;
  metrics: OrderAcceptanceMetrics;
  outcomes: OrderOutcomeRow[];
  trend: {
    granularity: "day" | "week" | "month";
    points: OrderTrendPoint[];
  };
  cancellationReasons: CancellationReasonRow[];
  retention: RetentionSummary;
}

export interface OrderAcceptanceCustomersResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  customers: OrderRetentionCustomerRow[];
}

const OUTCOME_DEFS: Array<{ key: OrderOutcomeKey; label: string }> = [
  { key: "ACCEPTED", label: "Accepted" },
  {
    key: "ACCEPTED_THEN_BUYER_CANCELLED",
    label: "Accepted, then buyer cancelled",
  },
  { key: "AUTO_CANCELLED", label: "Auto-cancelled (not accepted in 48h)" },
  { key: "SELLER_CANCELLED", label: "Cancelled by seller" },
  { key: "BUYER_CANCELLED", label: "Cancelled by buyer" },
  { key: "AWAITING_ACCEPTANCE", label: "Awaiting acceptance" },
  { key: "OTHER", label: "Other" },
];

interface OrderRow {
  id: string;
  orderNumber: string;
  buyerId: string;
  status: string;
  paymentStatus: string;
  totalAmount: unknown;
  createdAt: Date;
  updatedAt: Date;
  confirmedAt: Date | null;
  confirmedOnceAt: Date | null;
  cancelledAt: Date | null;
  cancelledBy: string | null;
  cancellationSource: string | null;
  cancellationReason: string | null;
  buyer: {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
    createdAt: Date;
  };
}
type BuyerRow = OrderRow["buyer"];

interface RetentionGroup {
  buyer: BuyerRow;
  orders: OrderRow[];
}

interface RetentionBuild {
  summary: RetentionSummary;
  customers: OrderRetentionCustomerRow[];
}

interface TrendBucket {
  start: Date;
  endExclusive: Date;
  label: string;
  date: string;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;
const pad = (value: number): string => String(value).padStart(2, "0");

const toIstWallClock = (date: Date): Date =>
  new Date(date.getTime() + IST_OFFSET_MS);

const fromIstWallClock = (date: Date): Date =>
  new Date(date.getTime() - IST_OFFSET_MS);

const istDateKey = (wall: Date): string =>
  `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(
    wall.getUTCDate(),
  )}`;

const formatDayLabel = (date: Date): string =>
  `${date.getUTCDate()} ${MONTHS_SHORT[date.getUTCMonth()]}`;

const formatMonthLabel = (date: Date): string =>
  `${MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCFullYear()}`;

const chooseGranularity = (days: number): "day" | "week" | "month" =>
  days <= 31 ? "day" : days <= 120 ? "week" : "month";

const buildTrendBuckets = (
  start: Date,
  endExclusive: Date,
  granularity: "day" | "week" | "month",
): TrendBucket[] => {
  const buckets: TrendBucket[] = [];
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
        start: fromIstWallClock(
          cursor < wallStart ? wallStart : cursor,
        ),
        endExclusive: fromIstWallClock(next > wallEnd ? wallEnd : next),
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

const findBucketIndex = (buckets: TrendBucket[], date: Date): number => {
  const time = date.getTime();
  for (let index = 0; index < buckets.length; index += 1) {
    if (
      time >= buckets[index].start.getTime() &&
      time < buckets[index].endExclusive.getTime()
    ) {
      return index;
    }
  }
  return -1;
};

const isAutoCancelled = (order: OrderRow): boolean =>
  order.status === "CANCELLED" &&
  order.cancellationSource === "AUTO_ACCEPTANCE_SLA";

const isSellerCancelled = (order: OrderRow): boolean =>
  order.status === "CANCELLED" &&
  order.cancelledBy === "SELLER" &&
  !isAutoCancelled(order);

const isBuyerCancelled = (order: OrderRow): boolean =>
  order.status === "CANCELLED" && order.cancelledBy === "BUYER";

const wasAccepted = (order: OrderRow): boolean =>
  Boolean(
    order.confirmedOnceAt ||
      order.confirmedAt ||
      order.status === "PROCESSING" ||
      order.status === "SHIPPED" ||
      order.status === "DELIVERED" ||
      order.status === "RETURNED",
  );

const classifyOutcome = (order: OrderRow): OrderOutcomeKey => {
  if (isAutoCancelled(order)) return "AUTO_CANCELLED";
  if (isSellerCancelled(order)) return "SELLER_CANCELLED";
  if (isBuyerCancelled(order)) {
    return wasAccepted(order)
      ? "ACCEPTED_THEN_BUYER_CANCELLED"
      : "BUYER_CANCELLED";
  }
  if (order.status === "CANCELLED") return "OTHER";
  if (wasAccepted(order)) return "ACCEPTED";
  if (order.status === "PENDING") return "AWAITING_ACCEPTANCE";
  return "OTHER";
};

const cancelTimeOf = (order: OrderRow): Date =>
  order.cancelledAt ?? order.updatedAt;

const hoursBetween = (later: Date, earlier: Date): number =>
  Math.max(0, later.getTime() - earlier.getTime()) / (60 * 60 * 1000);

const serializeRange = (range: {
  start: Date;
  endExclusive: Date;
  days: number;
  isAllTime: boolean;
}): OrderAcceptanceRangeMeta => ({
  start: range.start.toISOString(),
  end: new Date(range.endExclusive.getTime() - DAY_MS).toISOString(),
  days: range.days,
  isAllTime: range.isAllTime,
});

const emptyRetentionSummary = (): RetentionSummary => ({
  affectedCustomers: 0,
  returnedCustomers: 0,
  recoveredCustomers: 0,
  returnedNotRetainedCustomers: 0,
  neverReturnedCustomers: 0,
  returnedRate: 0,
  recoveryRate: 0,
  notRecoveredRate: 0,
  sellerCancelledOrders: 0,
  sellerCancelledValue: 0,
  recoveredOrders: 0,
  recoveredRevenue: 0,
});

const buildRetention = async (
  storeId: string,
  orders: OrderRow[],
): Promise<RetentionBuild> => {
  const groups = new Map<string, RetentionGroup>();

  for (const order of orders) {
    if (!isSellerCancelled(order)) continue;
    const existing = groups.get(order.buyerId);
    if (existing) {
      existing.orders.push(order);
    } else {
      groups.set(order.buyerId, {
        buyer: order.buyer,
        orders: [order],
      });
    }
  }

  if (groups.size === 0) {
    return { summary: emptyRetentionSummary(), customers: [] };
  }

  let earliestCancelTime = Number.POSITIVE_INFINITY;
  for (const group of groups.values()) {
    group.orders.sort(
      (a, b) =>
        cancelTimeOf(a).getTime() - cancelTimeOf(b).getTime() ||
        a.createdAt.getTime() - b.createdAt.getTime() ||
        a.id.localeCompare(b.id),
    );
    earliestCancelTime = Math.min(
      earliestCancelTime,
      cancelTimeOf(group.orders[0]).getTime(),
    );
  }

  const buyerIds = [...groups.keys()];
  const followUps = await prisma.order.findMany({
    where: {
      storeId,
      buyerId: { in: buyerIds },
      createdAt: { gt: new Date(earliestCancelTime) },
    },
    select: {
      buyerId: true,
      status: true,
      totalAmount: true,
      createdAt: true,
    },
    orderBy: [{ createdAt: "asc" }],
  });

  const followUpsByBuyer = new Map<
    string,
    Array<{
      status: string;
      totalAmount: unknown;
      createdAt: Date;
    }>
  >();
  for (const followUp of followUps) {
    const list = followUpsByBuyer.get(followUp.buyerId) ?? [];
    list.push(followUp);
    followUpsByBuyer.set(followUp.buyerId, list);
  }

  const customers: OrderRetentionCustomerRow[] = [];
  let sellerCancelledOrders = 0;
  let sellerCancelledValue = 0;
  let recoveredOrders = 0;
  let recoveredRevenue = 0;

  for (const [buyerId, group] of groups) {
    const firstCancel = cancelTimeOf(group.orders[0]);
    const lastOrder = group.orders.at(-1)!;
    const lastCancel = cancelTimeOf(lastOrder);
    const buyerFollowUps = followUpsByBuyer.get(buyerId) ?? [];
    const ordersAfterFirst = buyerFollowUps.filter(
      (order) => order.createdAt.getTime() > firstCancel.getTime(),
    );
    const ordersAfterLast = buyerFollowUps.filter(
      (order) => order.createdAt.getTime() > lastCancel.getTime(),
    );
    const validOrdersAfterLast = ordersAfterLast.filter(
      (order) => order.status !== "CANCELLED",
    );
    const returnedAfterFirstCancel = ordersAfterFirst.length > 0;
    const recovered = validOrdersAfterLast.length > 0;
    const status: OrderRetentionStatus = recovered
      ? "RECOVERED"
      : returnedAfterFirstCancel
        ? "RETURNED_NOT_RETAINED"
        : "NEVER_RETURNED";
    const cancelledValue = round2(
      group.orders.reduce(
        (sum, order) => sum + Number(order.totalAmount),
        0,
      ),
    );
    const revenueAfterLastCancel = round2(
      validOrdersAfterLast.reduce(
        (sum, order) => sum + Number(order.totalAmount),
        0,
      ),
    );

    sellerCancelledOrders += group.orders.length;
    sellerCancelledValue += cancelledValue;
    recoveredOrders += validOrdersAfterLast.length;
    recoveredRevenue += revenueAfterLastCancel;

    customers.push({
      id: group.buyer.id,
      name: group.buyer.name || "Customer",
      email: group.buyer.email,
      avatar: group.buyer.avatar ?? null,
      joinedAt: group.buyer.createdAt.toISOString(),
      sellerCancelledOrders: group.orders.length,
      sellerCancelledValue: cancelledValue,
      firstCancelledAt: firstCancel.toISOString(),
      lastCancelledAt: lastCancel.toISOString(),
      lastReason:
        lastOrder.cancellationReason?.trim() || "No reason provided",
      returnedAfterFirstCancel,
      recovered,
      status,
      ordersAfterLastCancel: ordersAfterLast.length,
      validOrdersAfterLastCancel: validOrdersAfterLast.length,
      revenueAfterLastCancel,
      nextOrderAt: ordersAfterLast[0]?.createdAt.toISOString() ?? null,
      lastOrderAt: ordersAfterLast.at(-1)?.createdAt.toISOString() ?? null,
    });
  }

  const affectedCustomers = customers.length;
  const returnedCustomers = customers.filter(
    (customer) => customer.returnedAfterFirstCancel,
  ).length;
  const recoveredCustomers = customers.filter(
    (customer) => customer.recovered,
  ).length;
  const returnedNotRetainedCustomers =
    returnedCustomers - recoveredCustomers;
  const neverReturnedCustomers = affectedCustomers - returnedCustomers;

  return {
    summary: {
      affectedCustomers,
      returnedCustomers,
      recoveredCustomers,
      returnedNotRetainedCustomers,
      neverReturnedCustomers,
      returnedRate:
        affectedCustomers > 0
          ? round2((returnedCustomers / affectedCustomers) * 100)
          : 0,
      recoveryRate:
        affectedCustomers > 0
          ? round2((recoveredCustomers / affectedCustomers) * 100)
          : 0,
      notRecoveredRate:
        affectedCustomers > 0
          ? round2(
              ((affectedCustomers - recoveredCustomers) / affectedCustomers) *
                100,
            )
          : 0,
      sellerCancelledOrders,
      sellerCancelledValue: round2(sellerCancelledValue),
      recoveredOrders,
      recoveredRevenue: round2(recoveredRevenue),
    },
    customers,
  };
};

const buildCancellationReasons = (
  orders: OrderRow[],
): CancellationReasonRow[] => {
  const grouped = new Map<string, { orders: number; value: number }>();
  for (const order of orders) {
    if (!isSellerCancelled(order)) continue;
    const reason =
      order.cancellationReason?.trim().slice(0, 160) ||
      "No reason provided";
    const entry = grouped.get(reason) ?? { orders: 0, value: 0 };
    entry.orders += 1;
    entry.value += Number(order.totalAmount);
    grouped.set(reason, entry);
  }

  const rows = [...grouped.entries()]
    .map(([reason, entry]) => ({
      reason,
      orders: entry.orders,
      value: round2(entry.value),
    }))
    .sort(
      (a, b) =>
        b.orders - a.orders ||
        b.value - a.value ||
        a.reason.localeCompare(b.reason),
    );

  if (rows.length <= 6) return rows;
  const top = rows.slice(0, 5);
  const rest = rows.slice(5);
  return [
    ...top,
    {
      reason: `Other reasons (${rest.length})`,
      orders: rest.reduce((sum, row) => sum + row.orders, 0),
      value: round2(rest.reduce((sum, row) => sum + row.value, 0)),
    },
  ];
};

const buildSummary = async (
  storeId: string,
  range: {
    start: Date;
    endExclusive: Date;
    days: number;
    isAllTime: boolean;
  },
  orders: OrderRow[],
): Promise<OrderAcceptanceSummary> => {
  const outcomeMap = new Map<OrderOutcomeKey, { count: number; value: number }>();
  for (const outcome of OUTCOME_DEFS) {
    outcomeMap.set(outcome.key, { count: 0, value: 0 });
  }

  const granularity = chooseGranularity(range.days);
  const buckets = buildTrendBuckets(
    range.start,
    range.endExclusive,
    granularity,
  );
  const trendPoints: OrderTrendPoint[] = buckets.map((bucket) => ({
    date: bucket.date,
    label: bucket.label,
    totalOrders: 0,
    acceptedOrders: 0,
    sellerCancelledOrders: 0,
    buyerCancelledOrders: 0,
    autoCancelledOrders: 0,
  }));

  let acceptedOrders = 0;
  let sellerCancelledOrders = 0;
  let buyerCancelledOrders = 0;
  let autoCancelledOrders = 0;
  let awaitingAcceptanceOrders = 0;
  let acceptedThenBuyerCancelledOrders = 0;
  let sellerCancelledValue = 0;
  let autoCancelledValue = 0;
  let acceptanceHoursSum = 0;
  let acceptanceTimedOrders = 0;
  let sellerCancelHoursSum = 0;

  for (const order of orders) {
    const orderValue = Number(order.totalAmount);
    const outcomeKey = classifyOutcome(order);
    const outcome = outcomeMap.get(outcomeKey)!;
    outcome.count += 1;
    outcome.value += orderValue;

    const autoCancelled = isAutoCancelled(order);
    const sellerCancelled = isSellerCancelled(order);
    const buyerCancelled = isBuyerCancelled(order);
    const accepted = wasAccepted(order);
    const acceptanceTime = order.confirmedOnceAt ?? order.confirmedAt;

    if (accepted) {
      acceptedOrders += 1;
      if (acceptanceTime) {
        acceptanceHoursSum += hoursBetween(acceptanceTime, order.createdAt);
        acceptanceTimedOrders += 1;
      }
    }
    if (sellerCancelled) {
      sellerCancelledOrders += 1;
      sellerCancelledValue += orderValue;
      sellerCancelHoursSum += hoursBetween(
        cancelTimeOf(order),
        order.createdAt,
      );
    }
    if (buyerCancelled) {
      buyerCancelledOrders += 1;
      if (accepted) acceptedThenBuyerCancelledOrders += 1;
    }
    if (autoCancelled) {
      autoCancelledOrders += 1;
      autoCancelledValue += orderValue;
    }
    if (order.status === "PENDING" && !accepted) {
      awaitingAcceptanceOrders += 1;
    }

    const bucketIndex = findBucketIndex(buckets, order.createdAt);
    if (bucketIndex >= 0) {
      const point = trendPoints[bucketIndex];
      point.totalOrders += 1;
      if (outcomeKey === "ACCEPTED") point.acceptedOrders += 1;
      if (sellerCancelled) point.sellerCancelledOrders += 1;
      if (buyerCancelled) point.buyerCancelledOrders += 1;
      if (autoCancelled) point.autoCancelledOrders += 1;
    }
  }

  const totalOrders = orders.length;
  const retention = await buildRetention(storeId, orders);

  return {
    range: serializeRange(range),
    metrics: {
      totalOrders,
      acceptedOrders,
      sellerCancelledOrders,
      buyerCancelledOrders,
      autoCancelledOrders,
      awaitingAcceptanceOrders,
      acceptedThenBuyerCancelledOrders,
      acceptanceRate:
        totalOrders > 0
          ? round2((acceptedOrders / totalOrders) * 100)
          : 0,
      sellerCancellationRate:
        totalOrders > 0
          ? round2((sellerCancelledOrders / totalOrders) * 100)
          : 0,
      buyerCancellationRate:
        totalOrders > 0
          ? round2((buyerCancelledOrders / totalOrders) * 100)
          : 0,
      autoCancellationRate:
        totalOrders > 0
          ? round2((autoCancelledOrders / totalOrders) * 100)
          : 0,
      sellerCancelledValue: round2(sellerCancelledValue),
      autoCancelledValue: round2(autoCancelledValue),
      averageAcceptanceHours:
        acceptanceTimedOrders > 0
          ? round2(acceptanceHoursSum / acceptanceTimedOrders)
          : null,
      averageSellerCancelHours:
        sellerCancelledOrders > 0
          ? round2(sellerCancelHoursSum / sellerCancelledOrders)
          : null,
    },
    outcomes: OUTCOME_DEFS.map((outcome) => {
      const entry = outcomeMap.get(outcome.key)!;
      return {
        key: outcome.key,
        label: outcome.label,
        count: entry.count,
        value: round2(entry.value),
      };
    }),
    trend: {
      granularity,
      points: trendPoints,
    },
    cancellationReasons: buildCancellationReasons(orders),
    retention: retention.summary,
  };
};

const loadOrders = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
) => {
  const range = await resolveAnalyticsRange(storeId, start, endExclusive);
  const rows = await prisma.$queryRaw<
    Array<{
      id: string;
      order_number: string;
      buyer_id: string;
      status: string;
      payment_status: string;
      total_amount: unknown;
      created_at: Date;
      updated_at: Date;
      confirmed_at: Date | null;
      confirmed_once_at: Date | null;
      cancelled_at: Date | null;
      cancelled_by: string | null;
      cancellation_source: string | null;
      cancellation_reason: string | null;
      buyer_user_id: string;
      buyer_name: string;
      buyer_email: string;
      buyer_avatar: string | null;
      buyer_created_at: Date;
    }>
  >`
    SELECT
      o.id,
      o."orderNumber" AS order_number,
      o."buyerId" AS buyer_id,
      o.status::text AS status,
      o."paymentStatus"::text AS payment_status,
      o."totalAmount" AS total_amount,
      o."createdAt" AS created_at,
      o."updatedAt" AS updated_at,
      o."confirmedAt" AS confirmed_at,
      o."confirmedOnceAt" AS confirmed_once_at,
      o."cancelledAt" AS cancelled_at,
      o."cancelledBy"::text AS cancelled_by,
      o."cancellationSource"::text AS cancellation_source,
      o."cancellationReason" AS cancellation_reason,
      u.id AS buyer_user_id,
      u.name AS buyer_name,
      u.email AS buyer_email,
      u.avatar AS buyer_avatar,
      u."createdAt" AS buyer_created_at
    FROM "Order" o
    JOIN "User" u ON u.id = o."buyerId"
    WHERE o."storeId" = ${storeId}
      AND o."createdAt" >= ${range.start}
      AND o."createdAt" < ${range.endExclusive}
    ORDER BY o."createdAt" ASC, o.id ASC
  `;
  const orders: OrderRow[] = rows.map((row) => ({
    id: row.id,
    orderNumber: row.order_number,
    buyerId: row.buyer_id,
    status: row.status,
    paymentStatus: row.payment_status,
    totalAmount: row.total_amount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    confirmedAt: row.confirmed_at,
    confirmedOnceAt: row.confirmed_once_at,
    cancelledAt: row.cancelled_at,
    cancelledBy: row.cancelled_by,
    cancellationSource: row.cancellation_source,
    cancellationReason: row.cancellation_reason,
    buyer: {
      id: row.buyer_user_id,
      name: row.buyer_name,
      email: row.buyer_email,
      avatar: row.buyer_avatar,
      createdAt: row.buyer_created_at,
    },
  }));
  return { range, orders };
};

export const getOrderAcceptanceSummary = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<OrderAcceptanceSummary> => {
  const { range, orders } = await loadOrders(storeId, start, endExclusive);
  return buildSummary(storeId, range, orders);
};

export const getOrderAcceptanceCustomers = async (
  storeId: string,
  options: {
    start?: Date | null;
    endExclusive?: Date | null;
    page: number;
    limit: number;
    search?: string;
    status?: OrderRetentionStatusFilter;
    sort?: OrderRetentionSort;
  },
): Promise<OrderAcceptanceCustomersResponse> => {
  const { orders } = await loadOrders(
    storeId,
    options.start,
    options.endExclusive,
  );
  const retention = await buildRetention(storeId, orders);
  const normalizedSearch = options.search?.trim().toLowerCase() ?? "";
  const statusFilter = options.status ?? "ALL";
  const sort = options.sort ?? "recent";

  let customers = retention.customers;
  if (normalizedSearch) {
    customers = customers.filter((customer) =>
      `${customer.name} ${customer.email}`
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }
  if (statusFilter !== "ALL") {
    customers = customers.filter(
      (customer) => customer.status === statusFilter,
    );
  }

  customers = [...customers].sort((a, b) => {
    if (sort === "value") {
      return (
        b.sellerCancelledValue - a.sellerCancelledValue ||
        b.sellerCancelledOrders - a.sellerCancelledOrders ||
        a.name.localeCompare(b.name)
      );
    }
    if (sort === "cancellations") {
      return (
        b.sellerCancelledOrders - a.sellerCancelledOrders ||
        b.sellerCancelledValue - a.sellerCancelledValue ||
        a.name.localeCompare(b.name)
      );
    }
    if (sort === "name") {
      return a.name.localeCompare(b.name);
    }
    return (
      b.lastCancelledAt.localeCompare(a.lastCancelledAt) ||
      b.sellerCancelledValue - a.sellerCancelledValue ||
      a.name.localeCompare(b.name)
    );
  });

  const total = customers.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / options.limit);
  const page = Math.max(1, Math.floor(options.page));
  const start = (page - 1) * options.limit;
  const paged = customers.slice(start, start + options.limit);

  return {
    page,
    limit: options.limit,
    total,
    totalPages,
    customers: paged,
  };
};
