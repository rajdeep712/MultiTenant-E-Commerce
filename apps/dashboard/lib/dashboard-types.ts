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
  cancelledBy: "SELLER" | "BUYER" | null;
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
  sizeLabel: string | null;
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
  shippingQuote?: {
    service: "standard" | "express";
    originPin: string;
    destinationPin: string;
    weightGrams: number;
    chargeableGrams: number;
    distanceKm: number;
    amountPaise: number;
    deliveryEstimate: { earliestAt: string; latestAt: string };
    priceBreakdown: {
      basePaise: number;
      distanceSurchargePaise: number;
      weightSurchargePaise: number;
    };
  } | null;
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

export interface DashboardNotification {
  id: string;
  type:
    | "ORDER"
    | "REFUND"
    | "ORDER_ACCEPTANCE_REMINDER"
    | "ORDER_AUTO_CANCELLED";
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
  sizes: VariantSizeStock[];
}

export interface ProductListPage {
  products: ProductVariantRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: ProductStatusCounts;
}

export interface ProductVariantImage {
  id: string;
  publicId: string;
  url: string;
  isCover: boolean;
}

export interface VariantSizeStock {
  sku: string;
  label: string;
  quantity: number;
  lowStockThreshold: number;
  variantStatus: string;
  sortOrder?: number;
  sellingPrice?: number;
  actualPrice?: number;
}

export interface SizeChartField {
  id?: string;
  key: string;
  label: string;
  unit: string | null;
  basis: string;
  fieldType: "NUMBER" | "TEXT";
  required: boolean;
  helpText: string | null;
  sortOrder: number;
  base?: number;
  step?: number;
  defaultText?: string;
}

export interface SizeChartRow {
  id?: string;
  label: string;
  values: Record<string, string>;
  isFreeSize: boolean;
  sortOrder: number;
}

export interface SizeChart {
  id: string;
  storeId: string | null;
  isPlatform: boolean;
  isOwned: boolean;
  canManage: boolean;
  seedKey: string | null;
  name: string;
  description: string | null;
  categorySlug: string | null;
  templateKey: string;
  sizeSystem: string;
  subtype: string | null;
  brand: string | null;
  fit: string | null;
  market: string;
  sourceType: string;
  sourceUrl: string | null;
  sourceLabel: string | null;
  verification: string;
  verificationNotes: string | null;
  verifiedAt: string | null;
  basis: string;
  unit: string;
  version: number;
  status: "ACTIVE" | "ARCHIVED";
  notes: string | null;
  usedByProducts: number;
  rowsTotal?: number;
  createdAt: string;
  updatedAt: string;
  fields: SizeChartField[];
  rows: SizeChartRow[];
  matchScore?: number;
  recommendationReasons?: string[];
}

export interface ProductSizeConfigChart {
  chartId: string;
  name: string;
  description: string | null;
  categorySlug: string | null;
  templateKey: string;
  sizeSystem: string;
  subtype: string | null;
  brand: string | null;
  fit: string | null;
  market: string;
  sourceType: string;
  sourceLabel: string | null;
  sourceUrl: string | null;
  verification: string;
  verificationNotes: string | null;
  basis: string;
  unit: string;
  version: number;
  notes: string | null;
  fields: Array<{
    key: string;
    label: string;
    unit: string | null;
    basis: string;
    fieldType: string;
    required: boolean;
    helpText: string | null;
    sortOrder: number;
  }>;
  rows: Array<{
    label: string;
    values: Record<string, string>;
    isFreeSize: boolean;
    sortOrder: number;
  }>;
}

export interface ProductSizeConfig {
  useSizeChart: boolean;
  chartId: string | null;
  chartVersion: number | null;
  templateKey: string | null;
  sizeSystem: string | null;
  subtype: string | null;
  selectedSizes: string[];
  nestedSizeEnabled: boolean;
  chart: ProductSizeConfigChart | null;
}

export interface SizeSystemDefinition {
  key: string;
  label: string;
  description: string;
  exampleSizes: string[];
}

export interface SizeSubtypeOption {
  value: string;
  label: string;
  templateKey: string;
}

