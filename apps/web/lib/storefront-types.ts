export interface StorefrontStore {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  banner: string | null;
  categories: string[];
  template: string;
  preset: string;
  rating?: number | null;
  ratingStatus?: "NEW" | "RATED";
  reviewCount?: number;
  orderCount?: number;
}

export interface StorefrontVariantSize {
  label: string;
  sku: string;
  quantity: number;
  variantStatus: string;
  sellingPrice: number;
  actualPrice: number;
}

export interface StorefrontProductVariant {
  variantId: string;
  sku: string;
  name: string;
  variantType: string | null;
  variantValue: string | null;
  sellingPrice: number;
  actualPrice: number;
  discountPercent: number;
  returnPeriodDays: number;
  variantStatus: string;
  quantity: number;
  sizes: StorefrontVariantSize[];
  image: string | null;
}

export interface StorefrontVariantExtra {
  specifications: Record<string, Record<string, unknown>> | null;
  images: string[];
}

export interface StorefrontProduct {
  id: string;
  slug: string;
  name: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  price: number;
  originalPrice: number;
  discount: number;
  rating: number;
  reviewCount: number;
  category: string;
  image: string | null;
  hoverImage: string | null;
  images: string[];
  description: string | null;
  inStock: boolean;
  variants: StorefrontProductVariant[];
}

export interface CraftNode {
  type?: { resolvedName?: string };
  props?: Record<string, unknown>;
  nodes?: string[];
  parent?: string | null;
  isCanvas?: boolean;
  hidden?: boolean;
}

export type CraftLayout = Record<string, CraftNode>;

export interface StorefrontData {
  store: StorefrontStore;
  layout: CraftLayout | null;
  products: StorefrontProduct[];
}

export interface StorefrontProductList {
  store: StorefrontStore;
  products: StorefrontProduct[];
}

export interface StorefrontProductIds {
  store: StorefrontStore;
  productIds: string[];
  total: number;
}

export interface StorefrontProductsBatch {
  store: StorefrontStore;
  products: StorefrontProduct[];
}

export interface StorefrontProductDetail {
  store: StorefrontStore;
  product: StorefrontProduct | null;
  related: StorefrontProduct[];
}

export interface TemplateRendererProps {
  layout: CraftLayout | null;
  store: StorefrontStore;
  products: StorefrontProduct[];
  mode?: "page" | "chrome";
  chromePart?: "top" | "bottom";
}
