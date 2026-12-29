import type { DocumentSchema, SearchResponse, SearchResponseHit } from "typesense";
import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";
import {
  SEARCH_CACHE_EPOCH_KEY,
  cacheGetJson,
  cacheGetNumber,
  cacheMGetJson,
  cachePipelineSet,
  cacheSetJson,
  cacheSoftGetOrRevalidate,
} from "../lib/cache.js";
import {
  PRODUCTS_COLLECTION,
  STORES_COLLECTION,
  typesenseClient,
} from "../lib/typesense.js";
import { CACHE_TTL, catalogKeys } from "./catalog-cache.service.js";
import {
  buildFallbackSearchTokens,
  expandSearchTerms,
  normalizeSearchText,
} from "./search/searchContent.js";
import {
  CATEGORY_PARENT_BY_LEAF_SLUG,
  CATEGORY_TAXONOMY,
  getLeafSlugsForCategorySlug,
} from "../config/categoryTaxonomy.js";
import { embedQueryText } from "./search/embedding.service.js";
import { effectiveSizePrices } from "../utils/sizePricing.js";
import { publicStoreRating } from "./storeRating.service.js";

const DEFAULT_LIMIT = 16;
const MAX_LIMIT = 48;
const SUGGEST_DEFAULT_LIMIT = 8;
const SUGGEST_MAX_LIMIT = 12;

const toHttps = (url: string | null | undefined): string | null =>
  url ? url.replace(/^http:\/\//, "https://") : null;

const round2 = (n: number): number => Math.round(n * 100) / 100;

const uniqueTags = (tags: string[] | null | undefined): string[] =>
  Array.from(
    new Set((tags ?? []).map((tag) => tag.trim()).filter(Boolean)),
  );

const discountPercent = (actual: number, selling: number): number =>
  actual > selling && actual > 0
    ? Math.round(((actual - selling) / actual) * 100)
    : 0;

interface CatalogSizeInventory {
  sku: string;
  sizeLabel: string;
  availableQuantity: number;
  variantStatus: string;
  sellingPrice?: unknown;
  actualPrice?: unknown;
}

const mapCatalogVariantSizes = (
  variant: { sellingPrice: unknown; actualPrice: unknown },
  entries: CatalogSizeInventory[] | null | undefined,
) =>
  (entries ?? []).map((entry) => {
    const prices = effectiveSizePrices(variant, entry);
    return {
      sku: entry.sku,
      label: entry.sizeLabel,
      quantity: Math.max(0, entry.availableQuantity),
      variantStatus: entry.availableQuantity > 0 ? entry.variantStatus : "OUT_OF_STOCK",
      sellingPrice: prices.sellingPrice,
      actualPrice: prices.actualPrice,
    };
  });

const displayVariantPrices = (
  variant: { sellingPrice: unknown; actualPrice: unknown },
  entries: CatalogSizeInventory[] | null | undefined,
): { sellingPrice: number; actualPrice: number } => {
  if (!entries || entries.length === 0) return effectiveSizePrices(variant);
  let best = effectiveSizePrices(variant, entries[0]);
  for (let index = 1; index < entries.length; index += 1) {
    const candidate = effectiveSizePrices(variant, entries[index]);
    if (candidate.sellingPrice < best.sellingPrice) best = candidate;
  }
  return best;
};

export type MarketplaceSearchSort =
  | "relevance"
  | "popularity"
  | "price-asc"
  | "price-desc"
  | "newest";

export const MARKETPLACE_SEARCH_SORTS: MarketplaceSearchSort[] = [
  "relevance",
  "popularity",
  "price-asc",
  "price-desc",
  "newest",
];

const SEARCH_SORT_MAP: Record<MarketplaceSearchSort, string> = {
  relevance: "_text_match:desc,orderCount:desc",
  popularity: "orderCount:desc,rating:desc",
  "price-asc": "minPrice:asc",
  "price-desc": "maxPrice:desc",
  newest: "createdAt:desc",
};

const PRODUCT_QUERY_FIELDS =
  "title,brand,categoryName,tags,searchKeywords,variantText,variantValues,skus";
const PRODUCT_QUERY_WEIGHTS = "6,3,3,3,4,3,2,1";
const SUGGEST_QUERY_FIELDS =
  "title,brand,categoryName,tags,searchKeywords,variantText,variantValues";
const SUGGEST_QUERY_WEIGHTS = "6,3,3,3,4,2,2";

const getSearchEpoch = async (): Promise<number> =>
  (await cacheGetNumber(SEARCH_CACHE_EPOCH_KEY)) ?? 0;

const getHybridAlpha = (): number => {
  const parsed = Number(process.env.EMBEDDING_VECTOR_ALPHA ?? 0.35);
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, 0), 1) : 0.35;
};

const getHybridDistanceThreshold = (): number => {
  const parsed = Number(process.env.EMBEDDING_DISTANCE_THRESHOLD ?? 0.34);
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, 0), 2) : 0.34;
};

const buildHybridVectorQuery = (vector: number[], k: number): string => {
  const serialized = vector
    .map((value) => Number(value.toFixed(6)))
    .join(",");
  return `embedding:([${serialized}], k: ${k}, alpha: ${getHybridAlpha()}, distance_threshold: ${getHybridDistanceThreshold()})`;
};

interface FeedCursor {
  createdAt: string;
  id: string;
}

const encodeFeedCursor = (createdAt: Date, id: string): string =>
  Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
  ).toString("base64url");

const decodeFeedCursor = (raw?: string): FeedCursor | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8"),
    ) as Partial<FeedCursor>;
    if (
      typeof parsed.createdAt === "string" &&
      !Number.isNaN(new Date(parsed.createdAt).getTime()) &&
      typeof parsed.id === "string"
    ) {
      return { createdAt: parsed.createdAt, id: parsed.id };
    }
    return null;
  } catch {
    return null;
  }
};

const encodeSearchCursor = (page: number): string =>
  Buffer.from(JSON.stringify({ page })).toString("base64url");

const decodeSearchCursor = (raw?: string): number => {
  if (!raw) return 1;
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8"),
    ) as { page?: number };
    const page = Math.floor(Number(parsed.page));
    return Number.isFinite(page) && page > 0 ? page : 1;
  } catch {
    return 1;
  }
};

export interface MarketplaceProductParams {
  cursor?: string;
  limit?: string | number;
  category?: string;
}

interface VariantRow {
  id: string;
  sku: string;
  name: string;
  variantValue: string | null;
  actualPrice: unknown;
  sellingPrice: unknown;
  returnPeriodDays: number;
  variantStatus: string;
  inventory: { availableQuantity: number } | null;
  sizeInventories?: CatalogSizeInventory[];
  images: { url: string; isCover: boolean }[];
}

const storeRatingSnapshotSelect = {
  score: true,
  displayState: true,
  verifiedReviewCount: true,
  acceptedOrderCount: true,
  manualCancelCount: true,
  nonAcceptanceCount: true,
} satisfies Prisma.StoreRatingSnapshotSelect;

type StoreRatingSnapshotRow = Prisma.StoreRatingSnapshotGetPayload<{
  select: typeof storeRatingSnapshotSelect;
}>;

interface GroupRow {
  id: string;
  title: string;
  slug: string;
  brand: string;
  tags: string[];
  createdAt: Date;
  averageRating: number;
  totalReviews: number;
  category: { name: string; slug: string };
  store: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
    banner: string | null;
    owner: { isVerified: boolean };
    ratingSnapshot: StoreRatingSnapshotRow | null;
  };
  variants: VariantRow[];
}

interface RatingInfo {
  avg: number;
  count: number;
}

const coverImage = (images: VariantRow["images"]): string | null => {
  const cover = images.find((i) => i.isCover) ?? images[0];
  return toHttps(cover?.url);
};

const mapVariant = (v: VariantRow) => {
  const prices = displayVariantPrices(v, v.sizeInventories);
  const actual = prices.actualPrice;
  const selling = prices.sellingPrice;
  return {
    variantId: v.id,
    sku: v.sku,
    name: v.name,
    variantValue: v.variantValue,
    sellingPrice: round2(selling),
    actualPrice: round2(actual),
    discountPercent: discountPercent(actual, selling),
    returnPeriodDays: v.returnPeriodDays,
    image: coverImage(v.images),
    variantStatus: v.inventory?.availableQuantity ? v.variantStatus : "OUT_OF_STOCK",
    quantity: v.inventory?.availableQuantity ?? 0,
    sizes: mapCatalogVariantSizes(v, v.sizeInventories),
  };
};

const mapGroup = (g: GroupRow, rating?: RatingInfo) => ({
  groupId: g.id,
  title: g.title,
  slug: g.slug,
  brand: g.brand,
  tags: uniqueTags(g.tags),
  createdAt: g.createdAt.toISOString(),
  category: { name: g.category.name, slug: g.category.slug },
  store: {
    id: g.store.id,
    name: g.store.name,
    slug: g.store.slug,
    logo: toHttps(g.store.logo),
    banner: toHttps(g.store.banner),
    verified: g.store.owner?.isVerified ?? false,
    ...publicStoreRating(g.store.ratingSnapshot),
  },
  rating: round2(rating?.avg ?? g.averageRating ?? 0),
  totalReviews: rating?.count ?? g.totalReviews ?? 0,
  variants: g.variants.map(mapVariant),
});

