import prisma from "../db/prisma.js";
import { CATEGORY_LEAF_SLUGS, CATEGORY_LEAF_SLUG_SET, CATEGORY_TAXONOMY } from "../config/categoryTaxonomy.js";
import { cacheKey, cacheRedis, cacheSoftGetOrRevalidate } from "../lib/cache.js";
import { CACHE_TTL, catalogKeys } from "./catalog-cache.service.js";

export type CategoryAudience = "guest" | "authenticated";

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
  audience: CategoryAudience;
  parents: MarketplaceCategoryParent[];
  leaves: MarketplaceCategoryLeaf[];
}

interface CategoryCountRow {
  slug: string;
  product_count: number;
}

const clickCountsKey = (audience: CategoryAudience): string =>
  cacheKey("category-clicks", audience);

const getCategoryProductCounts = async (): Promise<Record<string, number>> => {
  const rows = await prisma.$queryRaw<CategoryCountRow[]>`
    SELECT c.slug, COUNT(pg.id)::int AS product_count
    FROM "Category" c
    JOIN "ProductGroup" pg ON pg."categoryId" = c.id AND pg.status = 'PUBLISHED'
    JOIN "Store" s ON s.id = pg."storeId" AND s."isActive" = true
    WHERE c.type = 'LEAF'
    GROUP BY c.slug
  `;
  return Object.fromEntries(rows.map((row) => [row.slug, Number(row.product_count) || 0]));
};

const getCachedCategoryProductCounts = async (): Promise<Record<string, number>> =>
  cacheSoftGetOrRevalidate(catalogKeys.categoryTaxonomy(), getCategoryProductCounts, {
    freshSeconds: CACHE_TTL.aggregateFresh,
    physicalTtlSeconds: CACHE_TTL.aggregate,
  });

const ensureClickSetSeeded = async (
  key: string,
): Promise<void> => {
  if (!cacheRedis) return;
  const args: Array<string | number> = ["NX"];
  for (const slug of CATEGORY_LEAF_SLUGS) {
    args.push(0, slug);
  }
  await cacheRedis.zadd(key, ...args);
};

const getCategoryClickCounts = async (
  audience: CategoryAudience,
): Promise<Map<string, number>> => {
  const counts = new Map<string, number>();
  if (!cacheRedis) return counts;

  const key = clickCountsKey(audience);
  try {
    await ensureClickSetSeeded(key);
    const raw = await cacheRedis.zrevrange(key, 0, -1, "WITHSCORES");
    for (let index = 0; index + 1 < raw.length; index += 2) {
      const slug = raw[index];
      const score = Number(raw[index + 1]);
      if (slug && Number.isFinite(score)) counts.set(slug, score);
    }
  } catch {
    return new Map();
  }
  return counts;
};

export const getMarketplaceCategoryNavigation = async (
  audience: CategoryAudience,
): Promise<MarketplaceCategoryNavigation> => {
  const [productCounts, clickCounts] = await Promise.all([
    getCachedCategoryProductCounts(),
    getCategoryClickCounts(audience),
  ]);

  const canonicalLeaves: MarketplaceCategoryLeaf[] = [];
  const parents: MarketplaceCategoryParent[] = CATEGORY_TAXONOMY.map((parent) => {
    const leaves = parent.leaves.map((item) => {
      const leaf: MarketplaceCategoryLeaf = {
        name: item.name,
        slug: item.slug,
        parentSlug: parent.slug,
        parentName: parent.name,
        productCount: productCounts[item.slug] ?? 0,
        clickCount: clickCounts.get(item.slug) ?? 0,
      };
      canonicalLeaves.push(leaf);
      return leaf;
    });

    return {
      name: parent.name,
      slug: parent.slug,
      productCount: leaves.reduce((sum, item) => sum + item.productCount, 0),
      leafCount: leaves.length,
      leaves,
    };
  });

  const leaves = [...canonicalLeaves]
    .map((leaf, index) => ({ leaf, index }))
    .sort(
      (a, b) =>
        b.leaf.clickCount - a.leaf.clickCount || a.index - b.index,
    )
    .map((entry) => entry.leaf);

  return { audience, parents, leaves };
};

export const recordMarketplaceCategoryClick = async (
  slug: string,
  audience: CategoryAudience,
): Promise<{ slug: string; audience: CategoryAudience; clickCount: number | null }> => {
  if (!CATEGORY_LEAF_SLUG_SET.has(slug)) {
    throw new Error("CATEGORY_NOT_CLICKABLE");
  }
  if (!cacheRedis) {
    return { slug, audience, clickCount: null };
  }

  try {
    const clickCount = Number(
      await cacheRedis.zincrby(clickCountsKey(audience), 1, slug),
    );
    await ensureClickSetSeeded(clickCountsKey(audience));
    return {
      slug,
      audience,
      clickCount: Number.isFinite(clickCount) ? clickCount : null,
    };
  } catch {
    return { slug, audience, clickCount: null };
  }
};
