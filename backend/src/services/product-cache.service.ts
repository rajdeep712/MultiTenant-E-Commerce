import prisma from "../db/prisma.js";
import { cacheDel, cachePipelineDel, cachePipelineSet, cacheMarkSoftStale } from "../lib/cache.js";
import { searchSyncQueue, type SearchSyncJobData } from "../queues/searchSync.queue.js";
import {
  CACHE_TTL,
  catalogKeys,
  catalogTags,
} from "./catalog-cache.service.js";
import {
  buildStorefrontProductDto,
  computeMarketplaceProductBySlug,
  loadMarketplaceGroupDtoById,
} from "./marketplace.service.js";
import { revalidateCatalogTags } from "./revalidate.service.js";
import {
  deleteProductFromSearch,
  syncProductToSearch,
  syncProductsBatchToSearch,
} from "./search-sync.service.js";

interface ProductCacheContext {
  groupId: string;
  storeId: string | null;
  storeSlug: string | null;
  slug: string | null;
  published: boolean;
}

const CACHE_CONTEXT_CHUNK_SIZE = 20;

const chunk = <T,>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
};

const getProductCacheContext = async (
  groupId: string,
  oldSlug?: string,
): Promise<ProductCacheContext> => {
  const meta = await prisma.productGroup.findUnique({
    where: { id: groupId },
    select: {
      id: true,
      storeId: true,
      slug: true,
      status: true,
      store: { select: { slug: true } },
    },
  });

  if (!meta) {
    await cachePipelineDel([
      catalogKeys.group(groupId),
      catalogKeys.detail(groupId),
      catalogKeys.topReviews(groupId),
      ...(oldSlug ? [catalogKeys.groupSlug(oldSlug)] : []),
    ]);
    return {
      groupId,
      storeId: null,
      storeSlug: null,
      slug: oldSlug ?? null,
      published: false,
    };
  }

  const publishedVariants =
    meta.status === "PUBLISHED"
      ? await prisma.productVariant.count({
          where: { productGroupId: groupId, status: "PUBLISHED" },
        })
      : 0;

  const published = meta.status === "PUBLISHED" && publishedVariants > 0;
  if (published) {
    const [groupDto, detailDto, storefrontProduct] = await Promise.all([
      loadMarketplaceGroupDtoById(groupId),
      computeMarketplaceProductBySlug(meta.slug),
      buildStorefrontProductDto(meta.storeId, groupId),
    ]);

    const deleteKeys: string[] = [
      catalogKeys.storefrontDetail(meta.storeId, groupId),
    ];
    const entries: {
      key: string;
      value: unknown;
      ttlSeconds: number;
    }[] = [];

    if (groupDto) {
      entries.push({
        key: catalogKeys.group(groupId),
        value: groupDto,
        ttlSeconds: CACHE_TTL.entity,
      });
    } else {
      deleteKeys.push(catalogKeys.group(groupId));
    }

    if (detailDto) {
      entries.push({
        key: catalogKeys.detail(groupId),
        value: detailDto,
        ttlSeconds: CACHE_TTL.entity,
      });
    } else {
      deleteKeys.push(catalogKeys.detail(groupId));
    }

    if (storefrontProduct) {
      entries.push({
        key: catalogKeys.storefrontProduct(meta.storeId, groupId),
        value: storefrontProduct,
        ttlSeconds: CACHE_TTL.entity,
      });
    } else {
      deleteKeys.push(catalogKeys.storefrontProduct(meta.storeId, groupId));
    }

    if (groupDto || detailDto) {
      entries.push({
        key: catalogKeys.groupSlug(meta.slug),
        value: {
          storeId: meta.storeId,
          groupId,
          slug: meta.slug,
        },
        ttlSeconds: CACHE_TTL.entity,
      });
    } else {
      deleteKeys.push(catalogKeys.groupSlug(meta.slug));
    }

    if (oldSlug && oldSlug !== meta.slug) {
      deleteKeys.push(catalogKeys.groupSlug(oldSlug));
    }

    await cachePipelineSet(entries);
    if (deleteKeys.length > 0) await cachePipelineDel(deleteKeys);

    return {
      groupId,
      storeId: meta.storeId,
      storeSlug: meta.store.slug,
      slug: meta.slug,
      published: true,
    };
  }

  await cachePipelineDel([
    catalogKeys.group(groupId),
    catalogKeys.detail(groupId),
    catalogKeys.topReviews(groupId),
    catalogKeys.storefrontProduct(meta.storeId, groupId),
    catalogKeys.storefrontDetail(meta.storeId, groupId),
    catalogKeys.groupSlug(meta.slug),
    ...(oldSlug && oldSlug !== meta.slug
      ? [catalogKeys.groupSlug(oldSlug)]
      : []),
  ]);

  return {
    groupId,
    storeId: meta.storeId,
    storeSlug: meta.store.slug,
    slug: meta.slug,
    published: false,
  };
};