async function ratingMap(ids: string[]): Promise<Map<string, RatingInfo>> {
  const map = new Map<string, RatingInfo>();
  if (ids.length === 0) return map;

  const agg = await prisma.productReview.groupBy({
    by: ["productGroupId"],
    where: { productGroupId: { in: ids } },
    _avg: { rating: true },
    _count: { _all: true },
  });

  for (const row of agg) {
    map.set(row.productGroupId, {
      avg: row._avg.rating ?? 0,
      count: row._count._all,
    });
  }
  return map;
}
export interface MarketplaceFeedPage {
  groups: MarketplaceGroupDto[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
}

const queryMarketplaceFeedPage = async (
  cursor: FeedCursor | null,
  limit: number,
  categorySlugs: string[] | null = null,
): Promise<MarketplaceFeedPage> => {
  const baseWhere: Prisma.ProductGroupWhereInput = {
    status: "PUBLISHED",
    variants: { some: { status: "PUBLISHED" } },
    ...(categorySlugs ? { category: { slug: { in: categorySlugs } } } : {}),
  };
  const where: Prisma.ProductGroupWhereInput = { ...baseWhere };

  if (cursor) {
    const createdAt = new Date(cursor.createdAt);
    where.OR = [
      { createdAt: { lt: createdAt } },
      { createdAt, id: { lt: cursor.id } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.productGroup.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      select: { id: true, createdAt: true },
    }),
    prisma.productGroup.count({ where: baseWhere }),
  ]);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const groups = await getMarketplaceGroupsByIds(pageRows.map((row) => row.id));
  const last = pageRows[pageRows.length - 1];

  return {
    groups,
    nextCursor:
      hasMore && last ? encodeFeedCursor(last.createdAt, last.id) : null,
    hasMore,
    total,
  };
};

export const getMarketplaceProducts = async (
  params: MarketplaceProductParams = {},
): Promise<MarketplaceFeedPage> => {
  const limit = Math.min(
    Math.max(Number(params.limit) || DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  );
  const cursor = decodeFeedCursor(params.cursor);
  const category =
    typeof params.category === "string" ? params.category.trim() : "";
  const categorySlugs = category ? getLeafSlugsForCategorySlug(category) : null;

  if (categorySlugs && categorySlugs.length === 0) {
    return { groups: [], nextCursor: null, hasMore: false, total: 0 };
  }

  const categoryKey = category ? `category:${category}` : null;

  if (!cursor) {
    const key = catalogKeys.marketplaceFeedPage(
      [
        limit === DEFAULT_LIMIT ? "first" : `first:${limit}`,
        ...(categoryKey ? [categoryKey] : []),
      ].join(":"),
    );
    return cacheSoftGetOrRevalidate(
      key,
      () => queryMarketplaceFeedPage(null, limit, categorySlugs),
      {
        freshSeconds: CACHE_TTL.aggregateFresh,
        physicalTtlSeconds: CACHE_TTL.aggregate,
      },
    );
  }

  const key = catalogKeys.marketplaceFeedPage(
    `cursor:${limit}:${categoryKey ? `${categoryKey}:` : ""}${cursor.createdAt}:${cursor.id}`,
  );
  return cacheSoftGetOrRevalidate(
    key,
    () => queryMarketplaceFeedPage(cursor, limit, categorySlugs),
    {
      freshSeconds: 120,
      physicalTtlSeconds: CACHE_TTL.aggregate,
    },
  );
};

const marketplaceGroupInclude = Prisma.validator<Prisma.ProductGroupInclude>()({
  category: { select: { name: true, slug: true } },
  store: {
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      banner: true,
      owner: { select: { isVerified: true } },
      ratingSnapshot: { select: storeRatingSnapshotSelect },
    },
  },
  variants: {
    where: { status: "PUBLISHED" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: {
      inventory: { select: { availableQuantity: true } },
      sizeInventories: {
        orderBy: [{ sortOrder: "asc" }, { sizeLabel: "asc" }],
        select: {
          sku: true,
          sizeLabel: true,
          availableQuantity: true,
          variantStatus: true,
          sellingPrice: true,
          actualPrice: true,
        },
      },
      images: {
        orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
        select: { url: true, isCover: true },
      },
    },
  },
});

export type MarketplaceGroupDto = ReturnType<typeof mapGroup>;

const loadMarketplaceGroups = async (
  ids: string[],
): Promise<MarketplaceGroupDto[]> => {
  if (ids.length === 0) return [];

  const groupRows = await prisma.productGroup.findMany({
    where: {
      id: { in: ids },
      status: "PUBLISHED",
      variants: { some: { status: "PUBLISHED" } },
    },
    include: marketplaceGroupInclude,
  });

  const ratings = await ratingMap(groupRows.map((row) => row.id));
  return groupRows.map((row) => mapGroup(row, ratings.get(row.id)));
};

export const loadMarketplaceGroupDtoById = async (
  groupId: string,
): Promise<MarketplaceGroupDto | null> =>
  (await loadMarketplaceGroups([groupId]))[0] ?? null;

export const getMarketplaceGroupsByIds = async (
  ids: string[],
): Promise<MarketplaceGroupDto[]> => {
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) return [];

  const groupValues = await cacheMGetJson<MarketplaceGroupDto>(
    uniqueIds.map((id) => catalogKeys.group(id)),
  );

  const valueById = new Map<string, MarketplaceGroupDto>();
  const missingIds: string[] = [];
  uniqueIds.forEach((id, index) => {
    const value = groupValues[index];
    if (value) valueById.set(id, value);
    else missingIds.push(id);
  });

  if (missingIds.length > 0) {
    const loaded = await loadMarketplaceGroups(missingIds);
    for (const group of loaded) valueById.set(group.groupId, group);
    await cachePipelineSet(
      loaded.map((group) => ({
        key: catalogKeys.group(group.groupId),
        value: group,
        ttlSeconds: CACHE_TTL.entity,
      })),
    );
  }

  return uniqueIds
    .map((id) => valueById.get(id))
    .filter((group): group is MarketplaceGroupDto => Boolean(group));
};

interface ProductSearchDocument {
  id: string;
  slug: string;
  title: string;
  brand: string;
  categoryName: string;
  categorySlug: string;
  storeId: string;
  [key: string]: unknown;
}

interface StoreSearchDocument {
  id: string;
  slug: string;
  name: string;
  isActive: boolean;
  [key: string]: unknown;
}

export interface MarketplaceSearchParams {
  q: string;
  exact?: boolean;
  cursor?: string;
  limit?: string | number;
  category?: string;
  brands?: string[] | string;
  minPrice?: number | string;
  maxPrice?: number | string;
  rating?: number | string;
  sale?: boolean | string;
  verified?: boolean | string;
  sort?: MarketplaceSearchSort;
}

export interface MarketplaceSearchResponse {
  groups: MarketplaceGroupDto[];
  facets: {
    brands: { name: string; count: number }[];
    categories: { slug: string; name: string; count: number }[];
    priceRange: { min: number; max: number };
  };
  query: string;
  originalQuery: string;
  wasCorrected: boolean;
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
  sort: MarketplaceSearchSort;
}

