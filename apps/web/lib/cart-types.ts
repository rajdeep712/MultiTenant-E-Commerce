export interface CartLineVariant {
  name: string;
  variantValue: string | null;
  sellingPrice: number;
  actualPrice: number;
  image: string | null;
}

export interface CartLineGroup {
  slug: string;
  title: string;
  brand: string;
  storeId: string;
  storeSlug: string;
  storeName: string;
}

export interface CartLine {
  variantId: string;
  quantity: number;
  maxQuantity: number;
  variantStatus: string;
  returnPeriodDays: number;
  variant: CartLineVariant;
  group: CartLineGroup;
}

export interface CartSnapshot {
  items: CartLine[];
  count: number;
  subtotal: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export type CartApiResponse = ApiEnvelope<CartSnapshot>;

export type AddCartItemInput = Omit<CartLine, "quantity"> & {
  quantity?: number;
};

export interface MergeCartItem {
  variantId: string;
  quantity: number;
}

export const cartCount = (items: CartLine[]): number =>
  items.reduce((total, item) => total + item.quantity, 0);

export const cartSubtotal = (items: CartLine[]): number => {
  const total = items.reduce(
    (sum, item) => sum + item.variant.sellingPrice * item.quantity,
    0,
  );
  return Math.round(total * 100) / 100;
};