export interface SizeChartTemplate {
  key: string;
  label: string;
  description: string;
  basis: string;
  defaultUnit: string;
  fields: SizeChartField[];
  exampleRows?: Array<{
    label: string;
    values: Record<string, string>;
    isFreeSize: boolean;
  }>;
}

export interface SizeChartCatalogMetadata {
  sizeSystems: SizeSystemDefinition[];
  popularBrands: string[];
  categories: Array<{
    categorySlug: string;
    displayName: string;
    templateKey: string;
    sizeSystems: string[];
    defaultSizeSystem: string;
    subtypeOptions: SizeSubtypeOption[];
    supportsNestedSizes: boolean;
    notes: string;
  }>;
  templates: SizeChartTemplate[];
}

export interface SizeChartContext {
  supported: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
    parentName: string | null;
  };
  config: {
    categorySlug: string;
    displayName: string;
    templateKey: string;
    defaultSizeSystem: string;
    sizeSystems: string[];
    supportsNestedSizes: boolean;
    notes: string;
  } | null;
  requiresSubtype: boolean;
  subtypes: SizeSubtypeOption[];
  selectedSubtype: string | null;
  template: SizeChartTemplate | null;
  sizeSystems: SizeSystemDefinition[];
  supportsNestedSizes: boolean;
  charts: SizeChart[];
  brandCharts: SizeChart[];
  platformDefaultCharts: SizeChart[];
  savedCharts: SizeChart[];
  brandChartAvailable: boolean;
  showingGeneralBaseline: boolean;
  recommendationNotice: string | null;
}

export interface ProductVariantSibling {
  id: string;
  variantValue: string;
  actualPrice: number;
  sellingPrice: number;
  nestedSizeEnabled?: boolean;
  variantStatus: string;
  specifications: Record<string, Record<string, string>>;
  quantity: number;
  lowStockThreshold?: number;
  sizes?: VariantSizeStock[];
  images: ProductVariantImage[];
}

export interface ProductVariantDetail {
  id: string;
  groupId: string;
  storeName?: string;
  title: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  categoryGroupName: string | null;
  description: string;
  shippingWeight: number;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  manufacturer: Record<string, Record<string, string>>;
  warranty: Record<string, string>;
  status: string;
  hasVariants: boolean;
  name: string;
  sku: string;
  variantType: string;
  variantValue: string;
  actualPrice: number;
  sellingPrice: number;
  returnPeriodDays: number;
  specifications: Record<string, Record<string, string>>;
  variantStatus: string;
  quantity: number;
  lowStockThreshold: number;
  nestedSizeEnabled: boolean;
  sizes?: VariantSizeStock[];
  sizeConfig?: ProductSizeConfig | null;
  images: ProductVariantImage[];
  variants: ProductVariantSibling[];
}

export interface ProductGroupDetail {
  id: string;
  title: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  categoryGroupName: string | null;
  description: string;
  shippingWeight: number;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  manufacturer: Record<string, Record<string, string>>;
  warranty: Record<string, string>;
  status: string;
  hasVariants: boolean;
  variantType: string;
  nestedSizeEnabled?: boolean;
  sizeConfig?: ProductSizeConfig | null;
  sizes?: VariantSizeStock[];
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

export interface StoreDesignStore {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  template: string;
  preset: string;
  editorState: string | null;
  hasCustomization: boolean;
}

export interface StoreDesign {
  store: StoreDesignStore;
}

export type CategoryOverviewSort = "products" | "name" | "stock" | "sales";

export interface CategoryOverviewRow {
  id: string;
  name: string;
  slug: string;
  type: "GROUP" | "LEAF";
  parentName: string | null;
  productCount: number;
  variantCount: number;
  publishedCount: number;
  draftCount: number;
  archivedCount: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  sales: number;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface CategoryOverview {
  categories: CategoryOverviewRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    categories: number;
    products: number;
    units: number;
    lowStock: number;
    outOfStock: number;
  };
}

export type BrandOverviewSort = "products" | "name" | "stock" | "sales";

export interface BrandOverviewRow {
  name: string;
  productCount: number;
  variantCount: number;
  categoryCount: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  sales: number;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface BrandOverview {
  brands: BrandOverviewRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    brands: number;
    products: number;
    units: number;
    lowStock: number;
    outOfStock: number;
  };
}

export type InventoryStockFilter = "all" | "in" | "low" | "out";
export type InventorySort = "updated" | "stock" | "stock_desc" | "name" | "sales";

export interface InventorySizeStock {
  sku: string;
  sizeLabel: string;
  quantity: number;
  lowStockThreshold: number;
  variantStatus: string;
}

export interface InventoryRow {
  id: string;
  name: string;
  sku: string;
  variantValue: string | null;
  title: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  price: number;
  quantity: number;
  lowStockThreshold: number;
  sales: number;
  status: string;
  variantStatus: string;
  image: string | null;
  stockUpdatedAt: string;
  sizes: InventorySizeStock[];
}

export interface InventoryPage {
  variants: InventoryRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    variants: number;
    units: number;
    lowStock: number;
    outOfStock: number;
    stockValue: number;
  };
}