const toFiniteNumber = (value: unknown): number | null => {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const toBoolean = (value: unknown): boolean =>
  value === true || value === "true" || value === "1" || value === 1;

const escapeFilterValue = (value: string): string =>
  value.replace(/\\/g, "\\\\").replace(/`/g, "\\`");

const flattenTokens = (value: unknown): string[] => {
  if (typeof value === "string") return value ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(flattenTokens);
  return [];
};

const buildSearchFilter = (
  params: MarketplaceSearchParams,
  options: { includePrice?: boolean } = {},
): string => {
  const filters: string[] = [];

  if (params.category) {
    const leafSlugs = getLeafSlugsForCategorySlug(params.category);
    if (leafSlugs.length > 1) {
      filters.push(
        `categorySlug:=[${leafSlugs
          .map((slug) => `\`${escapeFilterValue(slug)}\``)
          .join(",")}]`,
      );
    } else {
      filters.push(`categorySlug:=\`${escapeFilterValue(params.category)}\``);
    }
  }

  const brands = Array.isArray(params.brands)
    ? params.brands.filter(Boolean)
    : typeof params.brands === "string"
      ? params.brands
          .split(",")
          .map((brand) => brand.trim())
          .filter(Boolean)
      : [];

  if (brands.length > 0) {
    filters.push(
      `brand:=[${brands.map((brand) => `\`${escapeFilterValue(brand)}\``).join(",")}]`,
    );
  }

  if (options.includePrice !== false) {
    const minPrice = toFiniteNumber(params.minPrice);
    const maxPrice = toFiniteNumber(params.maxPrice);
    if (minPrice !== null || maxPrice !== null) {
      const clauses: string[] = [];
      if (minPrice !== null) clauses.push(`maxPrice:>=${minPrice}`);
      if (maxPrice !== null) clauses.push(`minPrice:<=${maxPrice}`);
      filters.push(clauses.join(" && "));
    }
  }

  const rating = toFiniteNumber(params.rating);
  if (rating !== null && rating > 0) {
    filters.push(`rating:>=${rating}`);
  }
  if (toBoolean(params.sale)) {
    filters.push("maxDiscount:>0");
  }
  if (toBoolean(params.verified)) {
    filters.push("storeVerified:=true");
  }

  return filters.join(" && ");
};

const assertTypesenseResult = <T extends DocumentSchema>(
  result: SearchResponse<T> | undefined,
): SearchResponse<T> => {
  if (!result || typeof result.found !== "number") {
    const errorResult = result as { error?: string } | undefined;
    throw new Error(
      errorResult?.error ?? "Typesense returned an invalid search result",
    );
  }
  return result;
};

const MIN_PREFIX_COMPLETION_LENGTH = 5;
const MAX_PREFIX_COMPLETION_GAP = 2;

const tokenizeWords = (value: string): string[] =>
  value.match(/[\p{L}\p{N}]+/gu) ?? [];

const expandMatchedToken = (
  token: string,
  documentWords: string[],
): string => {
  const normalizedToken = token.toLowerCase();
  if (!normalizedToken) return token;

  const exactWord = documentWords.find(
    (word) => word.toLowerCase() === normalizedToken,
  );
  if (exactWord) return exactWord;

  if (normalizedToken.length < MIN_PREFIX_COMPLETION_LENGTH) return token;

  const completions = documentWords
    .filter((word) => {
      const normalizedWord = word.toLowerCase();
      const gap = normalizedWord.length - normalizedToken.length;
      return (
        gap > 0 &&
        gap <= MAX_PREFIX_COMPLETION_GAP &&
        normalizedWord.startsWith(normalizedToken)
      );
    })
    .sort((left, right) => left.length - right.length);

  return completions[0] ?? token;
};

const extractCorrectedQuery = (
  hit: SearchResponseHit<ProductSearchDocument> | undefined,
): string | null => {
  if (!hit) return null;
  const highlight = hit.highlight as
    | Record<string, { matched_tokens?: unknown }>
    | undefined;
  const merged: string[] = [];
  const seen = new Set<string>();

  for (const field of ["title", "brand", "categoryName", "tags"]) {
    const tokens = flattenTokens(highlight?.[field]?.matched_tokens);
    if (tokens.length === 0) continue;

    const documentWords = flattenTokens(hit.document?.[field]).flatMap(
      tokenizeWords,
    );
    for (const token of tokens) {
      const key = token.toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(expandMatchedToken(token, documentWords));
    }
  }

  return merged.length > 0 ? merged.join(" ") : null;
};

interface SuggestionProduct {
  title: string;
  brand: string;
  categoryName: string;
}

interface SuggestionStore {
  slug: string;
  name: string;
}

const buildSuggestionResponse = (
  products: SuggestionProduct[],
  stores: SuggestionStore[],
  query: string,
  limit: number,
) => {
  const seen = new Set<string>();
  const suggestions: { label: string; query: string; category?: string }[] =
    [];

  const addSuggestion = (label: string, queryText: string, category?: string) => {
    const key = `${label.toLowerCase()}|${queryText.toLowerCase()}`;
    if (!label || suggestions.length >= limit || seen.has(key)) return;
    seen.add(key);
    suggestions.push({ label, query: queryText, ...(category ? { category } : {}) });
  };

  for (const product of products) {
    addSuggestion(product.title, product.title, product.categoryName);
    addSuggestion(product.brand, product.brand);
    addSuggestion(product.categoryName, product.categoryName);
  }
  if (suggestions.length < limit) {
    addSuggestion(query, query);
  }

  return { suggestions, stores };
};

const computeMarketplaceSearchSuggestionsFromPostgres = async (
  query: string,
  limit: number,
) => {
  const tokens = buildFallbackSearchTokens(query).slice(0, 8);
  const productConditions: Prisma.ProductGroupWhereInput[] =
    tokens.length > 0
      ? tokens.flatMap((token) => [
          { title: { contains: token, mode: "insensitive" as const } },
          { brand: { contains: token, mode: "insensitive" as const } },
          {
            category: {
              name: { contains: token, mode: "insensitive" as const },
            },
          },
          { searchKeywords: { has: token } },
        ])
      : [
          { title: { contains: query, mode: "insensitive" } },
          { brand: { contains: query, mode: "insensitive" } },
          { category: { name: { contains: query, mode: "insensitive" } } },
        ];

  const [products, stores] = await Promise.all([
    prisma.productGroup.findMany({
      where: {
        status: "PUBLISHED",
        variants: { some: { status: "PUBLISHED" } },
        store: { isActive: true },
        OR: productConditions,
      },
      orderBy: [{ totalReviews: "desc" }, { createdAt: "desc" }],
      take: Math.max(12, limit * 2),
      select: {
        title: true,
        brand: true,
        category: { select: { name: true } },
      },
    }),
    prisma.store.findMany({
      where: {
        isActive: true,
        name: { contains: query, mode: "insensitive" },
      },
      orderBy: { name: "asc" },
      take: 3,
      select: { slug: true, name: true },
    }),
  ]);

  return buildSuggestionResponse(
    products.map((product) => ({
      title: product.title,
      brand: product.brand,
      categoryName: product.category.name,
    })),
    stores,
    query,
    limit,
  );
};

const computeMarketplaceSearchSuggestions = async (
  query: string,
  limit: number,
) => {
  try {
    const results = (await typesenseClient.multiSearch.perform({
      searches: [
        {
          collection: PRODUCTS_COLLECTION,
          q: query,
          query_by: SUGGEST_QUERY_FIELDS,
          query_by_weights: SUGGEST_QUERY_WEIGHTS,
          num_typos: 2,
          prefix: true,
          per_page: Math.max(12, limit * 2),
          include_fields: "title,brand,categoryName,categorySlug",
        },
        {
          collection: STORES_COLLECTION,
          q: query,
          query_by: "name",
          filter_by: "isActive:=true",
          num_typos: 2,
          prefix: true,
          per_page: 3,
          include_fields: "slug,name",
        },
      ],
    })) as {
      results: [
        SearchResponse<ProductSearchDocument>,
        SearchResponse<StoreSearchDocument>,
      ];
    };

    const productHits = assertTypesenseResult(results.results[0]).hits ?? [];
    const storeHits = assertTypesenseResult(results.results[1]).hits ?? [];

    return buildSuggestionResponse(
      productHits.map((hit) => ({
        title: hit.document.title,
        brand: hit.document.brand,
        categoryName: hit.document.categoryName,
      })),
      storeHits.map((hit) => ({
        slug: hit.document.slug,
        name: hit.document.name,
      })),
      query,
      limit,
    );
  } catch (error) {
    console.error(
      "Typesense suggestions unavailable, falling back to Postgres:",
      error,
    );
    return computeMarketplaceSearchSuggestionsFromPostgres(query, limit);
  }
};

export const getMarketplaceSearchSuggestions = async (
  q: string,
  limitRaw?: string | number,
) => {
  const query = q.trim();
  const limit = Math.min(
    Math.max(Number(limitRaw) || SUGGEST_DEFAULT_LIMIT, 1),
    SUGGEST_MAX_LIMIT,
  );
  if (query.length < 2) return { suggestions: [], stores: [] };

  const epoch = await getSearchEpoch();
  const key = catalogKeys.searchSuggest(
    `${epoch}:${query.toLowerCase()}:${limit}`,
  );
  return cacheSoftGetOrRevalidate(
    key,
    () => computeMarketplaceSearchSuggestions(query, limit),
    { freshSeconds: 300, physicalTtlSeconds: CACHE_TTL.aggregate },
  );
};

const normalizeSearchBrands = (
  value: MarketplaceSearchParams["brands"],
): string[] => {
  const brands = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  return [...new Set(brands.map((brand) => brand.trim()).filter(Boolean))];
};

export const getCategoryNameMap = async (): Promise<Map<string, string>> => {
  const names = await cacheSoftGetOrRevalidate<Record<string, string>>(
    catalogKeys.categoryNames(),
    async () => {
      const rows = await prisma.category.findMany({
        select: { slug: true, name: true },
      });
      return Object.fromEntries(rows.map((row) => [row.slug, row.name]));
    },
    {
      freshSeconds: CACHE_TTL.aggregateFresh,
      physicalTtlSeconds: CACHE_TTL.aggregate,
    },
  );

  return new Map(Object.entries(names));
};

const searchResultSignature = (rawParams: MarketplaceSearchParams): string => {
  const brands = normalizeSearchBrands(rawParams.brands).map((brand) =>
    brand.toLowerCase(),
  );
  const sort = MARKETPLACE_SEARCH_SORTS.includes(
    rawParams.sort as MarketplaceSearchSort,
  )
    ? (rawParams.sort as MarketplaceSearchSort)
    : "relevance";

  return JSON.stringify({
    q: rawParams.q.trim().toLowerCase(),
    exact: toBoolean(rawParams.exact),
    page: decodeSearchCursor(rawParams.cursor),
    limit: Math.min(
      Math.max(Number(rawParams.limit) || DEFAULT_LIMIT, 1),
      MAX_LIMIT,
    ),
    category: rawParams.category?.trim() || null,
    brands: [...new Set(brands)].sort(),
    minPrice: toFiniteNumber(rawParams.minPrice),
    maxPrice: toFiniteNumber(rawParams.maxPrice),
    rating: toFiniteNumber(rawParams.rating),
    sale: toBoolean(rawParams.sale),
    verified: toBoolean(rawParams.verified),
    sort,
  });
};

const computeSearchMarketplaceProductsFromPostgres = async (
  rawParams: MarketplaceSearchParams,
  normalized: {
    originalQuery: string;
    exact: boolean;
    limit: number;
    page: number;
    sort: MarketplaceSearchSort;
    effectiveSort: MarketplaceSearchSort;
  },
): Promise<MarketplaceSearchResponse> => {
  const { originalQuery, exact, limit, page, sort, effectiveSort } = normalized;
  const brands = normalizeSearchBrands(rawParams.brands);
  const category = rawParams.category?.trim() || null;
  const categorySlugs = category ? getLeafSlugsForCategorySlug(category) : [];
  const minPrice = toFiniteNumber(rawParams.minPrice);
  const maxPrice = toFiniteNumber(rawParams.maxPrice);
  const rating = toFiniteNumber(rawParams.rating);
  const sale = toBoolean(rawParams.sale);
  const verified = toBoolean(rawParams.verified);

  const fallbackTokens = buildFallbackSearchTokens(originalQuery);
  const and: Prisma.ProductGroupWhereInput[] = [];
  if (originalQuery) {
    if (fallbackTokens.length > 0) {
      and.push({
        OR: fallbackTokens.slice(0, 12).flatMap((token) => [
          { title: { contains: token, mode: "insensitive" as const } },
          { brand: { contains: token, mode: "insensitive" as const } },
          {
            category: {
              name: { contains: token, mode: "insensitive" as const },
            },
          },
          { searchKeywords: { has: token } },
          {
            description: { contains: token, mode: "insensitive" as const },
          },
          {
            variants: {
              some: {
                status: "PUBLISHED" as const,
                OR: [
                  { name: { contains: token, mode: "insensitive" as const } },
                  {
                    variantType: {
                      contains: token,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    variantValue: {
                      contains: token,
                      mode: "insensitive" as const,
                    },
                  },
                  { sku: { contains: token, mode: "insensitive" as const } },
                  {
                    sizeInventories: {
                      some: {
                        sku: { contains: token, mode: "insensitive" as const },
                      },
                    },
                  },
                ],
              },
            },
          },
        ]),
      });
    } else {
      and.push({
        OR: [
          { title: { contains: originalQuery, mode: "insensitive" } },
          { brand: { contains: originalQuery, mode: "insensitive" } },
          {
            category: {
              name: { contains: originalQuery, mode: "insensitive" },
            },
          },
        ],
      });
    }
  }
  if (brands.length > 0) {
    and.push({
      OR: brands.map((brand) => ({
        brand: { equals: brand, mode: "insensitive" as const },
      })),
    });
  }

  const where: Prisma.ProductGroupWhereInput = {
    status: "PUBLISHED",
    variants: { some: { status: "PUBLISHED" } },
    ...(category
      ? {
          category: {
            slug:
              categorySlugs.length > 0 ? { in: categorySlugs } : category,
          },
        }
      : {}),
    ...(rating !== null && rating > 0
      ? { averageRating: { gte: rating } }
      : {}),
    store: {
      isActive: true,
      ...(verified ? { owner: { isVerified: true } } : {}),
    },
    ...(and.length > 0 ? { AND: and } : {}),
  };

  const rows = await prisma.productGroup.findMany({
    where,
    select: {
      id: true,
      title: true,
      brand: true,
      description: true,
      searchKeywords: true,
      averageRating: true,
      totalReviews: true,
      createdAt: true,
      category: { select: { name: true, slug: true } },
      variants: {
        where: { status: "PUBLISHED" },
        select: {
          name: true,
          variantType: true,
          variantValue: true,
          sku: true,
          actualPrice: true,
          sellingPrice: true,
          sizeInventories: {
            select: { sku: true, sellingPrice: true, actualPrice: true },
          },
        },
      },
    },
  });

  const scoredAll = rows
    .map((row) => {
      const variantPrices = row.variants.flatMap((variant) =>
        variant.sizeInventories.length > 0
          ? variant.sizeInventories.map((entry) =>
              effectiveSizePrices(variant, entry),
            )
          : [effectiveSizePrices(variant)],
      );
      const prices = variantPrices
        .map((entry) => entry.sellingPrice)
        .filter((price) => Number.isFinite(price));
      const rowMinPrice = prices.length > 0 ? Math.min(...prices) : 0;
      const rowMaxPrice = prices.length > 0 ? Math.max(...prices) : 0;
      const maxDiscount = variantPrices.reduce(
        (max, entry) =>
          Math.max(max, discountPercent(entry.actualPrice, entry.sellingPrice)),
        0,
      );
      return { row, minPrice: rowMinPrice, maxPrice: rowMaxPrice, maxDiscount };
    })
    .filter((item) => !sale || item.maxDiscount > 0);

  const scored = scoredAll.filter(
    (item) =>
      (minPrice === null || item.maxPrice >= minPrice) &&
      (maxPrice === null || item.minPrice <= maxPrice),
  );

  const total = scored.length;
  const brandCounts = new Map<string, number>();
  const categoryCounts = new Map<string, { name: string; count: number }>();
  let facetMin = Number.POSITIVE_INFINITY;
  let facetMax = Number.NEGATIVE_INFINITY;

  for (const item of scoredAll) {
    facetMin = Math.min(facetMin, item.minPrice);
    facetMax = Math.max(facetMax, item.maxPrice);
  }

  for (const item of scored) {
    brandCounts.set(
      item.row.brand,
      (brandCounts.get(item.row.brand) ?? 0) + 1,
    );
    const existingCategory = categoryCounts.get(item.row.category.slug);
    categoryCounts.set(item.row.category.slug, {
      name: item.row.category.name,
      count: (existingCategory?.count ?? 0) + 1,
    });
  }

  const relevanceScore = (item: (typeof scored)[number]): number => {
    if (!originalQuery) return 0;
    const title = item.row.title.toLowerCase();
    const brand = item.row.brand.toLowerCase();
    const categoryName = item.row.category.name.toLowerCase();
    const keywords = item.row.searchKeywords.join(" ").toLowerCase();
    const variantText = item.row.variants
      .map((variant) =>
        [
          variant.name,
          variant.variantType,
          variant.variantValue,
          variant.sku,
          ...variant.sizeInventories.map((entry) => entry.sku),
        ]
          .filter(Boolean)
          .join(" "),
      )
      .join(" ")
      .toLowerCase();
    const description = (item.row.description ?? "").toLowerCase();
    const tokens = fallbackTokens.slice(0, 16);
    let score = 0;
    for (const token of tokens) {
      if (title.includes(token)) score += 5;
      if (brand.includes(token)) score += 3;
      if (categoryName.includes(token)) score += 1;
      if (keywords.includes(token)) score += 2;
      if (variantText.includes(token)) score += 2;
      if (description.includes(token)) score += 0.5;
    }
    const normalizedQuery = normalizeSearchText(originalQuery);
    if (normalizedQuery && title.includes(normalizedQuery)) score += 4;
    if (exact && title.includes(originalQuery.toLowerCase())) score += 2;
    return score;
  };

  const sorted = [...scored].sort((a, b) => {
    switch (effectiveSort) {
      case "price-asc":
        return a.minPrice - b.minPrice || a.row.id.localeCompare(b.row.id);
      case "price-desc":
        return b.maxPrice - a.maxPrice || b.row.id.localeCompare(a.row.id);
      case "newest":
        return (
          b.row.createdAt.getTime() - a.row.createdAt.getTime() ||
          b.row.id.localeCompare(a.row.id)
        );
      case "popularity":
        return (
          b.row.totalReviews - a.row.totalReviews ||
          b.row.averageRating - a.row.averageRating ||
          b.row.createdAt.getTime() - a.row.createdAt.getTime() ||
          b.row.id.localeCompare(a.row.id)
        );
      case "relevance":
      default: {
        const scoreDiff = relevanceScore(b) - relevanceScore(a);
        if (scoreDiff !== 0) return scoreDiff;
        return (
          b.row.totalReviews - a.row.totalReviews ||
          b.row.averageRating - a.row.averageRating ||
          b.row.createdAt.getTime() - a.row.createdAt.getTime() ||
          b.row.id.localeCompare(a.row.id)
        );
      }
    }
  });

  const start = (page - 1) * limit;
  const pageItems = sorted.slice(start, start + limit);
  const groups = await getMarketplaceGroupsByIds(
    pageItems.map((item) => item.row.id),
  );
  const hasMore = page * limit < total;

  return {
    groups,
    facets: {
      brands: [...brandCounts.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      categories: [...categoryCounts.entries()]
        .map(([slug, value]) => ({
          slug,
          name: value.name,
          count: value.count,
        }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      priceRange: {
        min: Number.isFinite(facetMin) ? Math.floor(facetMin) : 0,
        max: Number.isFinite(facetMax) ? Math.ceil(facetMax) : 0,
      },
    },
    query: originalQuery,
    originalQuery,
    wasCorrected: false,
    nextCursor: hasMore ? encodeSearchCursor(page + 1) : null,
    hasMore,
    total,
    sort,
  };
};

export const searchMarketplaceProducts = async (
  rawParams: MarketplaceSearchParams,
): Promise<MarketplaceSearchResponse> => {
  const epoch = await getSearchEpoch();
  const key = catalogKeys.searchResults(
    `${epoch}:${searchResultSignature(rawParams)}`,
  );
  return cacheSoftGetOrRevalidate(
    key,
    () => computeSearchMarketplaceProducts(rawParams),
    { freshSeconds: 60, physicalTtlSeconds: CACHE_TTL.aggregate },
  );
};

const computeSearchMarketplaceProducts = async (
  rawParams: MarketplaceSearchParams,
): Promise<MarketplaceSearchResponse> => {
  const originalQuery = rawParams.q.trim();
  const exact = toBoolean(rawParams.exact);
  const limit = Math.min(
    Math.max(Number(rawParams.limit) || DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  );
  const page = decodeSearchCursor(rawParams.cursor);
  const sort = MARKETPLACE_SEARCH_SORTS.includes(
    rawParams.sort as MarketplaceSearchSort,
  )
    ? (rawParams.sort as MarketplaceSearchSort)
    : "relevance";
  const effectiveSort =
    !originalQuery && sort === "relevance" ? "popularity" : sort;
  const normalized = {
    originalQuery,
    exact,
    limit,
    page,
    sort,
    effectiveSort,
  };

  const hybridEligible =
    !exact && Boolean(originalQuery) && effectiveSort === "relevance";
  const expandedQuery = Boolean(originalQuery) && !exact
    ? expandSearchTerms(originalQuery).slice(0, 24).join(" ") || originalQuery
    : originalQuery;
  const queryVector = hybridEligible
    ? await embedQueryText(originalQuery)
    : null;

  try {
    const filterBy = buildSearchFilter(rawParams);
    const hasPriceFilter =
      toFiniteNumber(rawParams.minPrice) !== null ||
      toFiniteNumber(rawParams.maxPrice) !== null;
    const priceBoundsFilterBy = hasPriceFilter
      ? buildSearchFilter(rawParams, { includePrice: false })
      : filterBy;

    const buildParams = (overrides: {
      q: string;
      num_typos: number;
      per_page: number;
      page: number;
      includeFacets: boolean;
      prefix?: boolean;
      sortBy?: string;
      useVector?: boolean;
      filterBy?: string;
    }) => {
      const useVector = Boolean(overrides.useVector && queryVector);
      const vectorK = Math.min(Math.max(100, page * limit * 4), 250);
      return {
        collection: PRODUCTS_COLLECTION,
        q: overrides.q,
        query_by: PRODUCT_QUERY_FIELDS,
        query_by_weights: PRODUCT_QUERY_WEIGHTS,
        prefix: overrides.prefix ?? true,
        num_typos: overrides.num_typos,
        per_page: overrides.per_page,
        page: overrides.page,
        sort_by: overrides.sortBy ?? SEARCH_SORT_MAP[effectiveSort],
        highlight_full_fields: "title,brand,categoryName",
        include_fields:
          "id,slug,title,brand,categoryName,categorySlug,storeId,minPrice,maxPrice,rating,totalReviews,orderCount,createdAt",
        exclude_fields: "embedding",
        ...(useVector && queryVector
          ? {
              vector_query: buildHybridVectorQuery(queryVector, vectorK),
              drop_tokens_threshold: 0,
            }
          : {}),
        ...((overrides.filterBy ?? filterBy)
          ? { filter_by: overrides.filterBy ?? filterBy }
          : {}),
        ...(overrides.includeFacets
          ? {
              facet_by: "brand,categorySlug,storeVerified,minPrice,maxPrice",
              max_facet_values: 100,
            }
          : {}),
      };
    };

    const executeSearch = async (allowVector: boolean) => {
      const isHybrid = Boolean(allowVector && hybridEligible && queryVector);
      const hasExactSearch = !exact && Boolean(originalQuery);
      const searches = [
        buildParams({
          q: expandedQuery || "*",
          num_typos: isHybrid ? 1 : exact ? 0 : 2,
          per_page: limit,
          page,
          includeFacets: true,
          prefix: !exact,
          useVector: isHybrid,
        }),
        ...(hasExactSearch
          ? [
              buildParams({
                q: originalQuery,
                num_typos: 0,
                per_page: 1,
                page: 1,
                includeFacets: false,
                prefix: false,
              }),
            ]
          : []),
      ];
      const priceBoundsIndex = hasPriceFilter ? searches.length : -1;
      if (hasPriceFilter) {
        searches.push(
          buildParams({
            q: expandedQuery || "*",
            num_typos: isHybrid ? 1 : exact ? 0 : 2,
            per_page: 1,
            page: 1,
            includeFacets: true,
            prefix: !exact,
            useVector: isHybrid,
            filterBy: priceBoundsFilterBy,
          }),
        );
      }

      const searchResponse = (await typesenseClient.multiSearch.perform({
        searches,
      })) as { results: SearchResponse<ProductSearchDocument>[] };
      const mainResult = assertTypesenseResult(searchResponse.results[0]);
      const exactResult = hasExactSearch
        ? assertTypesenseResult(searchResponse.results[1])
        : undefined;
      const priceBoundsResult =
        priceBoundsIndex >= 0
          ? assertTypesenseResult(searchResponse.results[priceBoundsIndex])
          : undefined;
      return { mainResult, exactResult, priceBoundsResult };
    };

    let searchOutcome: Awaited<ReturnType<typeof executeSearch>>;
    try {
      searchOutcome = await executeSearch(true);
    } catch (error) {
      if (!hybridEligible || !queryVector) throw error;
      console.warn(
        "Typesense hybrid search failed; retrying lexical search:",
        error instanceof Error ? error.message : error,
      );
      searchOutcome = await executeSearch(false);
    }
    const { mainResult, exactResult, priceBoundsResult } = searchOutcome;

    const topHit = mainResult.hits?.[0];
    const correctedQuery = extractCorrectedQuery(topHit);
    const wasCorrected = Boolean(
      !exact &&
        originalQuery &&
        exactResult &&
        exactResult.found === 0 &&
        mainResult.found > 0 &&
        correctedQuery &&
        correctedQuery.toLowerCase() !== originalQuery.toLowerCase(),
    );

    let finalResult = mainResult;
    if (wasCorrected && correctedQuery) {
      const correctionResponse = (await typesenseClient.multiSearch.perform({
        searches: [
          buildParams({
            q: correctedQuery,
            num_typos: 0,
            per_page: limit,
            page,
            includeFacets: true,
            prefix: false,
            sortBy: "_text_match:desc",
          }),
        ],
      })) as { results: SearchResponse<ProductSearchDocument>[] };
      const correctedResult = assertTypesenseResult(
        correctionResponse.results[0],
      );
      if (correctedResult.found > 0) {
        finalResult = correctedResult;
      }
    }

    const shownQuery =
      wasCorrected && correctedQuery ? correctedQuery : originalQuery;

    const facetMap = new Map(
      (finalResult.facet_counts ?? []).map((facet) => [
        String(facet.field_name),
        facet,
      ]),
    );

    const priceBoundsFacetMap = new Map(
      ((priceBoundsResult ?? finalResult).facet_counts ?? []).map((facet) => [
        String(facet.field_name),
        facet,
      ]),
    );

    const brandFacet = facetMap.get("brand");
    const categoryFacet = facetMap.get("categorySlug");
    const minPriceFacet = priceBoundsFacetMap.get("minPrice");
    const maxPriceFacet = priceBoundsFacetMap.get("maxPrice");

    const categoryCounts = categoryFacet?.counts ?? [];
    const categoryNameBySlug = await getCategoryNameMap();

    const ids = (finalResult.hits ?? []).map((hit) => hit.document.id);
    const groups = await getMarketplaceGroupsByIds(ids);
    const minPriceStats = minPriceFacet?.stats;
    const maxPriceStats = maxPriceFacet?.stats;
    const hasMore = page * limit < finalResult.found;

    return {
      groups,
      facets: {
        brands: (brandFacet?.counts ?? []).map((item) => ({
          name: item.value,
          count: item.count,
        })),
        categories: categoryCounts.map((item) => ({
          slug: item.value,
          name: categoryNameBySlug.get(item.value) ?? item.value,
          count: item.count,
        })),
        priceRange: {
          min: Math.floor(minPriceStats?.min ?? 0),
          max: Math.ceil(maxPriceStats?.max ?? 0),
        },
      },
      query: shownQuery,
      originalQuery,
      wasCorrected: Boolean(wasCorrected),
      nextCursor: hasMore ? encodeSearchCursor(page + 1) : null,
      hasMore,
      total: finalResult.found,
      sort,
    };
  } catch (error) {
    console.error(
      "Typesense search unavailable, falling back to Postgres:",
      error,
    );
    return computeSearchMarketplaceProductsFromPostgres(rawParams, normalized);
  }
};

const homeVariantInclude = Prisma.validator<Prisma.ProductVariantInclude>()({
  productGroup: {
    select: {
      id: true,
      title: true,
      slug: true,
      averageRating: true,
      totalReviews: true,
      category: { select: { name: true, slug: true } },
      store: { select: { name: true, slug: true } },
    },
  },
  inventory: { select: { availableQuantity: true } },
  sizeInventories: {
    orderBy: [{ sortOrder: "asc" }, { sizeLabel: "asc" }],
    select: {
      sku: true,
      sizeLabel: true,
      availableQuantity: true,
      variantStatus: true,
      sellingPrice: true,
      actualPrice: true,
    },
  },
  images: {
    orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
    select: { url: true, isCover: true },
  },
});

type HomeVariantRow = Prisma.ProductVariantGetPayload<{
  include: typeof homeVariantInclude;
}>;

const mapHomeHighlight = (variant: HomeVariantRow) => {
  const prices = displayVariantPrices(variant, variant.sizeInventories);
  const actual = prices.actualPrice;
  const selling = prices.sellingPrice;
  return {
    variantId: variant.id,
    title: variant.productGroup.title,
    variantValue: variant.variantValue,
    store: variant.productGroup.store,
    category: variant.productGroup.category,
    sellingPrice: round2(selling),
    actualPrice: round2(actual),
    discountPercent: discountPercent(actual, selling),
    image: coverImage(variant.images),
    rating: round2(variant.productGroup.averageRating ?? 0),
    totalReviews: variant.productGroup.totalReviews ?? 0,
    variantStatus: variant.inventory?.availableQuantity ? variant.variantStatus : "OUT_OF_STOCK",
  };
};

interface HomeStoreRow {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  banner: string | null;
  categories: string[];
  created_at: Date;
  product_count: number;
  score: number | null;
  display_state: string | null;
  review_count: number | null;
  order_count: number | null;
}

const computeMarketplaceHome = async () => {
  const dealRows = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT pv.id
    FROM "ProductVariant" pv
    JOIN "ProductGroup" pg ON pg.id = pv."productGroupId"
    WHERE pv.status = 'PUBLISHED' AND pg.status = 'PUBLISHED'
    ORDER BY CASE
      WHEN pv."actualPrice" > pv."sellingPrice" AND pv."actualPrice" > 0
      THEN (pv."actualPrice" - pv."sellingPrice") / pv."actualPrice"
      ELSE 0
    END DESC, pv."createdAt" DESC, pv.id DESC
    LIMIT 6
  `);
  const dealIds = dealRows.map((row) => row.id);

  const [
    dealVariants,
    newArrivalVariants,
    storeRows,
    categoryRows,
    brandRows,
    productCount,
    storeCount,
    categoryCount,
    priceAgg,
  ] = await Promise.all([
    dealIds.length > 0
      ? prisma.productVariant.findMany({
          where: { id: { in: dealIds } },
          include: homeVariantInclude,
        })
      : Promise.resolve([] as HomeVariantRow[]),
    prisma.productVariant.findMany({
      where: {
        status: "PUBLISHED",
        productGroup: { status: "PUBLISHED" },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 8,
      include: homeVariantInclude,
    }),
    prisma.$queryRaw<HomeStoreRow[]>(Prisma.sql`
      SELECT
        s.id,
        s.name,
        s.slug,
        s.logo,
        s.banner,
        s.categories,
        s."createdAt" AS created_at,
        (
          SELECT COUNT(*)::int
          FROM "ProductGroup" pg
          WHERE pg."storeId" = s.id AND pg.status = 'PUBLISHED'
        ) AS product_count,
        srs.score,
        srs."displayState"::text AS display_state,
        srs."verifiedReviewCount" AS review_count,
        (
          srs."acceptedOrderCount" +
          srs."manualCancelCount" +
          srs."nonAcceptanceCount"
        ) AS order_count
      FROM "Store" s
      LEFT JOIN "StoreRatingSnapshot" srs ON srs."storeId" = s.id
      WHERE s."isActive" = true
      ORDER BY
        product_count DESC,
        CASE WHEN srs."displayState" = 'RATED' THEN srs.score ELSE NULL END DESC NULLS LAST,
        s."createdAt" DESC
      LIMIT 50
    `),
    prisma.$queryRaw<
      { name: string; slug: string; product_count: number }[]
    >(Prisma.sql`
      SELECT c.name, c.slug, COUNT(pg.id)::int AS product_count
      FROM "Category" c
      JOIN "ProductGroup" pg ON pg."categoryId" = c.id AND pg.status = 'PUBLISHED'
      GROUP BY c.id, c.name, c.slug
      ORDER BY product_count DESC, c.name ASC
      LIMIT 8
    `),
    prisma.$queryRaw<{ brand: string; count: number }[]>(Prisma.sql`
      SELECT brand, COUNT(*)::int AS count
      FROM "ProductGroup"
      WHERE status = 'PUBLISHED'
      GROUP BY brand
      ORDER BY count DESC, brand ASC
      LIMIT 50
    `),
    prisma.productVariant.count({
      where: { status: "PUBLISHED", productGroup: { status: "PUBLISHED" } },
    }),
    prisma.store.count({ where: { isActive: true } }),
    prisma.category.count(),
    prisma.productVariant.aggregate({
      where: { status: "PUBLISHED", productGroup: { status: "PUBLISHED" } },
      _min: { sellingPrice: true },
      _max: { sellingPrice: true },
    }),
  ]);

  const dealById = new Map(
    dealVariants.map((variant) => [variant.id, variant]),
  );
  const deals = dealIds
    .map((id) => dealById.get(id))
    .filter((variant): variant is HomeVariantRow => Boolean(variant))
    .map(mapHomeHighlight);
  const newArrivals = newArrivalVariants.map(mapHomeHighlight);

  const allStores = storeRows.map((store) => ({
    storeId: store.id,
    name: store.name,
    slug: store.slug,
    logo: toHttps(store.logo),
    banner: toHttps(store.banner),
    categories: store.categories ?? [],
    productCount: store.product_count,
    ...publicStoreRating(
      store.display_state
        ? {
            score: Number(store.score ?? 0),
            displayState: store.display_state,
            verifiedReviewCount: Number(store.review_count ?? 0),
            acceptedOrderCount: Number(store.order_count ?? 0),
            manualCancelCount: 0,
            nonAcceptanceCount: 0,
          }
        : null,
    ),
    createdAt: store.created_at,
  }));
  const stores = allStores.slice(0, 8);
  const newStores = [...allStores]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 6);

  return {
    deals,
    newArrivals,
    stores,
    newStores,
    categories: categoryRows.map((category) => ({
      name: category.name,
      slug: category.slug,
      productCount: category.product_count,
    })),
    stats: {
      products: productCount,
      stores: storeCount,
      categories: categoryCount,
    },
    facets: {
      brands: brandRows.map((brand) => ({
        name: brand.brand,
        count: brand.count,
      })),
      priceRange: {
        min: Math.floor(Number(priceAgg._min.sellingPrice ?? 0)),
        max: Math.ceil(Number(priceAgg._max.sellingPrice ?? 0)),
      },
    },
  };
};

