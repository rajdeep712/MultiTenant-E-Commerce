import {
  dashboardStoreKey,
  dashboardStorePathMatcher,
  type DashboardParams,
} from "@/lib/dashboard-cache";
import type { OptimisticPatch } from "@/lib/optimistic";
import type {
  OrderActions,
  OrderCounts,
  OrderDetail,
  OrderListItem,
  OrderMetrics,
  OrdersPage,
} from "@/lib/dashboard-types";

export type OrderActionKind =
  | "confirm"
  | "cancel"
  | "undo"
  | "ship"
  | "deliver";

export interface OrderListFilters {
  page: number;
  limit: number;
  status?: string;
  customerId?: string;
}

interface OrderTransition {
  from: string;
  to: string;
  newOrdersDelta: number;
  actions: OrderActions;
  paymentStatus?: string;
}

interface ParsedOrderQuery {
  page: number;
  limit: number;
  status: string | null;
  customerId: string | null;
}

type StatusMetricField =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

const DAY_MS = 24 * 60 * 60 * 1000;

const NO_ACTIONS: OrderActions = {
  canConfirm: false,
  canCancel: false,
  canUndo: false,
  canShip: false,
  canDeliver: false,
};

const ORDER_TRANSITIONS: Record<OrderActionKind, OrderTransition> = {
  confirm: {
    from: "PENDING",
    to: "PROCESSING",
    newOrdersDelta: -1,
    actions: {
      canConfirm: false,
      canCancel: false,
      canUndo: true,
      canShip: true,
      canDeliver: false,
    },
  },
  cancel: {
    from: "PENDING",
    to: "CANCELLED",
    newOrdersDelta: -1,
    paymentStatus: "REFUND_PENDING",
    actions: NO_ACTIONS,
  },
  undo: {
    from: "PROCESSING",
    to: "PENDING",
    newOrdersDelta: 1,
    actions: {
      canConfirm: true,
      canCancel: false,
      canUndo: false,
      canShip: false,
      canDeliver: false,
    },
  },
  ship: {
    from: "PROCESSING",
    to: "SHIPPED",
    newOrdersDelta: 0,
    actions: {
      canConfirm: false,
      canCancel: false,
      canUndo: false,
      canShip: false,
      canDeliver: true,
    },
  },
  deliver: {
    from: "SHIPPED",
    to: "DELIVERED",
    newOrdersDelta: 0,
    actions: NO_ACTIONS,
  },
};

const STATUS_METRIC_FIELDS: Record<string, StatusMetricField> = {
  PENDING: "pending",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  RETURNED: "returned",
};

export function orderListParams(filters: OrderListFilters): DashboardParams {
  const status = filters.status?.trim();
  const customerId = filters.customerId?.trim();
  return {
    page: filters.page,
    limit: filters.limit,
    ...(status && status.toLowerCase() !== "all"
      ? { status: status.toUpperCase() }
      : {}),
    ...(customerId ? { customerId } : {}),
  };
}

export function orderListMatcher(storeId: string) {
  return dashboardStorePathMatcher(storeId, "/dashboard/orders");
}

export function orderDetailMatcher(storeId: string, orderNumber: string) {
  return dashboardStorePathMatcher(storeId, `/dashboard/orders/${orderNumber}`);
}

export function orderMetricsMatcher(storeId: string) {
  const expected = dashboardStoreKey(storeId, "/dashboard/order-metrics");
  return (key: string) => key === expected;
}

export function orderCountsMatcher(storeId: string) {
  const expected = dashboardStoreKey(storeId, "/dashboard/order-counts");
  return (key: string) => key === expected;
}

export function customerDetailMatcher(storeId: string) {
  const prefix = `dashboard:store:${encodeURIComponent(storeId)}:/dashboard/customers/`;
  return (key: string) => key.startsWith(prefix);
}

function parseOrderListQuery(key: string): ParsedOrderQuery {
  const queryIndex = key.indexOf("?");
  const params = new URLSearchParams(
    queryIndex === -1 ? "" : key.slice(queryIndex + 1),
  );
  const rawPage = Number(params.get("page"));
  const rawLimit = Number(params.get("limit"));
  const status = params.get("status")?.trim().toUpperCase() ?? null;
  const customerId = params.get("customerId")?.trim() || null;

  return {
    page:
      Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
    limit:
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(50, Math.floor(rawLimit))
        : 10,
    status: status && status !== "ALL" ? status : null,
    customerId,
  };
}

function applyOrderListRowTransition(
  row: OrderListItem,
  action: OrderActionKind,
): OrderListItem {
  const transition = ORDER_TRANSITIONS[action];
  return {
    ...row,
    status: transition.to,
    actions: { ...transition.actions },
    ...(transition.paymentStatus
      ? { paymentStatus: transition.paymentStatus }
      : {}),
    ...(action === "cancel" ? { cancelledBy: "SELLER" as const } : {}),
  };
}

export function applyOrderListAction(
  key: string,
  current: OrdersPage | undefined,
  orderNumber: string,
  action: OrderActionKind,
): OrdersPage | undefined {
  if (!current) return current;

  const transition = ORDER_TRANSITIONS[action];
  const query = parseOrderListQuery(key);
  const existing = current.orders.find((row) => row.id === orderNumber);

  if (query.customerId && !existing) return current;

  const previousStatus = existing?.status ?? transition.from;
  const wasVisible = !query.status || previousStatus === query.status;
  const willBeVisible = !query.status || transition.to === query.status;

  let orders = current.orders;
  let total = current.total;

  if (existing) {
    orders = willBeVisible
      ? current.orders.map((row) =>
          row.id === orderNumber
            ? applyOrderListRowTransition(row, action)
            : row,
        )
      : current.orders.filter((row) => row.id !== orderNumber);
  }

  if (wasVisible !== willBeVisible) {
    total = Math.max(0, current.total + (willBeVisible ? 1 : -1));
  }

  return {
    ...current,
    orders,
    total,
    totalPages: Math.ceil(total / query.limit),
  };
}

