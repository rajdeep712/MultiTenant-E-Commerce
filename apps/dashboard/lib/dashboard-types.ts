export interface StoreSummary {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string;
}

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
  paymentStatus: string;
  createdAt: string;
  actions: OrderActions;
  itemRefundState: ItemRefundState | null;
  refundedItemCount: number;
  pendingRefundCount: number;
}

export interface OrdersPage {
  orders: OrderListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface OrderDetailItem {
  id: string;
  name: string;
  sku: string | null;
  productTitle: string | null;
  brand: string | null;
  image: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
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
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  subtotal: number;
  taxAmount: number;
  shippingAmount: number;
  discountAmount: number;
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
  shippingAddress: Record<string, string> | null;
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
  newOrders: number;
}

export interface OrderCounts {
  newOrders: number;
}

export interface CustomerListItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  joinedAt: string;
  orders: number;
  returns: number;
  grossSpent: number;
  netSpent: number;
  lastOrderAt: string;
}

export interface CustomersPage {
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
  shippingAddress: Record<string, string> | null;
}

export interface CustomerMetrics {
  total: number;
  newThisMonth: number;
  repeat: number;
  grossRevenue: number;
}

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

export interface RevenuePoint {
  month: string;
  revenue: number;
}

export interface OrdersDay {
  day: string;
  orders: number;
}

export interface RecentOrder {
  id: string;
  customer: string;
  amount: number;
  status: string;
  createdAt: string;
}

export interface StoreHealthItem {
  label: string;
  done: boolean;
}

export interface StoreHealth {
  score: number;
  label: string;
  items: StoreHealthItem[];
}

export interface SettlementListItem {
  id: string;
  orderNumber: string;
  amount: number;
  refundedAmount: number;
  currency: string;
  status: string;
  eligibleAt: string;
  deliveredAt: string | null;
  settledAt: string | null;
  reference: string | null;
  bankLast4: string | null;
  createdAt: string;
  orderStatus: string;
  paymentStatus: string;
  buyerName: string;
}

export interface SettlementRefundLine {
  id: string;
  itemName: string | null;
  amount: number;
  currency: string;
  status: string;
  reason: string | null;
  reference: string | null;
  requestedAt: string | null;
  completedAt: string | null;
}

export interface SettlementDetail {
  id: string;
  orderNumber: string;
  amount: number;
  refundedAmount: number;
  grossAmount: number;
  currency: string;
  status: string;
  eligibleAt: string;
  deliveredAt: string | null;
  settledAt: string | null;
  reference: string | null;
  bankLast4: string | null;
  createdAt: string;
  orderStatus: string;
  paymentStatus: string;
  buyerName: string;
  breakdown: {
    subtotal: number;
    shippingAmount: number;
    taxAmount: number;
    discountAmount: number;
    orderTotal: number;
  };
  refunds: SettlementRefundLine[];
}

export interface SettlementPage {
  settlements: SettlementListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    pendingAmount: number;
    successAmount: number;
    cancelledAmount: number;
    pendingCount: number;
    successCount: number;
    cancelledCount: number;
  };
}

export interface ReturnListItem {
  id: string;
  orderNumber: string;
  orderStatus: string;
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

export interface DashboardNotification {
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
  notifications: DashboardNotification[];
  unreadCount: number;
}

export type ActivityType = "order" | "alert" | "payout" | "review";

export interface ActivityItem {
  text: string;
  time: string;
  type: ActivityType;
}

export type ProductListStatus =
  | "PUBLISHED"
  | "DRAFT"
  | "OUT_OF_STOCK"
  | "ARCHIVED";

export interface ProductStatusCounts {
  all: number;
  PUBLISHED: number;
  DRAFT: number;
  OUT_OF_STOCK: number;
  ARCHIVED: number;
}

export interface ProductVariantRow {
  id: string;
  groupId: string;
  title: string;
  name: string;
  variantValue: string | null;
  sku: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  categoryGroupName: string | null;
  price: number;
  compareAtPrice: number;
  stock: number;
  lowStockThreshold: number;
  sales: number;
  status: ProductListStatus;
  variantStatus: string;
  image: string | null;
  createdAt: string;
}

export interface ProductListPage {
  products: ProductVariantRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: ProductStatusCounts;
}

export interface ProductCategoryOption {
  id: string;
  name: string;
  type: "GROUP" | "LEAF";
  parentName: string | null;
}

export type BulkImportStatus =
  | "QUEUED"
  | "PROCESSING"
  | "COMPLETED"
  | "PARTIAL"
  | "FAILED";

export interface BulkImportIssue {
  handle: string;
  message: string;
}

export interface BulkImportJob {
  id: string;
  status: BulkImportStatus;
  fileName: string;
  totalRows: number;
  processedRows: number;
  createdCount: number;
  failedCount: number;
  imageCount: number;
  errors: BulkImportIssue[] | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface ProductOptions {
  categories: ProductCategoryOption[];
  brands: string[];
  store: {
    name: string;
    slug: string;
    logo: string | null;
  } | null;
}