export type CouponStatus =
  | "ACTIVE"
  | "SCHEDULED"
  | "EXPIRED"
  | "INACTIVE";

export type CouponStatusFilter = CouponStatus | "ALL";

export type CouponDiscountType = "PERCENTAGE" | "FIXED";

export type CouponScope = "ALL" | "CATEGORIES" | "VARIANTS";

export interface CouponTargetCategory {
  id: string;
  name: string;
  type: "GROUP" | "LEAF";
  parentName: string | null;
}

export interface CouponTargetVariant {
  id: string;
  name: string;
  sku: string;
  variantValue: string | null;
  price: number;
  stock: number;
  image: string | null;
  productGroupId: string;
  productTitle: string;
  productSlug: string;
}

export interface CouponListItem {
  id: string;
  name: string;
  code: string;
  description: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  scope: CouponScope;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  status: CouponStatus;
  categories: CouponTargetCategory[];
  variants: CouponTargetVariant[];
  orders: number;
  units: number;
  discountAmount: number;
}

export interface CouponListPage {
  coupons: CouponListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    total: number;
    active: number;
    scheduled: number;
    expired: number;
    inactive: number;
    orders: number;
    units: number;
    discountAmount: number;
  };
}

export interface CouponProductStat {
  productGroupId: string;
  productTitle: string;
  variantId: string | null;
  variantName: string | null;
  sku: string | null;
  units: number;
  orders: number;
  revenue: number;
  discountAmount: number;
}

export interface CouponAppliedOrder {
  orderId: string;
  orderNumber: string;
  buyerName: string;
  buyerEmail: string;
  status: string;
  createdAt: string;
  totalAmount: number;
  discountAmount: number;
  units: number;
}

export interface CouponStatsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CouponStatsDetail {
  coupon: CouponListItem;
  totals: {
    orders: number;
    units: number;
    discountAmount: number;
    revenue: number;
  };
  products: CouponProductStat[];
  appliedOrders: CouponAppliedOrder[];
  pagination: {
    products: CouponStatsPagination;
    orders: CouponStatsPagination;
  };
}

export interface ProductOptions {
  categories: ProductCategoryOption[];
  brands: string[];
  popularBrands?: string[];
  store: {
    name: string;
    slug: string;
    logo: string | null;
  } | null;
}

export interface DiscountVariant {
  id: string;
  name: string;
  variantType: string | null;
  variantValue: string | null;
  sku: string;
  actualPrice: number;
  sellingPrice: number;
  discountPercent: number;
  image: string | null;
}

export interface DiscountProductGroup {
  id: string;
  title: string;
  brand: string;
  categoryName: string;
  image: string | null;
  variants: DiscountVariant[];
}

export interface DiscountCatalog {
  groups: DiscountProductGroup[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totalGroups: number;
  totalVariants: number;
}

export interface StorefrontAnnouncement {
  id: string;
  type: string;
  text: string;
  visible: boolean;
}

export interface StorefrontAnnouncementCatalog {
  template: string;
  announcements: StorefrontAnnouncement[];
}