export const getMarketplaceHome = async () => {
  return cacheSoftGetOrRevalidate(
    catalogKeys.home(),
    computeMarketplaceHome,
    {
      freshSeconds: CACHE_TTL.home,
      physicalTtlSeconds: CACHE_TTL.aggregate,
    },
  );
};

const TOP_PRODUCTS_LIMIT = 6;
const TOP_PRODUCTS_CATEGORY_LIMIT = 4;

const topSellingSalesCte = Prisma.sql`
  SELECT
    pv."productGroupId" AS group_id,
    SUM(oi.quantity)::int AS units,
    MAX(o."createdAt") AS last_order_at
  FROM "OrderItem" oi
  JOIN "Order" o ON o.id = oi."orderId"
  JOIN "ProductVariant" pv ON pv.id = oi."variantId"
  WHERE oi."variantId" IS NOT NULL
    AND o."paymentStatus" = 'PAID'
    AND o.status NOT IN ('CANCELLED', 'RETURNED')
  GROUP BY pv."productGroupId"
`;

const computeMarketplaceTopProducts = async () => {
  const leafRows = await prisma.category.findMany({
    where: { type: "LEAF" },
    select: {
      slug: true,
      _count: { select: { products: { where: { status: "PUBLISHED" } } } },
    },
  });

  const parentCounts = new Map<string, number>();
  for (const row of leafRows) {
    const parentSlug = CATEGORY_PARENT_BY_LEAF_SLUG.get(row.slug);
    if (!parentSlug || row._count.products === 0) continue;
    parentCounts.set(
      parentSlug,
      (parentCounts.get(parentSlug) ?? 0) + row._count.products,
    );
  }

  const categories = CATEGORY_TAXONOMY.map((parent, index) => ({
    slug: parent.slug,
    name: parent.name,
    productCount: parentCounts.get(parent.slug) ?? 0,
    index,
  }))
    .filter((category) => category.productCount > 0)
    .sort(
      (a, b) => b.productCount - a.productCount || a.index - b.index,
    )
    .slice(0, TOP_PRODUCTS_CATEGORY_LIMIT);

  if (categories.length === 0) {
    return { categories: [], groups: [], byCategory: {} };
  }

  const rankedRows = await prisma.$queryRaw<
    { id: string; category_slug: string }[]
  >(Prisma.sql`
    WITH sales AS (${topSellingSalesCte})
    SELECT pg.id, c.slug AS category_slug
    FROM "ProductGroup" pg
    JOIN "Category" c ON c.id = pg."categoryId"
    LEFT JOIN sales s ON s.group_id = pg.id
    WHERE pg.status = 'PUBLISHED'
      AND c.type = 'LEAF'
      AND EXISTS (
        SELECT 1
        FROM "ProductVariant" pv
        WHERE pv."productGroupId" = pg.id
          AND pv.status = 'PUBLISHED'
      )
    ORDER BY
      COALESCE(s.units, 0) DESC,
      s.last_order_at DESC NULLS LAST,
      pg."createdAt" DESC,
      pg.id DESC
  `);

  const selectedParents = new Set(categories.map((category) => category.slug));
  const byCategoryIds = new Map<string, string[]>();
  for (const category of categories) byCategoryIds.set(category.slug, []);
  for (const row of rankedRows) {
    const parentSlug = CATEGORY_PARENT_BY_LEAF_SLUG.get(row.category_slug);
    if (!parentSlug || !selectedParents.has(parentSlug)) continue;
    const ids = byCategoryIds.get(parentSlug)!;
    if (ids.length < TOP_PRODUCTS_LIMIT) ids.push(row.id);
  }

  const allIds = rankedRows
    .slice(0, TOP_PRODUCTS_LIMIT)
    .map((row) => row.id);
  const uniqueIds = [
    ...new Set([
      ...allIds,
      ...[...byCategoryIds.values()].flat(),
    ]),
  ];
  const groups = await getMarketplaceGroupsByIds(uniqueIds);
  const groupById = new Map(groups.map((group) => [group.groupId, group]));

  const allGroups = allIds
    .map((id) => groupById.get(id))
    .filter((group): group is MarketplaceGroupDto => Boolean(group));

  const byCategory: Record<string, MarketplaceGroupDto[]> = {};
  for (const category of categories) {
    byCategory[category.slug] = (byCategoryIds.get(category.slug) ?? [])
      .map((id) => groupById.get(id))
      .filter((group): group is MarketplaceGroupDto => Boolean(group));
  }

  return {
    categories: categories.map((category) => ({
      name: category.name,
      slug: category.slug,
      productCount: category.productCount,
    })),
    groups: allGroups,
    byCategory,
  };
};

