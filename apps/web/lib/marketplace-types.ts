export interface ProductVariantSize {
  label: string;
  sku: string;
  quantity: number;
  variantStatus: string;
  sellingPrice: number;
  actualPrice: number;
}

export interface MarketplaceVariant {
  variantId: string;
  sku: string;
  name: string;
  variantValue: string | null;
  sellingPrice: number;
  actualPrice: number;
  discountPercent: number;
  returnPeriodDays: number;
  image: string | null;
  variantStatus: string;
  quantity: number;
  sizes: ProductVariantSize[];
}

export interface MarketplaceGroup {
  groupId: string;
  title: string;
  slug: string;
  brand: string;
  tags: string[];
  createdAt: string;
  category: { name: string; slug: string };
  store: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
    banner: string | null;
    verified: boolean;
    rating: number | null;
    ratingStatus: "NEW" | "RATED";
    reviewCount: number;
    orderCount: number;
  };
  rating: number;
  totalReviews: number;
  variants: MarketplaceVariant[];
}

export interface MarketplaceProductsPage {
  groups: MarketplaceGroup[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
}

export interface MarketplaceGroupsBatch {
  groups: MarketplaceGroup[];
}

export interface MarketplaceProductsInitialData {
  groups: MarketplaceGroup[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
}

export interface MarketplaceProductsState {
  groups: MarketplaceGroup[];
  total: number;
  hasMore: boolean;
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  error: string | null;
  loadMore: () => void;
  retry: () => void;
}

export interface MarketplaceFacetBrand {
  name: string;
  count: number;
}

export interface MarketplaceStore {
  storeId: string;
  name: string;
  slug: string;
  logo: string | null;
  banner: string | null;
  categories: string[];
  productCount: number;
  rating: number | null;
  ratingStatus: "NEW" | "RATED";
  reviewCount: number;
  orderCount: number;
  createdAt: string;
}

export interface MarketplaceHighlight {
  variantId: string;
  title: string;
  variantValue: string | null;
  store: { name: string; slug: string } | null;
  category: { name: string; slug: string } | null;
  sellingPrice: number;
  actualPrice: number;
  discountPercent: number;
  image: string | null;
  rating: number;
  totalReviews: number;
  variantStatus: string;
}

export interface MarketplaceCategory {
  name: string;
  slug: string;
  productCount: number;
}

export interface MarketplaceCategoryLeaf {
  name: string;
  slug: string;
  parentSlug: string;
  parentName: string;
  productCount: number;
  clickCount: number;
}

export interface MarketplaceCategoryParent {
  name: string;
  slug: string;
  productCount: number;
  leafCount: number;
  leaves: MarketplaceCategoryLeaf[];
}

export interface MarketplaceCategoryNavigation {
  audience: "guest" | "authenticated";
  parents: MarketplaceCategoryParent[];
  leaves: MarketplaceCategoryLeaf[];
}

export interface MarketplaceSearchGroup {
  groupId: string;
  slug: string;
  title: string;
  brand: string;
  category: { name: string; slug: string };
  store: { id: string; slug: string };
  price: number;
  image: string | null;
  rating: number;
  totalReviews: number;
}

export interface MarketplaceSearchStore {
  slug: string;
  name: string;
  logo: string | null;
  productCount: number;
}

export interface MarketplaceSearchResults {
  query: string;
  groups: MarketplaceSearchGroup[];
  stores: MarketplaceSearchStore[];
}

export interface MarketplaceTopProducts {
  categories: MarketplaceCategory[];
  groups: MarketplaceGroup[];
  byCategory: Record<string, MarketplaceGroup[]>;
}

export interface MarketplaceSellerState {
  state: string;
  storeCount: number;
  sellerCount: number;
}

export interface MarketplaceSellerStates {
  states: MarketplaceSellerState[];
  totals: {
    states: number;
    stores: number;
    sellers: number;
  };
}

export interface MarketplaceHome {
  deals: MarketplaceHighlight[];
  newArrivals: MarketplaceHighlight[];
  stores: MarketplaceStore[];
  newStores: MarketplaceStore[];
  categories: MarketplaceCategory[];
  stats: { products: number; stores: number; categories: number };
  facets: {
    brands: MarketplaceFacetBrand[];
    priceRange: { min: number; max: number };
  };
}

export interface MarketplaceProductImage {
  url: string;
  isCover: boolean;
}

export interface MarketplaceProductVariant {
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
  sizes: ProductVariantSize[];
  specifications: Record<string, Record<string, unknown>> | null;
  images: MarketplaceProductImage[];
}

export interface MarketplaceReview {
  id: string;
  userName: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  helpfulCount: number;
  createdAt: string;
}

export interface MarketplaceRelated {
  groupId: string;
  slug: string;
  title: string;
  image: string | null;
  sellingPrice: number;
  variantCount: number;
  rating: number;
  totalReviews: number;
  store: { name: string; slug: string };
}

export interface MarketplaceProductDetail {
  groupId: string;
  title: string;
  slug: string;
  brand: string;
  description: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  tags: string[];
  shippingWeight: number;
  hasVariants: boolean;
  category: { name: string; slug: string };
  store: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
    banner: string | null;
    rating: number | null;
    ratingStatus: "NEW" | "RATED";
    reviewCount: number;
    orderCount: number;
  };
  rating: number;
  totalReviews: number;
  ratingBreakdown: Record<string, number>;
  manufacturer: Record<string, unknown> | null;
  warranty: Record<string, unknown> | null;
  variants: MarketplaceProductVariant[];
  reviews: MarketplaceReview[];
  related: MarketplaceRelated[];
}

export type SizeGuideStockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface ProductSizeGuideField {
  key: string;
  label: string;
  unit: string | null;
  basis: string;
  fieldType: string;
  required: boolean;
  helpText: string | null;
  sortOrder: number;
}

export interface ProductSizeGuideRow {
  label: string;
  values: Record<string, string>;
  isFreeSize: boolean;
  sortOrder: number;
}

export interface ProductSizeGuideChart {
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
  fields: ProductSizeGuideField[];
  rows: ProductSizeGuideRow[];
}

export interface ProductSizeGuideVariantSize {
  label: string;
  sku: string | null;
  quantity: number;
  lowStockThreshold: number;
  stockStatus: SizeGuideStockStatus;
  available: boolean;
  lowStock: boolean;
  sellingPrice: number;
  actualPrice: number;
}

export interface ProductSizeGuideVariant {
  id: string;
  name: string;
  variantType: string | null;
  variantValue: string | null;
  nestedSizeEnabled: boolean;
  quantity: number;
  lowStockThreshold: number;
  sellingPrice: number;
  actualPrice: number;
  stockStatus: SizeGuideStockStatus;
  sizes: ProductSizeGuideVariantSize[];
}

export interface ProductSizeGuide {
  productSlug: string;
  productTitle: string;
  brand: string;
  category: { name: string; slug: string };
  chart: ProductSizeGuideChart;
  selectedSizes: string[];
  nestedSizeEnabled: boolean;
  variants: ProductSizeGuideVariant[];
}
