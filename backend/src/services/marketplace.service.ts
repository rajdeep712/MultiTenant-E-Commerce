import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 48;

const toHttps = (url: string | null | undefined): string | null =>
  url ? url.replace(/^http:\/\//, "https://") : null;

const round2 = (n: number): number => Math.round(n * 100) / 100;

const discountPercent = (actual: number, selling: number): number =>
  actual > selling && actual > 0
    ? Math.round(((actual - selling) / actual) * 100)
    : 0;

export type MarketplaceSort =
  | "newest"
  | "price-asc"
  | "price-desc"
  | "rating"
  | "discount";

export const MARKETPLACE_SORTS: MarketplaceSort[] = [
  "newest",
  "price-asc",
  "price-desc",
  "rating",
  "discount",
];

interface SortCursor {
  s: MarketplaceSort;
  v: string;
  i: string;
}

const encodeCursor = (
  sort: MarketplaceSort,
  value: string | number,
  id: string,
): string =>
  Buffer.from(JSON.stringify({ s: sort, v: String(value), i: id })).toString(
    "base64url",
  );

const decodeCursor = (raw?: string): SortCursor | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8"),
    ) as Partial<SortCursor>;
    if (
      typeof parsed.s === "string" &&
      MARKETPLACE_SORTS.includes(parsed.s as MarketplaceSort) &&
      typeof parsed.v === "string" &&
      typeof parsed.i === "string"
    ) {
      return { s: parsed.s as MarketplaceSort, v: parsed.v, i: parsed.i };
    }
    return null;
  } catch {
    return null;
  }
};

interface SortConfig {
  key: string;
  dir: "asc" | "desc";
  numeric: boolean;
}

const SORT_CONFIG: Record<MarketplaceSort, SortConfig> = {
  newest: { key: "created_at", dir: "desc", numeric: false },
  "price-asc": { key: "min_price", dir: "asc", numeric: true },
  "price-desc": { key: "max_price", dir: "desc", numeric: true },
  rating: { key: "rating", dir: "desc", numeric: true },
  discount: { key: "max_discount", dir: "desc", numeric: true },
};

export interface MarketplaceProductParams {
  cursor?: string;
  limit?: string;
  category?: string;
  brands?: string[];
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  sale?: boolean;
  verified?: boolean;
  sort?: MarketplaceSort;
  storeId?: string;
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
  inventory: { quantity: number } | null;
  images: { url: string; isCover: boolean }[];
}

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
  const actual = Number(v.actualPrice);
  const selling = Number(v.sellingPrice);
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
    variantStatus: v.variantStatus,
    quantity: v.inventory?.quantity ?? 0,
  };
};