export const getMarketplaceTopProducts = async () => {
  return cacheSoftGetOrRevalidate(
    catalogKeys.topProducts(),
    computeMarketplaceTopProducts,
    {
      freshSeconds: CACHE_TTL.aggregateFresh,
      physicalTtlSeconds: CACHE_TTL.aggregate,
    },
  );
};

const SELLER_STATE_LIMIT = 6;

const sellerStateFromAddress = (value: unknown): string | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const state = (value as Record<string, unknown>).state;
  return typeof state === "string" && state.trim() ? state.trim() : null;
};

const computeMarketplaceSellerStates = async () => {
  const stores = await prisma.store.findMany({
    where: {
      isActive: true,
      sellerApplicationId: { not: null },
    },
    select: {
      id: true,
      sellerApplicationId: true,
      sellerApplication: {
        select: { businessAddress: true },
      },
    },
  });

  const grouped = new Map<
    string,
    { storeIds: Set<string>; sellerIds: Set<string> }
  >();

  for (const store of stores) {
    const state = sellerStateFromAddress(
      store.sellerApplication?.businessAddress,
    );
    if (!state || !store.sellerApplicationId) continue;

    const entry = grouped.get(state) ?? {
      storeIds: new Set<string>(),
      sellerIds: new Set<string>(),
    };
    entry.storeIds.add(store.id);
    entry.sellerIds.add(store.sellerApplicationId);
    grouped.set(state, entry);
  }

  const allStates = [...grouped.entries()]
    .map(([state, entry]) => ({
      state,
      storeCount: entry.storeIds.size,
      sellerCount: entry.sellerIds.size,
    }))
    .sort(
      (a, b) =>
        b.sellerCount - a.sellerCount ||
        b.storeCount - a.storeCount ||
        a.state.localeCompare(b.state),
    );

  return {
    states: allStates.slice(0, SELLER_STATE_LIMIT),
    totals: {
      states: allStates.length,
      stores: allStates.reduce((total, state) => total + state.storeCount, 0),
      sellers: allStates.reduce((total, state) => total + state.sellerCount, 0),
    },
  };
};

