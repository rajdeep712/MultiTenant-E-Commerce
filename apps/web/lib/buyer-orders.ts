export interface BuyerRefund {
  status: string;
  amount: number;
  reference: string | null;
  requestedAt: string | null;
  completedAt: string | null;
  reason: string | null;
}

export interface BuyerOrderItem {
  id: string;
  name: string;
  variantName: string | null;
  sku: string | null;
  image: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
  returnPeriodDays: number;
  returnDeadline: string | null;
  canReturn: boolean;
  slug: string | null;
  productSlug: string | null;
  variantId: string | null;
  reviewed: boolean;
  refund: BuyerRefund | null;
}

export interface BuyerOrderTimelineStep {
  key: string;
  label: string;
  detail: string | null;
  at: string | null;
  state: "DONE" | "CURRENT" | "UPCOMING";
}

export interface BuyerOrder {
  orderNumber: string;
  checkoutId: string | null;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
  returnPeriodDays: number;
  returnDeadline: string | null;
  canReturn: boolean;
  canCancel: boolean;
  cancelledBy: string | null;
  refund: BuyerRefund | null;
  store: { name: string; slug: string; logo: string | null };
  shippingAddress: Record<string, unknown> | null;
  timeline: BuyerOrderTimelineStep[];
  items: BuyerOrderItem[];
}

export interface BuyerOrdersPage {
  orders: BuyerOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const RETURN_REASONS = [
  "Changed my mind",
  "Item is damaged",
  "Wrong item received",
  "Item does not match description",
] as const;

export const itemReturnOpen = (item: BuyerOrderItem): boolean =>
  item.canReturn &&
  (!item.returnDeadline ||
    Date.now() <= new Date(item.returnDeadline).getTime());

export const formatOrderDate = (value: string): string =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const formatOrderDateTime = (value: string | null): string =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";