const markAggregatesStale = async (
  storeIds: Array<string | null | undefined>,
): Promise<void> => {
  const uniqueStoreIds = [
    ...new Set(storeIds.filter((id): id is string => Boolean(id))),
  ];
  await Promise.all([
    cacheMarkSoftStale(catalogKeys.home()),
    cacheMarkSoftStale(catalogKeys.topProducts()),
    cacheMarkSoftStale(catalogKeys.sellerStates()),
    cacheDel(catalogKeys.marketplaceFeedPage("first")),
    ...uniqueStoreIds.flatMap((storeId) => [
      cacheDel(catalogKeys.storefrontHome(storeId)),
      cacheDel(catalogKeys.storefrontIds(storeId)),
    ]),
  ]);
};

const enqueueSearchSync = async (
  name: string,
  data: SearchSyncJobData,
): Promise<void> => {
  try {
    await searchSyncQueue.add(name, data);
  } catch (error) {
    console.error("Failed to enqueue search sync job:", error);
  }
};

const finalizeSingleProduct = async (
  context: ProductCacheContext,
  options: { oldSlug?: string; syncSearch?: boolean },
): Promise<void> => {
  await markAggregatesStale([context.storeId]);

  if (options.syncSearch !== false) {
    try {
      if (context.published) await syncProductToSearch(context.groupId);
      else await deleteProductFromSearch(context.groupId);
    } catch (error) {
      console.error("Search sync failed, queueing retry:", error);
      await enqueueSearchSync(
        context.published ? "SYNC_PRODUCT" : "DELETE_PRODUCT",
        context.published
          ? { type: "SYNC_PRODUCT", groupId: context.groupId }
          : { type: "DELETE_PRODUCT", groupId: context.groupId },
      );
    }
  }

  const tags: string[] = [
    catalogTags.products(),
    catalogTags.home(),
  ];
  if (context.slug) tags.push(catalogTags.product(context.slug));
  if (options.oldSlug && options.oldSlug !== context.slug) {
    tags.push(catalogTags.product(options.oldSlug));
  }
  if (context.storeSlug) {
    tags.push(catalogTags.store(context.storeSlug));
    tags.push(catalogTags.storeProducts(context.storeSlug));
  }
  revalidateCatalogTags(tags);
};

export const syncProductCacheAndSearch = async (
  groupId: string,
  options: { oldSlug?: string; syncSearch?: boolean } = {},
): Promise<void> => {
  const context = await getProductCacheContext(groupId, options.oldSlug);
  await finalizeSingleProduct(context, options);
};

const loadProductCacheContexts = async (
  uniqueIds: string[],
): Promise<ProductCacheContext[]> => {
  const contexts: ProductCacheContext[] = [];
  for (const batch of chunk(uniqueIds, CACHE_CONTEXT_CHUNK_SIZE)) {
    const batchContexts = await Promise.all(
      batch.map((groupId) => getProductCacheContext(groupId)),
    );
    contexts.push(...batchContexts);
  }
  return contexts;
};

const syncProductSearchBatch = async (uniqueIds: string[]): Promise<void> => {
  try {
    await syncProductsBatchToSearch(uniqueIds);
  } catch (error) {
    console.error("Batch search sync failed, queueing retry:", error);
    await enqueueSearchSync("SYNC_PRODUCTS_BATCH", {
      type: "SYNC_PRODUCTS_BATCH",
      groupIds: uniqueIds,
    });
  }
};

const finalizeProductBatch = async (
  contexts: ProductCacheContext[],
  uniqueIds: string[],
): Promise<void> => {
  await syncProductSearchBatch(uniqueIds);
  await markAggregatesStale(contexts.map((context) => context.storeId));

  const tags: string[] = [catalogTags.products(), catalogTags.home()];
  for (const context of contexts) {
    if (context.slug) tags.push(catalogTags.product(context.slug));
    if (context.storeSlug) {
      tags.push(catalogTags.store(context.storeSlug));
      tags.push(catalogTags.storeProducts(context.storeSlug));
    }
  }
  revalidateCatalogTags(tags);
};

export const refreshProductStockCaches = async (
  groupIds: string[],
): Promise<void> => {
  const uniqueIds = [...new Set(groupIds.filter(Boolean))];
  if (uniqueIds.length === 0) return;

  const contexts = await loadProductCacheContexts(uniqueIds);
  await finalizeProductBatch(contexts, uniqueIds);
};

export const syncOwnerStoresVerification = async (
  userId: string,
): Promise<void> => {
  const groups = await prisma.productGroup.findMany({
    where: {
      status: "PUBLISHED",
      store: { ownerId: userId },
    },
    select: { id: true },
  });
  if (groups.length === 0) return;
  await syncProductCacheBatch(groups.map((group) => group.id));
};

export const syncProductCacheBatch = async (
  groupIds: string[],
): Promise<void> => {
  const uniqueIds = [...new Set(groupIds.filter(Boolean))];
  if (uniqueIds.length === 0) return;

  const contexts = await loadProductCacheContexts(uniqueIds);
  await finalizeProductBatch(contexts, uniqueIds);
};