export const getMarketplaceSellerStates = async () => {
  return cacheSoftGetOrRevalidate(
    catalogKeys.sellerStates(),
    computeMarketplaceSellerStates,
    {
      freshSeconds: CACHE_TTL.aggregateFresh,
      physicalTtlSeconds: CACHE_TTL.aggregate,
    },
  );
};

const mapImages = (images: { url: string; isCover: boolean }[]) =>
  images.map((image) => ({
    url: toHttps(image.url) ?? "",
    isCover: image.isCover,
  }));

export const computeMarketplaceProductBySlug = async (slug: string) => {
  const group = await prisma.productGroup.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      category: { select: { name: true, slug: true } },
      store: {
        select: {
          name: true,
          slug: true,
          logo: true,
          banner: true,
          ratingSnapshot: { select: storeRatingSnapshotSelect },
        },
      },
      variants: {
        where: { status: "PUBLISHED" },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: {
          inventory: { select: { availableQuantity: true } },
          sizeInventories: {
            orderBy: [{ sortOrder: "asc" }, { sizeLabel: "asc" }],
            select: {
              sku: true,
              sizeLabel: true,
              availableQuantity: true,
              variantStatus: true,
              sellingPrice: true,
              actualPrice: true,
            },
          },
          images: {
            orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
            select: { url: true, isCover: true },
          },
        },
      },
    },
  });

  if (!group || group.variants.length === 0) return null;

  const variants = group.variants.map((variant) => {
    const prices = displayVariantPrices(variant, variant.sizeInventories);
    const actual = prices.actualPrice;
    const selling = prices.sellingPrice;
    return {
      variantId: variant.id,
      sku: variant.sku,
      name: variant.name,
      variantType: variant.variantType,
      variantValue: variant.variantValue,
      sellingPrice: round2(selling),
      actualPrice: round2(actual),
      discountPercent: discountPercent(actual, selling),
      returnPeriodDays: variant.returnPeriodDays,
      variantStatus: variant.inventory?.availableQuantity ? variant.variantStatus : "OUT_OF_STOCK",
      quantity: variant.inventory?.availableQuantity ?? 0,
      sizes: mapCatalogVariantSizes(variant, variant.sizeInventories),
      specifications: variant.specifications ?? null,
      images: mapImages(variant.images),
    };
  });

  const [ratingRows, relatedRows] = await Promise.all([
    prisma.productReview.groupBy({
      by: ["rating"],
      where: { productGroupId: group.id },
      _count: { _all: true },
    }),
    prisma.productGroup.findMany({
      where: {
        status: "PUBLISHED",
        categoryId: group.categoryId,
        id: { not: group.id },
        variants: { some: { status: "PUBLISHED" } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 4,
      include: {
        store: { select: { name: true, slug: true } },
        _count: { select: { reviews: true } },
        variants: {
          where: { status: "PUBLISHED" },
          orderBy: [{ createdAt: "asc" }],
          select: {
            actualPrice: true,
            sellingPrice: true,
            sizeInventories: {
              select: { sku: true, sellingPrice: true, actualPrice: true },
            },
            images: {
              orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
              select: { url: true, isCover: true },
            },
          },
        },
      },
    }),
  ]);

  const ratingBreakdown: Record<string, number> = {
    "1": 0,
    "2": 0,
    "3": 0,
    "4": 0,
    "5": 0,
  };
  let reviewCount = 0;
  let reviewSum = 0;
  for (const row of ratingRows) {
    const count = row._count._all;
    const key = String(Math.min(5, Math.max(1, row.rating)));
    ratingBreakdown[key] += count;
    reviewCount += count;
    reviewSum += row.rating * count;
  }
  const rating =
    reviewCount > 0
      ? round2(reviewSum / reviewCount)
      : round2(group.averageRating ?? 0);
  const totalReviews =
    reviewCount > 0 ? reviewCount : group.totalReviews ?? 0;

  const related = relatedRows.map((row) => {
    const prices = row.variants
      .flatMap((variant) =>
        variant.sizeInventories.length > 0
          ? variant.sizeInventories.map(
              (entry) => effectiveSizePrices(variant, entry).sellingPrice,
            )
          : [Number(variant.sellingPrice)],
      )
      .filter((price) => Number.isFinite(price) && price > 0);
    const firstImage = row.variants.flatMap((variant) => variant.images)[0];
    return {
      groupId: row.id,
      slug: row.slug,
      title: row.title,
      image: toHttps(firstImage?.url) ?? null,
      sellingPrice: prices.length > 0 ? round2(Math.min(...prices)) : 0,
      variantCount: row.variants.length,
      rating: round2(row.averageRating ?? 0),
      totalReviews: row._count.reviews,
      store: { name: row.store.name, slug: row.store.slug },
    };
  });

  return {
    groupId: group.id,
    title: group.title,
    slug: group.slug,
    brand: group.brand,
    description: group.description,
    seoTitle: group.seoTitle ?? null,
    seoDescription: group.seoDescription ?? null,
    tags: uniqueTags(group.tags),
    shippingWeight: Number(group.shippingWeight),
    hasVariants: group.hasVariants,
    category: { name: group.category.name, slug: group.category.slug },
    store: {
      id: group.storeId,
      name: group.store.name,
      slug: group.store.slug,
      logo: toHttps(group.store.logo),
      banner: toHttps(group.store.banner),
      ...publicStoreRating(group.store.ratingSnapshot),
    },
    rating,
    totalReviews,
    ratingBreakdown,
    manufacturer: group.manufacturer ?? null,
    warranty: group.warranty ?? null,
    variants,
    related,
  };
};

export type MarketplaceProductDetailDto = NonNullable<
  Awaited<ReturnType<typeof computeMarketplaceProductBySlug>>
>;

interface GroupRef {
  storeId: string;
  groupId: string;
  slug: string;
}

const getGroupRefBySlug = async (slug: string): Promise<GroupRef | null> => {
  const key = catalogKeys.groupSlug(slug);
  const cached = await cacheGetJson<GroupRef>(key);
  if (cached) return cached;

  const group = await prisma.productGroup.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { id: true, storeId: true, slug: true },
  });
  if (!group) return null;

  const ref: GroupRef = {
    storeId: group.storeId,
    groupId: group.id,
    slug: group.slug,
  };
  await cacheSetJson(key, ref, CACHE_TTL.entity);
  return ref;
};

