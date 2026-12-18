import { cacheDel, cacheKey, cacheMarkSoftStale, } from "../lib/cache.js";
import { revalidateCatalogTags } from "./revalidate.service.js";
import { syncStoreToSearch } from "./search-sync.service.js";
export const CACHE_TTL = {
    entity: 60 * 60 * 24 * 30,
    aggregate: 60 * 60 * 24,
    aggregateFresh: 5 * 60,
    home: 5 * 60,
    store: 60 * 60 * 24 * 30,
};
export const catalogKeys = {
    group: (groupId) => cacheKey("group", groupId),
    detail: (groupId) => cacheKey("detail", groupId),
    groupSlug: (slug) => cacheKey("group-slug", slug),
    topReviews: (groupId) => cacheKey("reviews-top", groupId),
    reviewsPage: (groupId, offset, limit) => cacheKey("reviews-page", groupId, offset, limit),
    storefrontProduct: (storeId, groupId) => cacheKey("sf-product", storeId, groupId),
    storefrontDetail: (storeId, groupId) => cacheKey("sf-detail", storeId, groupId),
    storeById: (storeId) => cacheKey("store-id", storeId),
    storeBySlug: (slug) => cacheKey("store-slug", slug),
    storefrontHome: (storeId) => cacheKey("sf-home", storeId),
    storefrontIds: (storeId) => cacheKey("list-sf", storeId),
    marketplaceFeedPage: (cursorKey) => cacheKey("mp-feed", cursorKey),
    home: () => cacheKey("home"),
    topProducts: () => cacheKey("top-products"),
    sellerStates: () => cacheKey("seller-states"),
    categoryNames: () => cacheKey("category-names"),
    searchResults: (signature) => cacheKey("search-results", signature),
    searchSuggest: (signature) => cacheKey("search-suggest", signature),
};
export const catalogTags = {
    product: (slug) => `marketplace:product:${slug}`,
    productReviews: (slug) => `marketplace:product:${slug}:reviews`,
    products: () => "marketplace:products",
    home: () => "marketplace:home",
    store: (slug) => `store:${slug}`,
    storeProducts: (slug) => `store:${slug}:products`,
};
export const invalidateStoreCatalog = async (storeId, slug) => {
    await Promise.all([
        cacheDel(catalogKeys.storefrontHome(storeId), catalogKeys.storefrontIds(storeId)),
        cacheMarkSoftStale(catalogKeys.home()),
        cacheMarkSoftStale(catalogKeys.topProducts()),
        cacheDel(catalogKeys.marketplaceFeedPage("first")),
    ]);
    revalidateCatalogTags([
        catalogTags.products(),
        catalogTags.home(),
        ...(slug ? [catalogTags.storeProducts(slug)] : []),
    ]);
};
export const invalidateStore = async (input) => {
    await Promise.all([
        cacheDel(catalogKeys.storeById(input.storeId), ...(input.slug ? [catalogKeys.storeBySlug(input.slug)] : []), catalogKeys.storefrontHome(input.storeId), catalogKeys.storefrontIds(input.storeId)),
        cacheMarkSoftStale(catalogKeys.home()),
        cacheMarkSoftStale(catalogKeys.topProducts()),
        cacheMarkSoftStale(catalogKeys.sellerStates()),
        cacheDel(catalogKeys.marketplaceFeedPage("first")),
    ]);
    void syncStoreToSearch(input.storeId).catch(() => undefined);
    revalidateCatalogTags([
        ...(input.slug
            ? [catalogTags.store(input.slug), catalogTags.storeProducts(input.slug)]
            : []),
        catalogTags.home(),
    ]);
};
export const invalidateSellerStates = async () => {
    await Promise.all([
        cacheMarkSoftStale(catalogKeys.sellerStates()),
        cacheMarkSoftStale(catalogKeys.home()),
    ]);
    revalidateCatalogTags([catalogTags.home()]);
};
export const invalidateMarketplaceHome = async () => {
    await Promise.all([
        cacheMarkSoftStale(catalogKeys.home()),
        cacheMarkSoftStale(catalogKeys.topProducts()),
        cacheMarkSoftStale(catalogKeys.sellerStates()),
    ]);
    revalidateCatalogTags([catalogTags.home()]);
};