const mapGroup = (g: GroupRow, rating?: RatingInfo) => ({
  groupId: g.id,
  title: g.title,
  slug: g.slug,
  brand: g.brand,
  tags: g.tags,
  createdAt: g.createdAt.toISOString(),
  category: { name: g.category.name, slug: g.category.slug },
  store: {
    id: g.store.id,
    name: g.store.name,
    slug: g.store.slug,
    logo: toHttps(g.store.logo),
    banner: toHttps(g.store.banner),
    verified: g.store.owner?.isVerified ?? false,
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

interface ProductRow {
  id: string;
  sort_value: Date | number | string;
}

const buildBaseQuery = (
  params: MarketplaceProductParams,
  range: { min: number; max: number | null },
) => {
  const conditions: Prisma.Sql[] = [
    Prisma.sql`pg.status = 'PUBLISHED'`,
    Prisma.sql`v.variant_count > 0`,
  ];

  if (params.storeId) {
    conditions.push(Prisma.sql`pg."storeId" = ${params.storeId}`);
  }
  if (params.category) {
    conditions.push(Prisma.sql`c.slug = ${params.category}`);
  }
  if (params.brands && params.brands.length > 0) {
    conditions.push(Prisma.sql`pg.brand IN (${Prisma.join(params.brands)})`);
  }
  if (params.verified) {
    conditions.push(Prisma.sql`u."isVerified" = true`);
  }
  if (range.min > 0 || range.max != null) {
    conditions.push(Prisma.sql`v.has_price = true`);
  }
  if (params.rating != null && params.rating > 0) {
    conditions.push(Prisma.sql`COALESCE(r.rating, 0) >= ${params.rating}`);
  }
  if (params.sale) {
    conditions.push(Prisma.sql`v.max_discount > 0`);
  }

  return Prisma.sql`
    SELECT
      pg.id,
      pg."createdAt" AS created_at,
      v.min_price,
      v.max_price,
      v.max_discount,
      COALESCE(r.rating, 0)::float8 AS rating,
      COALESCE(r.review_count, 0)::int AS review_count
    FROM "ProductGroup" pg
    JOIN "Store" s ON s.id = pg."storeId"
    JOIN "User" u ON u.id = s."ownerId"
    JOIN "Category" c ON c.id = pg."categoryId"
    LEFT JOIN LATERAL (
      SELECT
        MIN(pv."sellingPrice")::float8 AS min_price,
        MAX(pv."sellingPrice")::float8 AS max_price,
        COALESCE(MAX(CASE
          WHEN pv."actualPrice" > pv."sellingPrice"
          THEN ROUND((pv."actualPrice" - pv."sellingPrice") / pv."actualPrice" * 100)
          ELSE 0
        END), 0)::int AS max_discount,
        BOOL_OR(
          pv."sellingPrice" >= ${range.min}
          AND (${range.max}::float8 IS NULL OR pv."sellingPrice" <= ${range.max}::float8)
        ) AS has_price,
        COUNT(*)::int AS variant_count
      FROM "ProductVariant" pv
      WHERE pv."productGroupId" = pg.id AND pv.status = 'PUBLISHED'
    ) v ON true
    LEFT JOIN LATERAL (
      SELECT
        COALESCE(AVG(pr.rating), 0)::float8 AS rating,
        COUNT(*)::int AS review_count
      FROM "ProductReview" pr
      WHERE pr."productGroupId" = pg.id
    ) r ON true
    WHERE ${Prisma.join(conditions, " AND ")}
  `;
};

export const getMarketplaceProducts = async (
  params: MarketplaceProductParams = {},
) => {
  const limit = Math.min(
    Math.max(Number(params.limit) || DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  );
  const sort = params.sort ?? "newest";
  const config = SORT_CONFIG[sort];
  const range = {
    min: params.minPrice ?? 0,
    max: params.maxPrice ?? null,
  };

  const baseQuery = buildBaseQuery(params, range);

  const rawCursor = decodeCursor(params.cursor);
  const cursor = rawCursor && rawCursor.s === sort ? rawCursor : null;

  let keyset = Prisma.sql``;
  if (cursor) {
    const key = Prisma.raw(config.key);
    const cmp = Prisma.raw(config.dir === "desc" ? "<" : ">");
    const cast = Prisma.raw(config.numeric ? "::float8" : "::timestamptz");
    const value = Prisma.sql`${cursor.v}${cast}`;
    keyset = Prisma.sql`WHERE ((${key} ${cmp} ${value})) OR (${key} = ${value} AND id ${cmp} ${cursor.i})`;
  }

  const rows = await prisma.$queryRaw<ProductRow[]>(Prisma.sql`
    WITH base AS (${baseQuery})
    SELECT id, ${Prisma.raw(config.key)} AS sort_value
    FROM base
    ${keyset}
    ORDER BY ${Prisma.raw(config.key)} ${Prisma.raw(config.dir)}, id ${Prisma.raw(config.dir)}
    LIMIT ${limit + 1}
  `);

  const countRows = await prisma.$queryRaw<{ total: number }[]>(Prisma.sql`
    WITH base AS (${baseQuery})
    SELECT COUNT(*)::int AS total FROM base
  `);
  const total = countRows[0]?.total ?? 0;

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const ids = pageRows.map((row) => row.id);
  const last = pageRows[pageRows.length - 1];

  const groupRows = await prisma.productGroup.findMany({
    where: { id: { in: ids } },
    include: {
      category: { select: { name: true, slug: true } },
      store: {
        select: {
          id: true,
          name: true,
          slug: true,
          logo: true,
          banner: true,
          owner: { select: { isVerified: true } },
        },
      },
      variants: {
        where: { status: "PUBLISHED" },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: {
          inventory: { select: { quantity: true } },
          images: {
            orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
            select: { url: true, isCover: true },
          },
        },
      },
    },
  });

  const byId = new Map(groupRows.map((row) => [row.id, row]));
  const ordered = ids
    .map((id) => byId.get(id))
    .filter((row): row is (typeof groupRows)[number] => Boolean(row));

  const ratings = await ratingMap(ordered.map((row) => row.id));
  const groups = ordered.map((row) => mapGroup(row, ratings.get(row.id)));

  const lastValue =
    hasMore && last
      ? last.sort_value instanceof Date
        ? last.sort_value.toISOString()
        : String(last.sort_value)
      : null;

  return {
    groups,
    nextCursor: lastValue != null ? encodeCursor(sort, lastValue, last.id) : null,
    hasMore,
    total,
    sort,
  };
};

interface StoreRating {
  sum: number;
  count: number;
}

interface MarketplaceSearchGroup {
  groupId: string;
  slug: string;
  title: string;
  brand: string;
  category: { name: string; slug: string };
  store: { id: string; slug: string };
  price: number;
  image: string | null;
  rating: number;
  totalReviews: number;
}

interface MarketplaceSearchStore {
  slug: string;
  name: string;
  logo: string | null;
  productCount: number;
}

const SEARCH_LIMIT_DEFAULT = 6;
const SEARCH_LIMIT_MAX = 8;
const SEARCH_STORE_LIMIT = 4;

export const getMarketplaceSearch = async (
  q: string,
  limitRaw?: string,
) => {
  const query = q.trim();
  const limit = Math.min(
    Math.max(Number(limitRaw) || SEARCH_LIMIT_DEFAULT, 1),
    SEARCH_LIMIT_MAX,
  );

  const [groups, ratingRows] = await Promise.all([
    prisma.productGroup.findMany({
      where: {
        status: "PUBLISHED",
        variants: { some: { status: "PUBLISHED" } },
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { brand: { contains: query, mode: "insensitive" } },
          {
            category: {
              is: { name: { contains: query, mode: "insensitive" } },
            },
          },
        ],
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      include: {
        category: { select: { name: true, slug: true } },
        store: { select: { id: true, slug: true } },
        variants: {
          where: { status: "PUBLISHED" },
          orderBy: [{ sellingPrice: "asc" }, { createdAt: "asc" }],
          take: 1,
          include: {
            images: {
              orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
              select: { url: true, isCover: true },
            },
          },
        },
        _count: { select: { reviews: true } },
      },
    }),
    prisma.store.findMany({
      where: {
        isActive: true,
        name: { contains: query, mode: "insensitive" },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: SEARCH_STORE_LIMIT,
      select: {
        slug: true,
        name: true,
        logo: true,
        _count: { select: { products: { where: { status: "PUBLISHED" } } } },
      },
    }),
  ]);

  const pageGroups = groups.slice(0, limit);
  const ratings = await ratingMap(pageGroups.map((group) => group.id));

  const mappedGroups: MarketplaceSearchGroup[] = pageGroups.map((group) => {
    const variant = group.variants[0];
    const rating = ratings.get(group.id);
    return {
      groupId: group.id,
      slug: group.slug,
      title: group.title,
      brand: group.brand,
      category: { name: group.category.name, slug: group.category.slug },
      store: { id: group.store.id, slug: group.store.slug },
      price: round2(Number(variant?.sellingPrice ?? 0)),
      image: coverImage(variant?.images ?? []),
      rating: round2(rating?.avg ?? group.averageRating ?? 0),
      totalReviews: rating?.count ?? group._count.reviews,
    };
  });

  const mappedStores: MarketplaceSearchStore[] = ratingRows.map((store) => ({
    slug: store.slug,
    name: store.name,
    logo: toHttps(store.logo),
    productCount: store._count.products,
  }));

  return { query, groups: mappedGroups, stores: mappedStores };
};

export const getMarketplaceHome = async () => {
  const groups = await prisma.productGroup.findMany({
    where: { status: "PUBLISHED" },
    select: {
      id: true,
      title: true,
      slug: true,
      storeId: true,
      averageRating: true,
      totalReviews: true,
      category: { select: { name: true, slug: true } },
      store: { select: { name: true, slug: true } },
    },
  });

  const groupRatings = await ratingMap(groups.map((g) => g.id));
  const groupInfo = new Map(
    groups.map((g) => [
      g.id,
      {
        title: g.title,
        slug: g.slug,
        category: g.category,
        store: g.store,
        rating: round2(
          groupRatings.get(g.id)?.avg ?? g.averageRating ?? 0,
        ),
        totalReviews: groupRatings.get(g.id)?.count ?? g.totalReviews ?? 0,
      },
    ]),
  );

  const variants = await prisma.productVariant.findMany({
    where: { status: "PUBLISHED", productGroup: { status: "PUBLISHED" } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: {
      inventory: { select: { quantity: true } },
      images: {
        orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
        select: { url: true, isCover: true },
      },
    },
  });

  const mapHighlight = (v: (typeof variants)[number]) => {
    const info = groupInfo.get(v.productGroupId);
    const actual = Number(v.actualPrice);
    const selling = Number(v.sellingPrice);
    return {
      variantId: v.id,
      title: info?.title ?? v.name,
      variantValue: v.variantValue,
      store: info?.store ?? null,
      category: info?.category ?? null,
      sellingPrice: round2(selling),
      actualPrice: round2(actual),
      discountPercent: discountPercent(actual, selling),
      image: coverImage(v.images),
      rating: info?.rating ?? 0,
      totalReviews: info?.totalReviews ?? 0,
      variantStatus: v.variantStatus,
    };
  };

  const highlights = variants.map(mapHighlight);
  const deals = [...highlights]
    .sort((a, b) => b.discountPercent - a.discountPercent)
    .slice(0, 6);
  const newArrivals = highlights.slice(0, 8);

  const reviews = await prisma.productReview.findMany({
    select: { rating: true, productGroup: { select: { storeId: true } } },
  });
  const storeRating = new Map<string, StoreRating>();
  for (const r of reviews) {
    const storeId = r.productGroup.storeId;
    const cur = storeRating.get(storeId) ?? { sum: 0, count: 0 };
    cur.sum += r.rating;
    cur.count += 1;
    storeRating.set(storeId, cur);
  }

  const storeRows = await prisma.store.findMany({
    where: { isActive: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      banner: true,
      categories: true,
      createdAt: true,
      _count: {
        select: { products: { where: { status: "PUBLISHED" } } },
      },
    },
  });

  const mapStore = (s: (typeof storeRows)[number]) => {
    const agg = storeRating.get(s.id);
    return {
      storeId: s.id,
      name: s.name,
      slug: s.slug,
      logo: toHttps(s.logo),
      banner: toHttps(s.banner),
      categories: s.categories,
      productCount: s._count.products,
      rating: agg && agg.count > 0 ? round2(agg.sum / agg.count) : 0,
      createdAt: s.createdAt,
    };
  };

  const allStores = storeRows.map(mapStore);
  const stores = [...allStores]
    .sort(
      (a, b) => b.productCount - a.productCount || b.rating - a.rating,
    )
    .slice(0, 8);
  const newStores = allStores.slice(0, 6);

  const categoryRows = await prisma.category.findMany({
    where: { products: { some: { status: "PUBLISHED" } } },
    select: {
      name: true,
      slug: true,
      _count: { select: { products: { where: { status: "PUBLISHED" } } } },
    },
  });
  const categories = categoryRows
    .map((c) => ({
      name: c.name,
      slug: c.slug,
      productCount: c._count.products,
    }))
    .sort((a, b) => b.productCount - a.productCount)
    .slice(0, 8);

  const [productCount, storeCount, categoryCount, brandRows, priceAgg] =
    await Promise.all([
      prisma.productVariant.count({
        where: { status: "PUBLISHED", productGroup: { status: "PUBLISHED" } },
      }),
      prisma.store.count({ where: { isActive: true } }),
      prisma.category.count(),
      prisma.productGroup.groupBy({
        by: ["brand"],
        where: { status: "PUBLISHED" },
        _count: { _all: true },
      }),
      prisma.productVariant.aggregate({
        where: { status: "PUBLISHED", productGroup: { status: "PUBLISHED" } },
        _min: { sellingPrice: true },
        _max: { sellingPrice: true },
      }),
    ]);

  const brands = brandRows
    .map((b) => ({ name: b.brand, count: b._count._all }))
    .sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    );

  return {
    deals,
    newArrivals,
    stores,
    newStores,
    categories,
    stats: {
      products: productCount,
      stores: storeCount,
      categories: categoryCount,
    },
    facets: {
      brands,
      priceRange: {
        min: Math.floor(Number(priceAgg._min.sellingPrice ?? 0)),
        max: Math.ceil(Number(priceAgg._max.sellingPrice ?? 0)),
      },
    },
  };
};

const mapImages = (images: { url: string; isCover: boolean }[]) =>
  images.map((image) => ({
    url: toHttps(image.url) ?? "",
    isCover: image.isCover,
  }));

export const getMarketplaceProductBySlug = async (slug: string) => {
  const group = await prisma.productGroup.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      category: { select: { name: true, slug: true } },
      store: { select: { name: true, slug: true, logo: true, banner: true } },
      variants: {
        where: { status: "PUBLISHED" },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: {
          inventory: { select: { quantity: true } },
          images: {
            orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
            select: { url: true, isCover: true },
          },
        },
      },
      reviews: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          userName: true,
          rating: true,
          title: true,
          comment: true,
          isVerifiedPurchase: true,
          helpfulCount: true,
          createdAt: true,
        },
      },
    },
  });

  if (!group || group.variants.length === 0) return null;

  const reviewCount = group.reviews.length;
  const reviewSum = group.reviews.reduce((sum, review) => sum + review.rating, 0);
  const rating =
    reviewCount > 0 ? round2(reviewSum / reviewCount) : round2(group.averageRating ?? 0);
  const totalReviews = reviewCount > 0 ? reviewCount : group.totalReviews ?? 0;

  const ratingBreakdown: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  for (const review of group.reviews) {
    const key = String(Math.min(5, Math.max(1, review.rating)));
    ratingBreakdown[key] += 1;
  }

  const variants = group.variants.map((variant) => {
    const actual = Number(variant.actualPrice);
    const selling = Number(variant.sellingPrice);
    return {
      variantId: variant.id,
      sku: variant.sku,
      name: variant.name,
      variantValue: variant.variantValue,
      sellingPrice: round2(selling),
      actualPrice: round2(actual),
      discountPercent: discountPercent(actual, selling),
      returnPeriodDays: variant.returnPeriodDays,
      variantStatus: variant.variantStatus,
      quantity: variant.inventory?.quantity ?? 0,
      specifications: variant.specifications ?? null,
      images: mapImages(variant.images),
    };
  });

  const storeAgg = await prisma.productReview.aggregate({
    where: { productGroup: { storeId: group.storeId } },
    _avg: { rating: true },
    _count: { _all: true },
  });

  const relatedRows = await prisma.productGroup.findMany({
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
          images: {
            orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
            select: { url: true, isCover: true },
          },
        },
      },
    },
  });

  const related = relatedRows.map((row) => {
    const prices = row.variants
      .map((variant) => Number(variant.sellingPrice))
      .filter((price) => price > 0);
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
    tags: group.tags,
    shippingWeight: Number(group.shippingWeight),
    hasVariants: group.hasVariants,
    category: { name: group.category.name, slug: group.category.slug },
    store: {
      id: group.storeId,
      name: group.store.name,
      slug: group.store.slug,
      logo: toHttps(group.store.logo),
      banner: toHttps(group.store.banner),
      rating: storeAgg._count._all > 0 ? round2(storeAgg._avg.rating ?? 0) : 0,
    },
    rating,
    totalReviews,
    ratingBreakdown,
    manufacturer: group.manufacturer ?? null,
    warranty: group.warranty ?? null,
    variants,
    reviews: group.reviews,
    related,
  };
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
  image: string | null;
}