export const getMarketplaceProductBySlug = async (slug: string) => {
  const ref = await getGroupRefBySlug(slug);
  if (!ref) return null;

  const key = catalogKeys.detail(ref.groupId);
  const cached = await cacheGetJson<MarketplaceProductDetailDto>(key);
  if (cached) return cached;

  const data = await computeMarketplaceProductBySlug(slug);
  if (!data) return null;

  await cacheSetJson(key, data, CACHE_TTL.entity);
  return data;
};

export interface StorefrontProductVariant {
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
  sizes: Array<{
    sku: string;
    label: string;
    quantity: number;
    variantStatus: string;
    sellingPrice: number;
    actualPrice: number;
  }>;
  image: string | null;
}

export interface StorefrontProduct {
  id: string;
  slug: string;
  name: string;
  seoTitle: string | null;
  seoDescription: string | null;
  price: number;
  originalPrice: number;
  discount: number;
  rating: number;
  reviewCount: number;
  category: string;
  image: string | null;
  hoverImage: string | null;
  images: string[];
  description: string | null;
  inStock: boolean;
  variants: StorefrontProductVariant[];
}

export interface StorefrontStoreSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  banner: string | null;
  categories: string[];
  template: string;
  preset: string;
  rating: number | null;
  ratingStatus: "NEW" | "RATED";
  reviewCount: number;
  orderCount: number;
}

const STOREFRONT_PRODUCT_LIMIT = 8;

const STOREFRONT_STORE_SELECT = {
  id: true,
  name: true,
  slug: true,
  description: true,
  logo: true,
  banner: true,
  categories: true,
  template: true,
  preset: true,
  editorState: true,
  ratingSnapshot: { select: storeRatingSnapshotSelect },
} satisfies Prisma.StoreSelect;

const storefrontProductInclude = Prisma.validator<Prisma.ProductGroupInclude>()({
  category: { select: { name: true } },
  variants: {
    where: { status: "PUBLISHED" },
    orderBy: [{ sellingPrice: "asc" }, { createdAt: "asc" }],
    include: {
      inventory: { select: { availableQuantity: true } },
      sizeInventories: {
        orderBy: [{ sortOrder: "asc" }, { sizeLabel: "asc" }],
        select: {
          sku: true,
          sizeLabel: true,
          availableQuantity: true,
          variantStatus: true,
          sellingPrice: true,
          actualPrice: true,
        },
      },
      images: {
        orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
        select: { url: true, isCover: true },
      },
    },
  },
});

type StorefrontProductGroup = Prisma.ProductGroupGetPayload<{
  include: typeof storefrontProductInclude;
}>;

const findStorefrontStore = (slug: string) =>
  prisma.store.findFirst({
    where: { slug, isActive: true },
    select: STOREFRONT_STORE_SELECT,
  });

const mapStorefrontStore = (store: {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  banner: string | null;
  categories: string[];
  template: string | null;
  preset: string | null;
  ratingSnapshot: StoreRatingSnapshotRow | null;
}): StorefrontStoreSummary => ({
  id: store.id,
  name: store.name,
  slug: store.slug,
  description: store.description,
  logo: toHttps(store.logo),
  banner: toHttps(store.banner),
  categories: store.categories,
  template: store.template ?? "pulse",
  preset: store.preset ?? "electronics",
  ...publicStoreRating(store.ratingSnapshot),
});

const parseStorefrontLayout = (editorState: string | null): unknown => {
  if (!editorState) return null;
  try {
    return JSON.parse(editorState);
  } catch {
    return null;
  }
};

