import prisma from "../db/prisma.js";
import { cacheDel, cacheGetNumber, cacheIncr, cacheKey, cacheSetNumber, } from "../lib/cache.js";
export const CACHE_TTL = {
    group: 15 * 60,
    detail: 15 * 60,
    store: 15 * 60,
    list: 15 * 60,
    page: 10 * 60,
    home: 5 * 60,
    search: 5 * 60,
};
export const catalogKeys = {
    group: (storeId, groupId) => cacheKey("group", storeId, groupId),
    storefrontProduct: (storeId, groupId) => cacheKey("sf-product", storeId, groupId),
    detail: (storeId, groupId) => cacheKey("detail", storeId, groupId),
    storefrontDetail: (storeId, groupId) => cacheKey("sf-detail", storeId, groupId),
    groupStore: (groupId) => cacheKey("group-store", groupId),
    groupSlug: (slug) => cacheKey("group-slug", slug),
    storeById: (storeId) => cacheKey("store-id", storeId),
    storeBySlug: (slug) => cacheKey("store-slug", slug),
    storefrontHome: (storeId) => cacheKey("sf-home", storeId),
    storefrontIds: (version, storeId) => cacheKey("list-sf", version, storeId),
    marketplaceList: (version, userScope, storeId, sort, filterHash) => cacheKey("list-mp", version, userScope, storeId, sort, filterHash),
    marketplacePage: (version, userScope, storeId, sort, filterHash, cursorHash) => cacheKey("page-mp", version, userScope, storeId, sort, filterHash, cursorHash),
    home: () => cacheKey("home"),
    topProducts: () => cacheKey("top-products"),
    sellerStates: () => cacheKey("seller-states"),
    search: (version, hash) => cacheKey("search", version, hash),
    globalVersion: () => cacheKey("version-global"),
    storeVersion: (storeId) => cacheKey("version-store", storeId),
};
const initVersion = async (key) => {
    const current = await cacheGetNumber(key);
    if (current != null)
        return current;
    const value = Date.now();
    await cacheSetNumber(key, value);
    return value;
};
export const getGlobalCatalogVersion = () => initVersion(catalogKeys.globalVersion());
export const getStoreCatalogVersion = (storeId) => initVersion(catalogKeys.storeVersion(storeId));
export const bumpGlobalCatalogVersion = async () => {
    const next = await cacheIncr(catalogKeys.globalVersion());
    if (next != null) {
        await cacheSetNumber(catalogKeys.globalVersion(), next);
    }
};
export const bumpStoreCatalogVersion = async (storeId) => {
    const key = catalogKeys.storeVersion(storeId);
    const next = await cacheIncr(key);
    if (next != null) {
        await cacheSetNumber(key, next);
    }
};
const deleteProductKeys = async (storeId, groupId, slug) => {
    await cacheDel(catalogKeys.group(storeId, groupId), catalogKeys.storefrontProduct(storeId, groupId), catalogKeys.detail(storeId, groupId), catalogKeys.storefrontDetail(storeId, groupId), catalogKeys.groupStore(groupId), ...(slug ? [catalogKeys.groupSlug(slug)] : []));
};
export const invalidateProductGroup = async (input) => {
    await deleteProductKeys(input.storeId, input.groupId, input.slug);
    await Promise.all([
        bumpGlobalCatalogVersion(),
        bumpStoreCatalogVersion(input.storeId),
        cacheDel(catalogKeys.home(), catalogKeys.topProducts(), catalogKeys.storefrontHome(input.storeId)),
    ]);
};
export const invalidateProductGroups = async (storeId, groups) => {
    if (groups.length === 0)
        return;
    await Promise.all(groups.map((group) => deleteProductKeys(storeId, group.groupId, group.slug)));
    await Promise.all([
        bumpGlobalCatalogVersion(),
        bumpStoreCatalogVersion(storeId),
        cacheDel(catalogKeys.home(), catalogKeys.topProducts(), catalogKeys.storefrontHome(storeId)),
    ]);
};
export const invalidateProductGroupById = async (groupId, slug) => {
    const group = await prisma.productGroup.findUnique({
        where: { id: groupId },
        select: { storeId: true, slug: true },
    });
    if (!group) {
        await cacheDel(catalogKeys.groupStore(groupId));
        return;
    }
    await invalidateProductGroup({
        storeId: group.storeId,
        groupId,
        slug: slug ?? group.slug,
    });
};
export const invalidateStoreCatalog = async (storeId) => {
    await Promise.all([
        bumpGlobalCatalogVersion(),
        bumpStoreCatalogVersion(storeId),
        cacheDel(catalogKeys.home(), catalogKeys.topProducts(), catalogKeys.storefrontHome(storeId)),
    ]);
};
export const invalidateStore = async (input) => {
    await Promise.all([
        cacheDel(catalogKeys.storeById(input.storeId), ...(input.slug ? [catalogKeys.storeBySlug(input.slug)] : []), catalogKeys.storefrontHome(input.storeId), catalogKeys.home(), catalogKeys.topProducts(), catalogKeys.sellerStates()),
        bumpGlobalCatalogVersion(),
        bumpStoreCatalogVersion(input.storeId),
    ]);
};
export const invalidateSellerStates = async () => {
    await cacheDel(catalogKeys.sellerStates());
};
export const invalidateMarketplaceHome = async () => {
    await cacheDel(catalogKeys.home(), catalogKeys.topProducts(), catalogKeys.sellerStates());
};
