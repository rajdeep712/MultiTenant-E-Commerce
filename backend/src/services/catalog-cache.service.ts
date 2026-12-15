import prisma from "../db/prisma.js";
import {
  cacheDel,
  cacheGetNumber,
  cacheIncr,
  cacheKey,
  cacheSetNumber,
} from "../lib/cache.js";

export const CACHE_TTL = {
  group: 15 * 60,
  detail: 15 * 60,
  store: 15 * 60,
  list: 15 * 60,
  page: 10 * 60,
  home: 5 * 60,
  search: 5 * 60,
} as const;

export const catalogKeys = {
  group: (storeId: string, groupId: string) =>
    cacheKey("group", storeId, groupId),
  storefrontProduct: (storeId: string, groupId: string) =>
    cacheKey("sf-product", storeId, groupId),
  detail: (storeId: string, groupId: string) =>
    cacheKey("detail", storeId, groupId),
  storefrontDetail: (storeId: string, groupId: string) =>
    cacheKey("sf-detail", storeId, groupId),
  groupStore: (groupId: string) => cacheKey("group-store", groupId),
  groupSlug: (slug: string) => cacheKey("group-slug", slug),
  storeById: (storeId: string) => cacheKey("store-id", storeId),
  storeBySlug: (slug: string) => cacheKey("store-slug", slug),
  storefrontHome: (storeId: string) => cacheKey("sf-home", storeId),
  storefrontIds: (version: number, storeId: string) =>
    cacheKey("list-sf", version, storeId),
  marketplaceList: (
    version: number,
    userScope: string,
    storeId: string,
    sort: string,
    filterHash: string,
  ) =>
    cacheKey("list-mp", version, userScope, storeId, sort, filterHash),
  marketplacePage: (
    version: number,
    userScope: string,
    storeId: string,
    sort: string,
    filterHash: string,
    cursorHash: string,
  ) =>
    cacheKey(
      "page-mp",
      version,
      userScope,
      storeId,
      sort,
      filterHash,
      cursorHash,
    ),
  home: () => cacheKey("home"),
  topProducts: () => cacheKey("top-products"),
  sellerStates: () => cacheKey("seller-states"),
  search: (version: number, hash: string) => cacheKey("search", version, hash),
  globalVersion: () => cacheKey("version-global"),
  storeVersion: (storeId: string) => cacheKey("version-store", storeId),
};

const initVersion = async (key: string): Promise<number> => {
  const current = await cacheGetNumber(key);
  if (current != null) return current;
  const value = Date.now();
  await cacheSetNumber(key, value);
  return value;
};

export const getGlobalCatalogVersion = () =>
  initVersion(catalogKeys.globalVersion());

export const getStoreCatalogVersion = (storeId: string) =>
  initVersion(catalogKeys.storeVersion(storeId));

export const bumpGlobalCatalogVersion = async (): Promise<void> => {
  const next = await cacheIncr(catalogKeys.globalVersion());
  if (next != null) {
    await cacheSetNumber(catalogKeys.globalVersion(), next);
  }
};

export const bumpStoreCatalogVersion = async (
  storeId: string,
): Promise<void> => {
  const key = catalogKeys.storeVersion(storeId);
  const next = await cacheIncr(key);
  if (next != null) {
    await cacheSetNumber(key, next);
  }
};

const deleteProductKeys = async (
  storeId: string,
  groupId: string,
  slug?: string | null,
): Promise<void> => {
  await cacheDel(
    catalogKeys.group(storeId, groupId),
    catalogKeys.storefrontProduct(storeId, groupId),
    catalogKeys.detail(storeId, groupId),
    catalogKeys.storefrontDetail(storeId, groupId),
    catalogKeys.groupStore(groupId),
    ...(slug ? [catalogKeys.groupSlug(slug)] : []),
  );
};

export const invalidateProductGroup = async (input: {
  storeId: string;
  groupId: string;
  slug?: string | null;
}): Promise<void> => {
  await deleteProductKeys(input.storeId, input.groupId, input.slug);
  await Promise.all([
    bumpGlobalCatalogVersion(),
    bumpStoreCatalogVersion(input.storeId),
    cacheDel(
      catalogKeys.home(),
      catalogKeys.topProducts(),
      catalogKeys.storefrontHome(input.storeId),
    ),
  ]);
};

export const invalidateProductGroups = async (
  storeId: string,
  groups: Array<{ groupId: string; slug?: string | null }>,
): Promise<void> => {
  if (groups.length === 0) return;

  await Promise.all(
    groups.map((group) =>
      deleteProductKeys(storeId, group.groupId, group.slug),
    ),
  );
  await Promise.all([
    bumpGlobalCatalogVersion(),
    bumpStoreCatalogVersion(storeId),
    cacheDel(
      catalogKeys.home(),
      catalogKeys.topProducts(),
      catalogKeys.storefrontHome(storeId),
    ),
  ]);
};

export const invalidateProductGroupById = async (
  groupId: string,
  slug?: string | null,
): Promise<void> => {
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

export const invalidateStoreCatalog = async (
  storeId: string,
): Promise<void> => {
  await Promise.all([
    bumpGlobalCatalogVersion(),
    bumpStoreCatalogVersion(storeId),
    cacheDel(
      catalogKeys.home(),
      catalogKeys.topProducts(),
      catalogKeys.storefrontHome(storeId),
    ),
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
      catalogKeys.home(),
      catalogKeys.topProducts(),
      catalogKeys.sellerStates(),
    ),
    bumpGlobalCatalogVersion(),
    bumpStoreCatalogVersion(input.storeId),
  ]);
};

export const invalidateSellerStates = async (): Promise<void> => {
  await cacheDel(catalogKeys.sellerStates());
};

export const invalidateMarketplaceHome = async (): Promise<void> => {
  await cacheDel(
    catalogKeys.home(),
    catalogKeys.topProducts(),
    catalogKeys.sellerStates(),
  );
};