const mapStorefrontProduct = (
  group: StorefrontProductGroup,
  rating: RatingInfo | undefined,
): StorefrontProduct => {
  const variant = group.variants[0];
  const images = (variant?.images ?? [])
    .map((image) => toHttps(image.url))
    .filter((url): url is string => Boolean(url));

  const variants = group.variants.map((item) => {
    const sizes = mapCatalogVariantSizes(item, item.sizeInventories);
    const prices = displayVariantPrices(item, item.sizeInventories);
    const variantPrice = round2(prices.sellingPrice);
    const variantActual = round2(prices.actualPrice);

    return {
      variantId: item.id,
      sku: item.sku,
      name: item.name,
      variantType: item.variantType,
      variantValue: item.variantValue,
      sellingPrice: variantPrice,
      actualPrice: variantActual,
      discountPercent: discountPercent(variantActual, variantPrice),
      returnPeriodDays: item.returnPeriodDays,
      variantStatus: item.inventory?.availableQuantity ? item.variantStatus : "OUT_OF_STOCK",
      quantity: item.inventory?.availableQuantity ?? 0,
      sizes,
      image: coverImage(item.images),
    };
  });

  const cheapest = variants.reduce<StorefrontProductVariant | null>(
    (best, item) =>
      !best || item.sellingPrice < best.sellingPrice ? item : best,
    null,
  );
  const price = round2(cheapest?.sellingPrice ?? 0);
  const actual = round2(cheapest?.actualPrice ?? 0);

  return {
    id: group.id,
    slug: group.slug,
    name: group.title,
    seoTitle: group.seoTitle ?? null,
    seoDescription: group.seoDescription ?? null,
    price,
    originalPrice: actual > price ? actual : price,
    discount: discountPercent(actual, price),
    rating: round2(rating?.avg ?? group.averageRating ?? 0),
    reviewCount: rating?.count ?? group.totalReviews ?? 0,
    category: group.category.name,
    image: images[0] ?? null,
    hoverImage: images[1] ?? images[0] ?? null,
    images,
    description: group.description,
    inStock: variants.some(
      (item) => item.quantity > 0 && item.variantStatus !== "OUT_OF_STOCK",
    ),
    variants,
  };
};

interface StorefrontStoreRef {
  storeId: string;
  slug: string;
}

const getStorefrontStoreRefBySlug = async (
  slug: string,
): Promise<StorefrontStoreRef | null> => {
  const key = catalogKeys.storeBySlug(slug);
  const cached = await cacheGetJson<StorefrontStoreRef>(key);
  if (cached) return cached;

  const store = await prisma.store.findFirst({
    where: { slug, isActive: true },
    select: { id: true, slug: true },
  });
  if (!store) return null;

  const ref = { storeId: store.id, slug: store.slug };
  await cacheSetJson(key, ref, CACHE_TTL.store);
  return ref;
};

export const getStorefrontStoreById = async (storeId: string) => {
  const key = catalogKeys.storeById(storeId);
  const cached = await cacheGetJson<StorefrontStoreSummary>(key);
  if (cached) return cached;

  const store = await prisma.store.findFirst({
    where: { id: storeId, isActive: true },
    select: STOREFRONT_STORE_SELECT,
  });
  if (!store) return null;

  const mapped = mapStorefrontStore(store);
  await Promise.all([
    cacheSetJson(key, mapped, CACHE_TTL.store),
    cacheSetJson(
      catalogKeys.storeBySlug(store.slug),
      { storeId: store.id, slug: store.slug },
      CACHE_TTL.store,
    ),
  ]);
  return mapped;
};

export const getStorefrontStoreBySlug = async (slug: string) => {
  const ref = await getStorefrontStoreRefBySlug(slug);
  if (!ref) return null;
  return getStorefrontStoreById(ref.storeId);
};

const computeStorefrontBySlug = async (slug: string) => {
  const store = await findStorefrontStore(slug);
  if (!store) return null;

  const groups = await prisma.productGroup.findMany({
    where: {
      storeId: store.id,
      status: "PUBLISHED",
      variants: { some: { status: "PUBLISHED" } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: STOREFRONT_PRODUCT_LIMIT,
    include: storefrontProductInclude,
  });

  const ratings = await ratingMap(groups.map((group) => group.id));

  return {
    store: mapStorefrontStore(store),
    layout: parseStorefrontLayout(store.editorState),
    products: groups.map((group) => mapStorefrontProduct(group, ratings.get(group.id))),
  };
};

export const getStorefrontBySlug = async (slug: string) => {
  const ref = await getStorefrontStoreRefBySlug(slug);
  if (!ref) return null;

  const key = catalogKeys.storefrontHome(ref.storeId);
  const cached = await cacheGetJson<
    Awaited<ReturnType<typeof computeStorefrontBySlug>>
  >(key);
  if (cached) return cached;

  const data = await computeStorefrontBySlug(slug);
  if (!data) return null;

  await cacheSetJson(key, data, CACHE_TTL.store);
  return data;
};

export const listStorefrontProducts = async (slug: string) => {
  const ref = await getStorefrontStoreRefBySlug(slug);
  if (!ref) return null;

  const key = catalogKeys.storefrontIds(ref.storeId);
  const cached = await cacheGetJson<{
    store: StorefrontStoreSummary;
    productIds: string[];
    total: number;
  }>(key);
  if (cached) return cached;

  const store = await findStorefrontStore(slug);
  if (!store) return null;

  const groups = await prisma.productGroup.findMany({
    where: {
      storeId: store.id,
      status: "PUBLISHED",
      variants: { some: { status: "PUBLISHED" } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true },
  });

  const data = {
    store: mapStorefrontStore(store),
    productIds: groups.map((group) => group.id),
    total: groups.length,
  };

  await cacheSetJson(key, data, CACHE_TTL.entity);
  return data;
};

export const buildStorefrontProductDto = async (
  storeId: string,
  groupId: string,
): Promise<StorefrontProduct | null> => {
  const group = await prisma.productGroup.findFirst({
    where: {
      id: groupId,
      storeId,
      status: "PUBLISHED",
      variants: { some: { status: "PUBLISHED" } },
    },
    include: storefrontProductInclude,
  });
  if (!group) return null;
  const ratings = await ratingMap([groupId]);
  return mapStorefrontProduct(group, ratings.get(groupId));
};

export const getStorefrontProductsByIds = async (
  storeId: string,
  ids: string[],
): Promise<StorefrontProduct[]> => {
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) return [];

  const keys = uniqueIds.map((id) =>
    catalogKeys.storefrontProduct(storeId, id),
  );
  const cached = await cacheMGetJson<StorefrontProduct>(keys);
  const valueById = new Map<string, StorefrontProduct>();

  cached.forEach((value, index) => {
    if (value) valueById.set(uniqueIds[index], value);
  });

  const missingIds = uniqueIds.filter((id) => !valueById.has(id));
  if (missingIds.length > 0) {
    const groups = await prisma.productGroup.findMany({
      where: {
        id: { in: missingIds },
        storeId,
        status: "PUBLISHED",
        variants: { some: { status: "PUBLISHED" } },
      },
      include: storefrontProductInclude,
    });
    const ratings = await ratingMap(groups.map((group) => group.id));
    await Promise.all(
      groups.map(async (group) => {
        const product = mapStorefrontProduct(
          group,
          ratings.get(group.id),
        );
        valueById.set(group.id, product);
        await cacheSetJson(
          catalogKeys.storefrontProduct(storeId, group.id),
          product,
          CACHE_TTL.entity,
        );
      }),
    );
  }

  return uniqueIds
    .map((id) => valueById.get(id))
    .filter((product): product is StorefrontProduct => Boolean(product));
};

const computeStorefrontProduct = async (
  slug: string,
  productSlug: string,
) => {
  const store = await findStorefrontStore(slug);
  if (!store) return null;

  const group = await prisma.productGroup.findFirst({
    where: {
      storeId: store.id,
      slug: productSlug,
      status: "PUBLISHED",
      variants: { some: { status: "PUBLISHED" } },
    },
    include: storefrontProductInclude,
  });

  if (!group) {
    return { store: mapStorefrontStore(store), product: null, related: [] };
  }

  const relatedGroups = await prisma.productGroup.findMany({
    where: {
      storeId: store.id,
      status: "PUBLISHED",
      id: { not: group.id },
      variants: { some: { status: "PUBLISHED" } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: STOREFRONT_PRODUCT_LIMIT,
    include: storefrontProductInclude,
  });

  const ratings = await ratingMap([group, ...relatedGroups].map((g) => g.id));
  const product = mapStorefrontProduct(group, ratings.get(group.id));

  const related = relatedGroups
    .map((g) => mapStorefrontProduct(g, ratings.get(g.id)))
    .sort(
      (a, b) =>
        Number(b.category === product.category) -
        Number(a.category === product.category),
    )
    .slice(0, STOREFRONT_PRODUCT_LIMIT);

  return { store: mapStorefrontStore(store), product, related };
};

export const getStorefrontProduct = async (
  slug: string,
  productSlug: string,
) => {
  const ref = await getStorefrontStoreRefBySlug(slug);
  if (!ref) return null;

  const store = await getStorefrontStoreById(ref.storeId);
  if (!store) return null;

  const groupRef = await getGroupRefBySlug(productSlug);
  if (!groupRef || groupRef.storeId !== ref.storeId) {
    return { store, product: null, related: [] };
  }

  const key = catalogKeys.storefrontDetail(ref.storeId, groupRef.groupId);
  const cached = await cacheGetJson<{
    product: StorefrontProduct;
    related: StorefrontProduct[];
  }>(key);
  if (cached) {
    return { store, product: cached.product, related: cached.related };
  }

  const data = await computeStorefrontProduct(slug, productSlug);
  if (!data) return null;

  if (data.product) {
    await cacheSetJson(
      key,
      { product: data.product, related: data.related },
      CACHE_TTL.entity,
    );
  }

  return data;
};