export interface StorefrontProduct {
  id: string;
  slug: string;
  name: string;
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
} satisfies Prisma.StoreSelect;

const storefrontProductInclude = Prisma.validator<Prisma.ProductGroupInclude>()({
  category: { select: { name: true } },
  variants: {
    where: { status: "PUBLISHED" },
    orderBy: [{ sellingPrice: "asc" }, { createdAt: "asc" }],
    include: {
      inventory: { select: { quantity: true } },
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
  const price = round2(Number(variant?.sellingPrice ?? 0));
  const actual = round2(Number(variant?.actualPrice ?? 0));

  const variants = group.variants.map((item) => {
    const variantPrice = round2(Number(item.sellingPrice));
    const variantActual = round2(Number(item.actualPrice));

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
      variantStatus: item.variantStatus,
      quantity: item.inventory?.quantity ?? 0,
      image: coverImage(item.images),
    };
  });

  return {
    id: group.id,
    slug: group.slug,
    name: group.title,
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

export const getStorefrontStoreById = async (storeId: string) => {
  const store = await prisma.store.findFirst({
    where: { id: storeId, isActive: true },
    select: STOREFRONT_STORE_SELECT,
  });
  return store ? mapStorefrontStore(store) : null;
};

export const getStorefrontBySlug = async (slug: string) => {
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

export const listStorefrontProducts = async (slug: string) => {
  const store = await findStorefrontStore(slug);
  if (!store) return null;

  const groups = await prisma.productGroup.findMany({
    where: {
      storeId: store.id,
      status: "PUBLISHED",
      variants: { some: { status: "PUBLISHED" } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: storefrontProductInclude,
  });

  const ratings = await ratingMap(groups.map((group) => group.id));

  return {
    store: mapStorefrontStore(store),
    products: groups.map((group) => mapStorefrontProduct(group, ratings.get(group.id))),
  };
};

export const getStorefrontProduct = async (slug: string, productSlug: string) => {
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
