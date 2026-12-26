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

export interface SalesOriginRow {
  origin: string;
  orders: number;
  revenue: number;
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

export interface DailyTrafficPoint {
  date: string;
  label: string;
  visitors: number;
  pageViews: number;
  storefrontVisitors: number;
  storefrontPageViews: number;
  orders: number;
  revenue: number;
}

export interface AnalyticsDailyStats {
  range: RangeMeta;
  granularity: AnalyticsGranularity;
  points: DailyTrafficPoint[];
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
