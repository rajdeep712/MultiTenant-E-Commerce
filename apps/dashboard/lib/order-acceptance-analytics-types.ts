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
