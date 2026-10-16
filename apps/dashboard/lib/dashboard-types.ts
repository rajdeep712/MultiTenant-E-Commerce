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
}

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
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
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
  shippingAddress: Record<string, string> | null;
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

export type ActivityType = "order" | "alert" | "payout" | "review";

export interface ActivityItem {
  text: string;
  time: string;
  type: ActivityType;
}
