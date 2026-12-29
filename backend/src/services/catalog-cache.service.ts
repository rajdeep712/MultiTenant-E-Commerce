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

const CATALOG_CACHE_VERSION = "v4";
const catalogCacheKey = (...parts: Array<string | number>) =>
  cacheKey("catalog", CATALOG_CACHE_VERSION, ...parts);

export const catalogKeys = {
  group: (groupId: string) => catalogCacheKey("group", groupId),
  detail: (groupId: string) => catalogCacheKey("detail", groupId),
  groupSlug: (slug: string) => catalogCacheKey("group-slug", slug),
  topReviews: (groupId: string) => catalogCacheKey("reviews-top", groupId),
  reviewsPage: (groupId: string, offset: number, limit: number) =>
    catalogCacheKey("reviews-page", groupId, offset, limit),
  storefrontProduct: (storeId: string, groupId: string) =>
    catalogCacheKey("sf-product", storeId, groupId),
  storefrontDetail: (storeId: string, groupId: string) =>
    catalogCacheKey("sf-detail", storeId, groupId),
  storeById: (storeId: string) => catalogCacheKey("store-id", storeId),
  storeBySlug: (slug: string) => catalogCacheKey("store-slug", slug),
  storefrontHome: (storeId: string) => catalogCacheKey("sf-home", storeId),
  storefrontIds: (storeId: string) => catalogCacheKey("list-sf", storeId),
  marketplaceFeedPage: (cursorKey: string) =>
    catalogCacheKey("mp-feed", cursorKey),
  home: () => catalogCacheKey("home"),
  topProducts: () => catalogCacheKey("top-products"),
  sellerStates: () => catalogCacheKey("seller-states"),
  categoryNames: () => catalogCacheKey("category-names"),
  categoryTaxonomy: () => catalogCacheKey("category-taxonomy"),
  searchResults: (signature: string) =>
    catalogCacheKey("search-results", signature),
  searchSuggest: (signature: string) =>
    catalogCacheKey("search-suggest", signature),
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

export const invalidateStoreRatingCaches = async (input: {
  storeId: string;
  slug?: string | null;
  groupIds?: string[];
  groupSlugs?: string[];
}): Promise<void> => {
  const groupIds = [...new Set(input.groupIds ?? [])];
  const groupSlugs = [...new Set(input.groupSlugs ?? [])];

  await Promise.all([
    cacheDel(
      catalogKeys.storeById(input.storeId),
      ...(input.slug ? [catalogKeys.storeBySlug(input.slug)] : []),
      catalogKeys.storefrontHome(input.storeId),
      catalogKeys.storefrontIds(input.storeId),
      ...groupIds.flatMap((groupId) => [
        catalogKeys.group(groupId),
        catalogKeys.detail(groupId),
        catalogKeys.storefrontProduct(input.storeId, groupId),
        catalogKeys.storefrontDetail(input.storeId, groupId),
      ]),
    ),
    cacheMarkSoftStale(catalogKeys.home()),
    cacheMarkSoftStale(catalogKeys.topProducts()),
    cacheMarkSoftStale(catalogKeys.sellerStates()),
    invalidateMarketplaceFeedPages(),
  ]);

  revalidateCatalogTags([
    catalogTags.home(),
    catalogTags.products(),
    ...(input.slug
      ? [catalogTags.store(input.slug), catalogTags.storeProducts(input.slug)]
      : []),
    ...groupSlugs.map((slug) => catalogTags.product(slug)),
  ]);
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
      catalogCacheKey("group", "*"),
      catalogCacheKey("detail", "*"),
      catalogCacheKey("group-slug", "*"),
      catalogCacheKey("mp-feed", "*"),
      catalogCacheKey("sf-product", "*"),
      catalogCacheKey("sf-detail", "*"),
      catalogCacheKey("sf-home", "*"),
      catalogCacheKey("list-sf", "*"),
      catalogCacheKey("store-id", "*"),
      catalogCacheKey("store-slug", "*"),
      catalogCacheKey("search-results", "*"),
      catalogCacheKey("search-suggest", "*"),
      catalogCacheKey("category-names", "*"),
      catalogCacheKey("category-taxonomy", "*"),
      catalogCacheKey("home", "*"),
      catalogCacheKey("top-products", "*"),
      catalogCacheKey("seller-states", "*"),
    ].map((pattern) => cacheDelPattern(pattern)),
  ]);
};
