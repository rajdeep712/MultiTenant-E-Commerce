import {
  cacheDel,
  cacheDelPattern,
  cacheKey,
  cacheMarkSoftStale,
} from "../lib/cache.js";
import { revalidateCatalogTags } from "./revalidate.service.js";
import { syncStoreToSearch } from "./search-sync.service.js";

export const CACHE_TTL = {
  entity: 60 * 60 * 24 * 30,
  aggregate: 60 * 60 * 24,
  aggregateFresh: 5 * 60,
  home: 5 * 60,
  store: 60 * 60 * 24 * 30,
} as const;

export const catalogKeys = {
  group: (groupId: string) => cacheKey("group", groupId),
  detail: (groupId: string) => cacheKey("detail", "v2", groupId),
  groupSlug: (slug: string) => cacheKey("group-slug", slug),
  topReviews: (groupId: string) => cacheKey("reviews-top", groupId),
  reviewsPage: (groupId: string, offset: number, limit: number) =>
    cacheKey("reviews-page", groupId, offset, limit),
  storefrontProduct: (storeId: string, groupId: string) =>
    cacheKey("sf-product", storeId, groupId),
  storefrontDetail: (storeId: string, groupId: string) =>
    cacheKey("sf-detail", storeId, groupId),
  storeById: (storeId: string) => cacheKey("store-id", storeId),
  storeBySlug: (slug: string) => cacheKey("store-slug", slug),
  storefrontHome: (storeId: string) => cacheKey("sf-home", storeId),
  storefrontIds: (storeId: string) => cacheKey("list-sf", storeId),
  marketplaceFeedPage: (cursorKey: string) =>
    cacheKey("mp-feed", cursorKey),
  home: () => cacheKey("home"),
  topProducts: () => cacheKey("top-products"),
  sellerStates: () => cacheKey("seller-states"),
  categoryNames: () => cacheKey("category-names"),
  categoryTaxonomy: () => cacheKey("category-taxonomy"),
  searchResults: (signature: string) =>
    cacheKey("search-results", signature),
  searchSuggest: (signature: string) =>
    cacheKey("search-suggest", signature),
} as const;

export const catalogTags = {
  product: (slug: string) => `marketplace:product:${slug}`,
  productReviews: (slug: string) =>
    `marketplace:product:${slug}:reviews`,
  products: () => "marketplace:products",
  home: () => "marketplace:home",
  store: (slug: string) => `store:${slug}`,
  storeProducts: (slug: string) => `store:${slug}:products`,
} as const;

export const invalidateMarketplaceFeedPages = (): Promise<number> =>
  cacheDelPattern(catalogKeys.marketplaceFeedPage("*"));

export const invalidateStoreCatalog = async (
  storeId: string,
  slug?: string | null,
): Promise<void> => {
  await Promise.all([
    cacheDel(
      catalogKeys.storefrontHome(storeId),
      catalogKeys.storefrontIds(storeId),
    ),
    cacheMarkSoftStale(catalogKeys.home()),
    cacheMarkSoftStale(catalogKeys.topProducts()),
    cacheMarkSoftStale(catalogKeys.categoryTaxonomy()),
    invalidateMarketplaceFeedPages(),
  ]);
  revalidateCatalogTags([
    catalogTags.products(),
    catalogTags.home(),
    ...(slug ? [catalogTags.storeProducts(slug)] : []),
  ]);
};

export const invalidateStore = async (input: {
  storeId: string;
  slug?: string | null;
}): Promise<void> => {
  await Promise.all([
    cacheDel(
      catalogKeys.storeById(input.storeId),
      ...(input.slug ? [catalogKeys.storeBySlug(input.slug)] : []),
      catalogKeys.storefrontHome(input.storeId),
      catalogKeys.storefrontIds(input.storeId),
    ),
    cacheMarkSoftStale(catalogKeys.home()),
    cacheMarkSoftStale(catalogKeys.topProducts()),
    cacheMarkSoftStale(catalogKeys.sellerStates()),
    invalidateMarketplaceFeedPages(),
  ]);
  void syncStoreToSearch(input.storeId).catch(() => undefined);
  revalidateCatalogTags([
    ...(input.slug
      ? [catalogTags.store(input.slug), catalogTags.storeProducts(input.slug)]
      : []),
    catalogTags.home(),
  ]);
};

export const invalidateSellerStates = async (): Promise<void> => {
  await Promise.all([
    cacheMarkSoftStale(catalogKeys.sellerStates()),
    cacheMarkSoftStale(catalogKeys.home()),
  ]);
  revalidateCatalogTags([catalogTags.home()]);
};

export const invalidateMarketplaceHome = async (): Promise<void> => {
  await Promise.all([
    cacheMarkSoftStale(catalogKeys.home()),
    cacheMarkSoftStale(catalogKeys.topProducts()),
    cacheMarkSoftStale(catalogKeys.sellerStates()),
    cacheMarkSoftStale(catalogKeys.categoryTaxonomy()),
  ]);
  revalidateCatalogTags([catalogTags.home()]);
};

export const invalidateTaxonomyCatalogCaches = async (): Promise<void> => {
  await Promise.all([
    cacheDel(
      catalogKeys.categoryNames(),
      catalogKeys.home(),
      catalogKeys.topProducts(),
      catalogKeys.categoryTaxonomy(),
    ),
    ...[
      cacheKey("group", "*"),
      cacheKey("detail", "v2", "*"),
      cacheKey("group-slug", "*"),
      cacheKey("mp-feed", "*"),
      cacheKey("sf-product", "*"),
      cacheKey("sf-detail", "*"),
      cacheKey("sf-home", "*"),
      cacheKey("list-sf", "*"),
      cacheKey("store-id", "*"),
      cacheKey("store-slug", "*"),
      cacheKey("search-results", "*"),
      cacheKey("search-suggest", "*"),
      cacheKey("category-names", "*"),
      cacheKey("category-taxonomy", "*"),
      cacheKey("home", "*"),
      cacheKey("top-products", "*"),
      cacheKey("seller-states", "*"),
    ].map((pattern) => cacheDelPattern(pattern)),
  ]);
};