export function buildOrderListItemFromDetail(
  detail: OrderDetail,
): OrderListItem {
  const pendingRefundCount = detail.items.filter(
    (item) =>
      item.refund?.status === "PENDING" ||
      item.refund?.status === "PROCESSING",
  ).length;
  const refundedItemCount = detail.items.filter(
    (item) => item.refund?.status === "SUCCESS",
  ).length;

  return {
    id: detail.orderNumber,
    customer: detail.buyer.name,
    email: detail.buyer.email,
    items: detail.items.length,
    amount: detail.totalAmount,
    status: detail.status,
    cancelledBy: detail.cancelledBy,
    paymentStatus: detail.paymentStatus,
    createdAt: detail.createdAt,
    actions: { ...detail.actions },
    itemRefundState:
      pendingRefundCount > 0
        ? "PENDING"
        : refundedItemCount > 0
          ? "REFUNDED"
          : null,
    refundedItemCount,
    pendingRefundCount,
  };
}

export function reconcileOrderList(
  key: string,
  current: OrdersPage | undefined,
  result: OrderDetail,
): OrdersPage | undefined {
  if (!current) return current;

  const existing = current.orders.find((row) => row.id === result.orderNumber);
  if (!existing) return current;

  const query = parseOrderListQuery(key);
  const matches =
    (!query.status || result.status === query.status) &&
    (!query.customerId || result.buyer.id === query.customerId);

  if (!matches) {
    return {
      ...current,
      orders: current.orders.filter(
        (row) => row.id !== result.orderNumber,
      ),
    };
  }

  const row = buildOrderListItemFromDetail(result);
  return {
    ...current,
    orders: current.orders.map((entry) =>
      entry.id === result.orderNumber ? row : entry,
    ),
  };
}

export function applyOrderActionToDetail(
  current: OrderDetail,
  action: OrderActionKind,
  reason?: string,
  now = new Date(),
): OrderDetail {
  const transition = ORDER_TRANSITIONS[action];
  const timestamp = now.toISOString();
  const base: OrderDetail = {
    ...current,
    status: transition.to,
    updatedAt: timestamp,
    actions: { ...transition.actions },
  };

  if (action === "confirm") {
    return {
      ...base,
      confirmedAt: timestamp,
      confirmedOnceAt: base.confirmedOnceAt ?? timestamp,
    };
  }

  if (action === "cancel") {
    const trimmedReason = reason?.trim() || null;
    return {
      ...base,
      cancelledBy: "SELLER",
      cancelledAt: timestamp,
      cancellationReason: trimmedReason,
      paymentStatus: transition.paymentStatus ?? base.paymentStatus,
      refund: base.refund ?? {
        status: "PROCESSING",
        amount: current.totalAmount,
        currency: current.currency,
        reference: null,
        reason: trimmedReason,
        requestedAt: timestamp,
        completedAt: null,
      },
    };
  }

  if (action === "undo") {
    return { ...base, confirmedAt: null, shippedAt: null };
  }

  if (action === "ship") {
    return { ...base, shippedAt: timestamp };
  }

  return {
    ...base,
    deliveredAt: timestamp,
    returnDeadline: new Date(
      now.getTime() + current.returnPeriodDays * DAY_MS,
    ).toISOString(),
    returnWindowExpired: false,
  };
}

export function applyOrderMetricsAction(
  current: OrderMetrics,
  action: OrderActionKind,
): OrderMetrics {
  const transition = ORDER_TRANSITIONS[action];
  const fromField = STATUS_METRIC_FIELDS[transition.from];
  const toField = STATUS_METRIC_FIELDS[transition.to];
  const next = { ...current };

  if (fromField) next[fromField] = Math.max(0, next[fromField] - 1);
  if (toField) next[toField] = next[toField] + 1;
  next.newOrders = Math.max(0, next.newOrders + transition.newOrdersDelta);
  return next;
}

export function applyOrderCountsAction(
  current: OrderCounts,
  action: OrderActionKind,
): OrderCounts {
  const transition = ORDER_TRANSITIONS[action];
  return {
    ...current,
    newOrders: Math.max(0, current.newOrders + transition.newOrdersDelta),
  };
}

export function orderActionPatches(
  storeId: string,
  orderNumber: string,
  action: OrderActionKind,
  reason?: string,
): OptimisticPatch<any, OrderDetail>[] {
  const now = new Date();
  return [
    {
      match: orderListMatcher(storeId),
      optimisticData: (current: OrdersPage | undefined, key: string) =>
        applyOrderListAction(key, current, orderNumber, action),
      reconcile: (
        current: OrdersPage | undefined,
        result: OrderDetail,
        key: string,
      ) => reconcileOrderList(key, current, result),
    },
    {
      match: orderDetailMatcher(storeId, orderNumber),
      optimisticData: (current: OrderDetail | undefined) =>
        current
          ? applyOrderActionToDetail(current, action, reason, now)
          : current,
      reconcile: (_current: OrderDetail | undefined, result: OrderDetail) =>
        result,
    },
    {
      match: orderMetricsMatcher(storeId),
      optimisticData: (current: OrderMetrics | undefined) =>
        current ? applyOrderMetricsAction(current, action) : current,
    },
    {
      match: orderCountsMatcher(storeId),
      optimisticData: (current: OrderCounts | undefined) =>
        current ? applyOrderCountsAction(current, action) : current,
    },
    {
      match: customerDetailMatcher(storeId),
      optimisticData: (current: unknown) => current,
    },
  ];
}
