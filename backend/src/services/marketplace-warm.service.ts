import prisma from "../db/prisma.js";
import {
  cachePipelineDel,
  cachePipelineSet,
} from "../lib/cache.js";
import { CACHE_TTL, catalogKeys } from "./catalog-cache.service.js";
import {
  getCategoryNameMap,
  getMarketplaceGroupsByIds,
  getMarketplaceProductBySlug,
  getMarketplaceProducts,
} from "./marketplace.service.js";

const DEFAULT_CONCURRENCY = 8;

export interface MarketplaceCacheWarmResult {
  eligibleGroups: number;
  groupCardsCached: number;
  slugRefsWarmed: number;
  detailsCached: number;
  failedSlugs: Array<{ slug: string; error: string }>;
  durationMs: number;
}

interface WarmOptions {
  concurrency?: number;
  onProgress?: (completed: number, total: number) => void;
}

export const warmMarketplaceCatalogCache = async (
  options: WarmOptions = {},
): Promise<MarketplaceCacheWarmResult> => {
  const startedAt = Date.now();
  const concurrency = Math.max(
    1,
    Math.floor(options.concurrency ?? DEFAULT_CONCURRENCY),
  );

  const groups = await prisma.productGroup.findMany({
    where: {
      status: "PUBLISHED",
      variants: { some: { status: "PUBLISHED" } },
    },
    select: { id: true, slug: true, storeId: true },
    orderBy: { id: "asc" },
  });

  await Promise.all([
    cachePipelineDel(groups.map((group) => catalogKeys.group(group.id))),
    cachePipelineDel(groups.map((group) => catalogKeys.detail(group.id))),
  ]);

  await cachePipelineSet(
    groups.map((group) => ({
      key: catalogKeys.groupSlug(group.slug),
      value: {
        storeId: group.storeId,
        groupId: group.id,
        slug: group.slug,
      },
      ttlSeconds: CACHE_TTL.entity,
    })),
  );

  const [groupCards] = await Promise.all([
    getMarketplaceGroupsByIds(groups.map((group) => group.id)),
    getCategoryNameMap(),
    getMarketplaceProducts(),
  ]);

  let nextIndex = 0;
  let completed = 0;
  let detailsCached = 0;
  const failedSlugs: MarketplaceCacheWarmResult["failedSlugs"] = [];

  const workerCount = Math.min(concurrency, groups.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (true) {
        const index = nextIndex;
        nextIndex += 1;
        if (index >= groups.length) return;

        const group = groups[index];
        if (!group) continue;

        try {
          const detail = await getMarketplaceProductBySlug(group.slug);
          if (!detail) {
            failedSlugs.push({
              slug: group.slug,
              error: "Product detail was not found while warming cache.",
            });
          } else {
            detailsCached += 1;
          }
        } catch (error) {
          failedSlugs.push({
            slug: group.slug,
            error:
              error instanceof Error ? error.message : String(error ?? "Unknown error"),
          });
        }

        completed += 1;
        options.onProgress?.(completed, groups.length);
      }
    }),
  );

  return {
    eligibleGroups: groups.length,
    groupCardsCached: groupCards.length,
    slugRefsWarmed: groups.length,
    detailsCached,
    failedSlugs,
    durationMs: Date.now() - startedAt,
  };
};
