import type { StorefrontProductVariant } from "@/lib/storefront-types";

export interface Variant {
  name: string;
  options: string[];
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  content: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  image: string;
  hoverImage: string;
  images: string[];
  description: string;
  category: string;
  tags: string[];
  variants: Variant[];
  storefrontVariants?: StorefrontProductVariant[];
  reviews: Review[];
  inStock?: boolean;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  image: string;
}

export interface CartItem {
  id: string; // Combined product.id + selected variants key to distinguish duplicates with different variants
  product: Product;
  quantity: number;
  selectedVariants: Record<string, string>;
  variantId?: string;
  sizeLabel?: string | null;
  unitPrice?: number;
  variantLabel?: string;
  variantImage?: string | null;
  maxQuantity?: number;
  canReturn?: boolean;
  returnDeadline?: string | null;
  productSlug?: string;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  addressLine: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface OrderTimelineEvent {
  status: string;
  date: string;
  description: string;
  completed: boolean;
}

export interface Order {
  id: string;
  date: string;
  total: number;
  items: CartItem[];
  status: 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered' | 'Cancelled' | 'Returned';
  trackingNumber: string;
  shippingAddress: ShippingAddress;
  timeline: OrderTimelineEvent[];
  canCancel?: boolean;
  canReturn?: boolean;
}


