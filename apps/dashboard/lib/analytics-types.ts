export interface RangeMeta {
  start: string | null;
  end: string | null;
  days: number;
  isAllTime: boolean;
}

export interface AnalyticsMetric {
  value: number;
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
}

export interface AnalyticsTopCustomers {
  range: RangeMeta;
  customers: TopCustomer[];
}

export interface SalesOriginRow {
  origin: string;
  orders: number;
  revenue: number;
}

export interface SalesPaymentMethodRow {
  method: string;
  orders: number;
  revenue: number;
}

export interface SalesDiscountSummary {
  orders: number;
  ordersWithDiscount: number;
  discountTotal: number;
  revenueFromDiscounted: number;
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
  byOrigin: SalesOriginRow[];
  paymentMethods: SalesPaymentMethodRow[];
  discounts: SalesDiscountSummary;
}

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
