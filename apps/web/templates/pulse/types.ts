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
  discount?: number;
  rating: number;
  reviewCount: number;
  category: string;
  badge?: 'New' | 'Sale' | 'Hot' | 'Limited';
  image: string;
  hoverImage?: string;
  images: string[];
  description: string;
  colors: string[];
  sizes: string[];
  variants?: Variant[];
  storefrontVariants?: StorefrontProductVariant[];
  reviews?: Review[];
  inStock: boolean;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  image: string;
}

export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  color?: string;
  size?: string;
  selectedVariants?: Record<string, string>;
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

export type OrderStatus = 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered' | 'Cancelled' | 'Returned';

export interface OrderTimelineEvent {
  status: string;
  date: string;
  description: string;
  completed: boolean;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  addressLine: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface Order {
  id: string;
  date: string;
  status: OrderStatus;
  items: CartItem[];
  total: number;
  trackingNumber?: string;
  shippingAddress?: ShippingAddress;
  timeline?: OrderTimelineEvent[];
  canCancel?: boolean;
  canReturn?: boolean;
}

export interface Testimonial {
  quote: string;
  author: string;
  role: string;
  rating: number;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface FeatureItem {
  title: string;
  description: string;
}
