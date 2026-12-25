export type EngagementChannel = "MARKETPLACE" | "STOREFRONT" | "WISHLIST";
export type EngagementChannelFilter = "ALL" | EngagementChannel;
export type EngagementProductSort = "interest" | "value" | "age" | "recent";
export type EngagementCustomerSort =
  | "activity"
  | "value"
  | "age"
  | "recent"
  | "name";

export interface EngagementRangeMeta {
  start: string | null;
  end: string | null;
  isAllTime: boolean;
  asOf: string;
}

export interface EngagementStat {
  entries: number;
  units: number;
  customers: number;
  value: number;
  avgDays: number;
  maxDays: number;
  lastActivityAt: string | null;
}

export interface ProductEngagementRow {
  productGroupId: string;
  title: string;
  brand: string;
  category: string;
  slug: string;
  image: string | null;
  marketplace: EngagementStat;
  storefront: EngagementStat;
  wishlist: EngagementStat;
  combined: EngagementStat;
}

export interface CustomerChannelStat {
  entries: number;
  units: number;
  products: number;
  value: number;
  avgDays: number;
  maxDays: number;
  lastActivityAt: string | null;
}

export interface CustomerEngagementRow {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  joinedAt: string;
  marketplace: CustomerChannelStat;
  storefront: CustomerChannelStat;
  wishlist: CustomerChannelStat;
  total: {
    entries: number;
    products: number;
    cartEntries: number;
    cartUnits: number;
    cartValue: number;
    wishlistSaves: number;
    wishlistValue: number;
    totalValue: number;
    maxDays: number;
    firstAddedAt: string | null;
    lastActivityAt: string | null;
  };
}

export interface EngagementItemRow {
  id: string;
  channel: EngagementChannel;
  productGroupId: string;
  productTitle: string;
  productBrand: string;
  productSlug: string;
  image: string | null;
  variantId: string | null;
  variantName: string | null;
  sku: string | null;
  sizeLabel: string | null;
  quantity: number;
  unitPrice: number;
  value: number;
  addedAt: string;
  updatedAt: string;
  daysStored: number;
}

export interface CustomerEngagementItemsResponse {
  customer: {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
    joinedAt: string;
  };
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: EngagementItemRow[];
}

export interface CartWishlistSummary {
  range: EngagementRangeMeta;
  totals: {
    shoppers: number;
    cartShoppers: number;
    marketplaceShoppers: number;
    storefrontShoppers: number;
    wishlistShoppers: number;
    multiChannelShoppers: number;
    products: number;
    entries: number;
    cartEntries: number;
    cartUnits: number;
    wishlistSaves: number;
    cartValue: number;
    wishlistValue: number;
    totalValue: number;
    averageCartDays: number;
    averageWishlistDays: number;
    longestDays: number;
    staleEntries: number;
    staleValue: number;
  };
  channels: Array<EngagementStat & { channel: EngagementChannel }>;
  ageBuckets: Array<{
    key: string;
    label: string;
    minDays: number;
    maxDays: number | null;
    marketplace: number;
    storefront: number;
    wishlist: number;
    total: number;
  }>;
  topProducts: ProductEngagementRow[];
}

export interface CartWishlistProductsResponse {
  range: EngagementRangeMeta;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  products: ProductEngagementRow[];
}

export interface CartWishlistCustomersResponse {
  range: EngagementRangeMeta;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  customers: CustomerEngagementRow[];
}
