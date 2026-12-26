import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { effectiveSizePrices } from "../utils/sizePricing.js";
import {
  resolveStoreAnalyticsRange,
  type AnalyticsRange,
} from "./analytics-window.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const STALE_DAYS = 15;

export type EngagementChannel = "MARKETPLACE" | "STOREFRONT" | "WISHLIST";
export type EngagementChannelFilter = "ALL" | EngagementChannel;
export type EngagementProductSort = "interest" | "value" | "age" | "recent";
export type EngagementCustomerSort =
  | "activity"
  | "value"
  | "age"
  | "recent"
  | "name";

export interface EngagementRangeMeta {
  start: string | null;
  end: string | null;
  isAllTime: boolean;
  asOf: string;
}

export interface EngagementStat {
  entries: number;
  units: number;
  customers: number;
  value: number;
  avgDays: number;
  maxDays: number;
  lastActivityAt: string | null;
}

export interface ProductEngagementRow {
  productGroupId: string;
  title: string;
  brand: string;
  category: string;
  slug: string;
  image: string | null;
  marketplace: EngagementStat;
  storefront: EngagementStat;
  wishlist: EngagementStat;
  combined: EngagementStat;
}

export interface CustomerChannelStat {
  entries: number;
  units: number;
  products: number;
  value: number;
  avgDays: number;
  maxDays: number;
  lastActivityAt: string | null;
}

export interface CustomerEngagementRow {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  joinedAt: string;
  marketplace: CustomerChannelStat;
  storefront: CustomerChannelStat;
  wishlist: CustomerChannelStat;
  total: {
    entries: number;
    products: number;
    cartEntries: number;
    cartUnits: number;
    cartValue: number;
    wishlistSaves: number;
    wishlistValue: number;
    totalValue: number;
    maxDays: number;
    firstAddedAt: string | null;
    lastActivityAt: string | null;
  };
}

export interface EngagementItemRow {
  id: string;
  channel: EngagementChannel;
  productGroupId: string;
  productTitle: string;
  productBrand: string;
  productSlug: string;
  image: string | null;
  variantId: string | null;
  variantName: string | null;
  sku: string | null;
  sizeLabel: string | null;
  quantity: number;
  unitPrice: number;
  value: number;
  addedAt: string;
  updatedAt: string;
  daysStored: number;
}

export interface CustomerEngagementItemsResponse {
  customer: {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
    joinedAt: string;
  };
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: EngagementItemRow[];
}

export interface CartWishlistSummary {
  range: EngagementRangeMeta;
  totals: {
    shoppers: number;
    cartShoppers: number;
    marketplaceShoppers: number;
    storefrontShoppers: number;
    wishlistShoppers: number;
    multiChannelShoppers: number;
    products: number;
    entries: number;
    cartEntries: number;
    cartUnits: number;
    wishlistSaves: number;
    cartValue: number;
    wishlistValue: number;
    totalValue: number;
    averageCartDays: number;
    averageWishlistDays: number;
    longestDays: number;
    staleEntries: number;
    staleValue: number;
  };
  channels: Array<EngagementStat & { channel: EngagementChannel }>;
  ageBuckets: Array<{
    key: string;
    label: string;
    minDays: number;
    maxDays: number | null;
    marketplace: number;
    storefront: number;
    wishlist: number;
    total: number;
  }>;
  topProducts: ProductEngagementRow[];
}

export interface CartWishlistProductsResponse {
  range: EngagementRangeMeta;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  products: ProductEngagementRow[];
}

export interface CartWishlistCustomersResponse {
  range: EngagementRangeMeta;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  customers: CustomerEngagementRow[];
}

interface CustomerMini {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  joinedAt: string;
}

interface ProductMeta {
  id: string;
  title: string;
  brand: string;
  category: string;
  slug: string;
  image: string | null;
  startingPrice: number;
  skus: string[];
}

interface EngagementRecord {
  key: string;
  itemId: string;
  channel: EngagementChannel;
  user: CustomerMini;
  product: ProductMeta;
  variantId: string | null;
  variantName: string | null;
  sku: string | null;
  sizeLabel: string | null;
  quantity: number;
  unitPrice: number;
  value: number;
  createdAt: Date;
  updatedAt: Date;
  ageDays: number;
  daysStored: number;
}

interface EngagementAccumulator {
  entries: number;
  units: number;
  value: number;
  users: Set<string>;
  products: Set<string>;
  ageSum: number;
  maxDays: number;
  lastActivity: Date | null;
  firstAdded: Date | null;
}

interface ProductAggregate {
  product: ProductMeta;
  channels: Record<EngagementChannel, EngagementAccumulator>;
  combined: EngagementAccumulator;
}

interface CustomerAggregate {
  user: CustomerMini;
  channels: Record<EngagementChannel, EngagementAccumulator>;
  longestDays: number;
  firstAdded: Date | null;
}

const AGE_BUCKETS = [
  { key: "0-2", label: "0-2 days", minDays: 0, maxDays: 2 },
  { key: "3-7", label: "3-7 days", minDays: 3, maxDays: 7 },
  { key: "8-14", label: "8-14 days", minDays: 8, maxDays: 14 },
  { key: "15-30", label: "15-30 days", minDays: 15, maxDays: 30 },
  { key: "31-plus", label: "31+ days", minDays: 31, maxDays: null },
] as const;

const CHANNELS: EngagementChannel[] = [
  "MARKETPLACE",
  "STOREFRONT",
  "WISHLIST",
];

const round1 = (value: number): number => Math.round(value * 10) / 10;
const round2 = (value: number): number => Math.round(value * 100) / 100;

const userSelect = {
  id: true,
  name: true,
  email: true,
  avatar: true,
  createdAt: true,
} as const;

const variantSelect = {
  productGroupId: true,
  sku: true,
  name: true,
  variantValue: true,
  sellingPrice: true,
  actualPrice: true,
  sizeInventories: {
    select: {
      sizeLabel: true,
      sellingPrice: true,
      actualPrice: true,
    },
  },
} as const;

const toCustomerMini = (user: {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  createdAt: Date;
}): CustomerMini => ({
  id: user.id,
  name: user.name || "Customer",
  email: user.email,
  avatar: user.avatar ?? null,
  joinedAt: user.createdAt.toISOString(),
});

const serializeRange = (
  now: Date,
  range: AnalyticsRange,
): EngagementRangeMeta => ({
  start: range.start.toISOString(),
  end: new Date(range.endExclusive.getTime() - 1).toISOString(),
  isAllTime: range.isAllTime,
  asOf: now.toISOString(),
});

const emptyAccumulator = (): EngagementAccumulator => ({
  entries: 0,
  units: 0,
  value: 0,
  users: new Set(),
  products: new Set(),
  ageSum: 0,
  maxDays: 0,
  lastActivity: null,
  firstAdded: null,
});

const emptyChannelRecord = (): Record<
  EngagementChannel,
  EngagementAccumulator
> => ({
  MARKETPLACE: emptyAccumulator(),
  STOREFRONT: emptyAccumulator(),
  WISHLIST: emptyAccumulator(),
});

const accumulate = (
  accumulator: EngagementAccumulator,
  record: EngagementRecord,
): void => {
  accumulator.entries += 1;
  accumulator.units += record.quantity;
  accumulator.value += record.value;
  accumulator.users.add(record.user.id);
  accumulator.products.add(record.product.id);
  accumulator.ageSum += record.ageDays;
  accumulator.maxDays = Math.max(accumulator.maxDays, record.daysStored);
  if (
    !accumulator.lastActivity ||
    record.updatedAt.getTime() > accumulator.lastActivity.getTime()
  ) {
    accumulator.lastActivity = record.updatedAt;
  }
  if (
    !accumulator.firstAdded ||
    record.createdAt.getTime() < accumulator.firstAdded.getTime()
  ) {
    accumulator.firstAdded = record.createdAt;
  }
};

const finalizeStat = (
  accumulator: EngagementAccumulator,
): EngagementStat => ({
  entries: accumulator.entries,
  units: accumulator.units,
  customers: accumulator.users.size,
  value: round2(accumulator.value),
  avgDays: accumulator.entries
    ? round1(accumulator.ageSum / accumulator.entries)
    : 0,
  maxDays: accumulator.maxDays,
  lastActivityAt: accumulator.lastActivity?.toISOString() ?? null,
});

const finalizeCustomerChannel = (
  accumulator: EngagementAccumulator,
): CustomerChannelStat => ({
  entries: accumulator.entries,
  units: accumulator.units,
  products: accumulator.products.size,
  value: round2(accumulator.value),
  avgDays: accumulator.entries
    ? round1(accumulator.ageSum / accumulator.entries)
    : 0,
  maxDays: accumulator.maxDays,
  lastActivityAt: accumulator.lastActivity?.toISOString() ?? null,
});

const loadProductMeta = async (
  storeId: string,
  productGroupIds: string[],
): Promise<Map<string, ProductMeta>> => {
  if (productGroupIds.length === 0) return new Map();

  const rows = await prisma.$queryRaw<
    Array<{
      id: string;
      title: string;
      brand: string;
      category: string;
      slug: string;
      image: string | null;
      starting_price: unknown;
      skus: string[] | null;
    }>
  >(Prisma.sql`
    WITH eligible AS (
      SELECT pv.id, pv."productGroupId", pv."sellingPrice"
      FROM "ProductVariant" pv
      WHERE pv."productGroupId" IN (${Prisma.join(productGroupIds)})
        AND (
          pv.status::text = 'PUBLISHED'
          OR NOT EXISTS (
            SELECT 1
            FROM "ProductVariant" pub
            WHERE pub."productGroupId" = pv."productGroupId"
              AND pub.status::text = 'PUBLISHED'
          )
        )
    )
    SELECT
      pg.id,
      pg.title,
      pg.brand,
      cat.name AS category,
      pg.slug,
      (
        SELECT img.url
        FROM "ProductImage" img
        JOIN "ProductVariant" pv ON pv.id = img."productVariantId"
        WHERE pv."productGroupId" = pg.id
        ORDER BY img."isCover" DESC, img."createdAt" ASC
        LIMIT 1
      ) AS image,
      COALESCE((
        SELECT MIN(prices.price)
        FROM (
          SELECT e."sellingPrice" AS price
          FROM eligible e
          WHERE e."productGroupId" = pg.id
          UNION ALL
          SELECT si."sellingPrice"
          FROM "VariantSizeInventory" si
          JOIN eligible e ON e.id = si."productVariantId"
          WHERE e."productGroupId" = pg.id
            AND si."sellingPrice" IS NOT NULL
        ) prices
        WHERE prices.price >= 0
      ), 0) AS starting_price,
      COALESCE((
        SELECT json_agg(pv.sku)
        FROM "ProductVariant" pv
        WHERE pv."productGroupId" = pg.id
          AND pv.sku IS NOT NULL
          AND pv.sku <> ''
      ), '[]'::json) AS skus
    FROM "ProductGroup" pg
    JOIN "Category" cat ON cat.id = pg."categoryId"
    WHERE pg."storeId" = ${storeId}
      AND pg.id IN (${Prisma.join(productGroupIds)})
  `);

  return new Map(
    rows.map((row) => [
      row.id,
      {
        id: row.id,
        title: row.title,
        brand: row.brand,
        category: row.category,
        slug: row.slug,
        image: row.image ?? null,
        startingPrice: Number(row.starting_price ?? 0),
        skus: (row.skus ?? []).filter(Boolean),
      },
    ]),
  );
};

const loadEngagement = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
) => {
  const now = new Date();
  const range = await resolveStoreAnalyticsRange(storeId, start, endExclusive);

  const itemRows = await prisma.$queryRaw<
    Array<{
      id: string;
      channel: EngagementChannel;
      variant_id: string | null;
      product_group_id: string;
      size_label: string | null;
      quantity: number;
      created_at: Date;
      updated_at: Date;
      user_id: string;
      user_name: string;
      user_email: string;
      user_avatar: string | null;
      user_created_at: Date;
      variant_name: string | null;
      variant_sku: string | null;
      variant_value: string | null;
      variant_selling_price: unknown;
      variant_actual_price: unknown;
      size_selling_price: unknown;
      size_actual_price: unknown;
    }>
  >(Prisma.sql`
    SELECT
      x.id,
      x.channel,
      x.variant_id,
      x.product_group_id,
      x.size_label,
      x.quantity,
      x.created_at,
      x.updated_at,
      x.user_id,
      x.user_name,
      x.user_email,
      x.user_avatar,
      x.user_created_at,
      x.variant_name,
      x.variant_sku,
      x.variant_value,
      x.variant_selling_price,
      x.variant_actual_price,
      x.size_selling_price,
      x.size_actual_price
    FROM (
      SELECT
        mi.id,
        'MARKETPLACE' AS channel,
        mi."variantId" AS variant_id,
        pv."productGroupId" AS product_group_id,
        mi."sizeLabel" AS size_label,
        mi.quantity,
        mi."createdAt" AS created_at,
        mi."updatedAt" AS updated_at,
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,
        u.avatar AS user_avatar,
        u."createdAt" AS user_created_at,
        pv.name AS variant_name,
        pv.sku AS variant_sku,
        pv."variantValue" AS variant_value,
        pv."sellingPrice" AS variant_selling_price,
        pv."actualPrice" AS variant_actual_price,
        vsi."sellingPrice" AS size_selling_price,
        vsi."actualPrice" AS size_actual_price
      FROM "CartItem" mi
      JOIN "Cart" c ON c.id = mi."cartId"
      JOIN "User" u ON u.id = c."userId"
      JOIN "ProductVariant" pv ON pv.id = mi."variantId"
      JOIN "ProductGroup" pg ON pg.id = pv."productGroupId"
      LEFT JOIN "VariantSizeInventory" vsi
        ON vsi."productVariantId" = pv.id
        AND vsi."sizeLabel" = btrim(mi."sizeLabel")
      WHERE mi."createdAt" >= ${range.start}
        AND mi."createdAt" < ${range.endExclusive}
        AND pg."storeId" = ${storeId}
      UNION ALL
      SELECT
        si.id,
        'STOREFRONT' AS channel,
        si."variantId" AS variant_id,
        pv."productGroupId" AS product_group_id,
        si."sizeLabel" AS size_label,
        si.quantity,
        si."createdAt" AS created_at,
        si."updatedAt" AS updated_at,
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,
        u.avatar AS user_avatar,
        u."createdAt" AS user_created_at,
        pv.name AS variant_name,
        pv.sku AS variant_sku,
        pv."variantValue" AS variant_value,
        pv."sellingPrice" AS variant_selling_price,
        pv."actualPrice" AS variant_actual_price,
        vsi."sellingPrice" AS size_selling_price,
        vsi."actualPrice" AS size_actual_price
      FROM "StoreCartItem" si
      JOIN "User" u ON u.id = si."userId"
      JOIN "ProductVariant" pv ON pv.id = si."variantId"
      JOIN "ProductGroup" pg ON pg.id = pv."productGroupId"
      LEFT JOIN "VariantSizeInventory" vsi
        ON vsi."productVariantId" = pv.id
        AND vsi."sizeLabel" = btrim(si."sizeLabel")
      WHERE si."storeId" = ${storeId}
        AND si."createdAt" >= ${range.start}
        AND si."createdAt" < ${range.endExclusive}
      UNION ALL
      SELECT
        wi.id,
        'WISHLIST' AS channel,
        NULL::text AS variant_id,
        wi."productGroupId" AS product_group_id,
        NULL::text AS size_label,
        1 AS quantity,
        wi."createdAt" AS created_at,
        wi."createdAt" AS updated_at,
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,
        u.avatar AS user_avatar,
        u."createdAt" AS user_created_at,
        NULL::text AS variant_name,
        NULL::text AS variant_sku,
        NULL::text AS variant_value,
        NULL::numeric AS variant_selling_price,
        NULL::numeric AS variant_actual_price,
        NULL::numeric AS size_selling_price,
        NULL::numeric AS size_actual_price
      FROM "WishlistItem" wi
      JOIN "User" u ON u.id = wi."userId"
      JOIN "ProductGroup" pg ON pg.id = wi."productGroupId"
      WHERE wi."createdAt" >= ${range.start}
        AND wi."createdAt" < ${range.endExclusive}
        AND pg."storeId" = ${storeId}
    ) x
    ORDER BY
      CASE x.channel
        WHEN 'MARKETPLACE' THEN 0
        WHEN 'STOREFRONT' THEN 1
        ELSE 2
      END,
      x.created_at ASC,
      x.id ASC
  `);

  const productIds = new Set(itemRows.map((row) => row.product_group_id));
  const products = await loadProductMeta(storeId, [...productIds]);
  const records: EngagementRecord[] = [];

  for (const row of itemRows) {
    const product = products.get(row.product_group_id);
    if (!product) continue;

    const user = toCustomerMini({
      id: row.user_id,
      name: row.user_name,
      email: row.user_email,
      avatar: row.user_avatar,
      createdAt: row.user_created_at,
    });
    const ageDays = Math.max(
      0,
      (now.getTime() - row.created_at.getTime()) / DAY_MS,
    );
    const daysStored = Math.floor(ageDays);

    let variantId: string | null = null;
    let variantName: string | null = null;
    let sku: string | null = null;
    let sizeLabel: string | null = null;
    let quantity = row.quantity;
    let unitPrice = product.startingPrice;

    if (row.channel !== "WISHLIST") {
      const trimmedSize = (row.size_label ?? "").trim();
      const prices = effectiveSizePrices(
        {
          sellingPrice: row.variant_selling_price,
          actualPrice: row.variant_actual_price,
        },
        {
          sellingPrice: row.size_selling_price,
          actualPrice: row.size_actual_price,
        },
      );
      variantId = row.variant_id;
      variantName = row.variant_name;
      sku = row.variant_sku;
      sizeLabel = trimmedSize || row.variant_value?.trim() || null;
      unitPrice = prices.sellingPrice;
    } else {
      quantity = 1;
    }

    const roundedUnitPrice = round2(unitPrice);
    records.push({
      key: `${row.channel}:${row.id}`,
      itemId: row.id,
      channel: row.channel,
      user,
      product,
      variantId,
      variantName,
      sku,
      sizeLabel,
      quantity,
      unitPrice: roundedUnitPrice,
      value: round2(roundedUnitPrice * quantity),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      ageDays,
      daysStored,
    });
  }

  return {
    now,
    records,
    range: serializeRange(now, range),
  };
};

const channelKey = (
  channel: EngagementChannel,
): "marketplace" | "storefront" | "wishlist" => {
  if (channel === "MARKETPLACE") return "marketplace";
  if (channel === "STOREFRONT") return "storefront";
  return "wishlist";
};

const buildProductRows = (
  records: EngagementRecord[],
): ProductEngagementRow[] => {
  const aggregates = new Map<string, ProductAggregate>();

  for (const record of records) {
    let aggregate = aggregates.get(record.product.id);
    if (!aggregate) {
      aggregate = {
        product: record.product,
        channels: emptyChannelRecord(),
        combined: emptyAccumulator(),
      };
      aggregates.set(record.product.id, aggregate);
    }
    accumulate(aggregate.channels[record.channel], record);
    accumulate(aggregate.combined, record);
  }

  return [...aggregates.entries()].map(([productGroupId, aggregate]) => ({
    productGroupId,
    title: aggregate.product.title,
    brand: aggregate.product.brand,
    category: aggregate.product.category,
    slug: aggregate.product.slug,
    image: aggregate.product.image,
    marketplace: finalizeStat(aggregate.channels.MARKETPLACE),
    storefront: finalizeStat(aggregate.channels.STOREFRONT),
    wishlist: finalizeStat(aggregate.channels.WISHLIST),
    combined: finalizeStat(aggregate.combined),
  }));
};

const buildCustomerRows = (
  records: EngagementRecord[],
): CustomerEngagementRow[] => {
  const aggregates = new Map<string, CustomerAggregate>();

  for (const record of records) {
    let aggregate = aggregates.get(record.user.id);
    if (!aggregate) {
      aggregate = {
        user: record.user,
        channels: emptyChannelRecord(),
        longestDays: 0,
        firstAdded: null,
      };
      aggregates.set(record.user.id, aggregate);
    }
    accumulate(aggregate.channels[record.channel], record);
    aggregate.longestDays = Math.max(
      aggregate.longestDays,
      record.daysStored,
    );
    if (
      !aggregate.firstAdded ||
      record.createdAt.getTime() < aggregate.firstAdded.getTime()
    ) {
      aggregate.firstAdded = record.createdAt;
    }
  }

  return [...aggregates.values()].map((aggregate) => {
    const marketplace = finalizeCustomerChannel(
      aggregate.channels.MARKETPLACE,
    );
    const storefront = finalizeCustomerChannel(
      aggregate.channels.STOREFRONT,
    );
    const wishlist = finalizeCustomerChannel(aggregate.channels.WISHLIST);
    const cartEntries = marketplace.entries + storefront.entries;
    const cartUnits = marketplace.units + storefront.units;
    const cartValue = round2(marketplace.value + storefront.value);
    const wishlistSaves = wishlist.entries;
    const wishlistValue = wishlist.value;
    const products = new Set([
      ...aggregate.channels.MARKETPLACE.products,
      ...aggregate.channels.STOREFRONT.products,
      ...aggregate.channels.WISHLIST.products,
    ]);
    const activityDates = [
      marketplace.lastActivityAt,
      storefront.lastActivityAt,
      wishlist.lastActivityAt,
    ]
      .filter((value): value is string => Boolean(value))
      .sort();
    const lastActivityAt = activityDates.at(-1) ?? null;

    return {
      id: aggregate.user.id,
      name: aggregate.user.name,
      email: aggregate.user.email,
      avatar: aggregate.user.avatar,
      joinedAt: aggregate.user.joinedAt,
      marketplace,
      storefront,
      wishlist,
      total: {
        entries: cartEntries + wishlistSaves,
        products: products.size,
        cartEntries,
        cartUnits,
        cartValue,
        wishlistSaves,
        wishlistValue,
        totalValue: round2(cartValue + wishlistValue),
        maxDays: aggregate.longestDays,
        firstAddedAt: aggregate.firstAdded?.toISOString() ?? null,
        lastActivityAt,
      },
    };
  });
};

const matchesProductSearch = (
  record: EngagementRecord,
  normalizedSearch: string,
): boolean => {
  const haystack = [
    record.product.title,
    record.product.brand,
    record.product.category,
    record.product.slug,
    ...record.product.skus,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(normalizedSearch);
};

const matchesCustomerSearch = (
  user: { name: string; email: string },
  normalizedSearch: string,
): boolean =>
  `${user.name} ${user.email}`.toLowerCase().includes(normalizedSearch);

const sortProductRows = (
  rows: ProductEngagementRow[],
  sort: EngagementProductSort,
): ProductEngagementRow[] => {
  return [...rows].sort((a, b) => {
    if (sort === "value") {
      return (
        b.combined.value - a.combined.value ||
        b.combined.customers - a.combined.customers ||
        b.combined.entries - a.combined.entries ||
        a.title.localeCompare(b.title)
      );
    }
    if (sort === "age") {
      return (
        b.combined.maxDays - a.combined.maxDays ||
        b.combined.avgDays - a.combined.avgDays ||
        b.combined.entries - a.combined.entries ||
        a.title.localeCompare(b.title)
      );
    }
    if (sort === "recent") {
      return (
        (b.combined.lastActivityAt ?? "").localeCompare(
          a.combined.lastActivityAt ?? "",
        ) ||
        b.combined.entries - a.combined.entries ||
        a.title.localeCompare(b.title)
      );
    }
    return (
      b.combined.customers - a.combined.customers ||
      b.combined.entries - a.combined.entries ||
      b.combined.value - a.combined.value ||
      a.title.localeCompare(b.title)
    );
  });
};

const sortCustomerRows = (
  rows: CustomerEngagementRow[],
  sort: EngagementCustomerSort,
): CustomerEngagementRow[] => {
  return [...rows].sort((a, b) => {
    if (sort === "value") {
      return (
        b.total.totalValue - a.total.totalValue ||
        b.total.entries - a.total.entries ||
        a.name.localeCompare(b.name)
      );
    }
    if (sort === "age") {
      return (
        b.total.maxDays - a.total.maxDays ||
        b.total.entries - a.total.entries ||
        a.name.localeCompare(b.name)
      );
    }
    if (sort === "recent") {
      return (
        (b.total.lastActivityAt ?? "").localeCompare(
          a.total.lastActivityAt ?? "",
        ) ||
        b.total.entries - a.total.entries ||
        a.name.localeCompare(b.name)
      );
    }
    if (sort === "name") {
      return a.name.localeCompare(b.name);
    }
    return (
      b.total.entries - a.total.entries ||
      b.total.totalValue - a.total.totalValue ||
      a.name.localeCompare(b.name)
    );
  });
};

const paginate = <T,>(rows: T[], page: number, limit: number) => {
  const total = rows.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const safePage = Math.max(1, Math.floor(page));
  const start = (safePage - 1) * limit;
  return {
    page: safePage,
    limit,
    total,
    totalPages,
    rows: rows.slice(start, start + limit),
  };
};

const buildSummary = (
  records: EngagementRecord[],
  range: EngagementRangeMeta,
): CartWishlistSummary => {
  const channelAccumulators = emptyChannelRecord();
  const allUsers = new Set<string>();
  const userChannels = new Map<string, Set<EngagementChannel>>();
  const productIds = new Set<string>();
  const ageBuckets = AGE_BUCKETS.map((bucket) => ({
    ...bucket,
    marketplace: 0,
    storefront: 0,
    wishlist: 0,
    total: 0,
  }));

  let cartEntries = 0;
  let cartUnits = 0;
  let wishlistSaves = 0;
  let cartValue = 0;
  let wishlistValue = 0;
  let cartAgeSum = 0;
  let wishlistAgeSum = 0;
  let longestDays = 0;
  let staleEntries = 0;
  let staleValue = 0;

  for (const record of records) {
    accumulate(channelAccumulators[record.channel], record);
    allUsers.add(record.user.id);
    productIds.add(record.product.id);
    longestDays = Math.max(longestDays, record.daysStored);

    const channelsForUser = userChannels.get(record.user.id) ?? new Set();
    channelsForUser.add(record.channel);
    userChannels.set(record.user.id, channelsForUser);

    if (record.channel === "WISHLIST") {
      wishlistSaves += 1;
      wishlistValue += record.value;
      wishlistAgeSum += record.ageDays;
    } else {
      cartEntries += 1;
      cartUnits += record.quantity;
      cartValue += record.value;
      cartAgeSum += record.ageDays;
    }

    if (record.daysStored >= STALE_DAYS) {
      staleEntries += 1;
      staleValue += record.value;
    }

    const bucket = ageBuckets.find(
      (candidate) =>
        record.daysStored >= candidate.minDays &&
        (candidate.maxDays === null ||
          record.daysStored <= candidate.maxDays),
    );
    if (bucket) {
      bucket[channelKey(record.channel)] += 1;
      bucket.total += 1;
    }
  }

  const cartUserIds = new Set(
    records
      .filter((record) => record.channel !== "WISHLIST")
      .map((record) => record.user.id),
  );
  const marketplaceUserIds = new Set(
    records
      .filter((record) => record.channel === "MARKETPLACE")
      .map((record) => record.user.id),
  );
  const storefrontUserIds = new Set(
    records
      .filter((record) => record.channel === "STOREFRONT")
      .map((record) => record.user.id),
  );
  const wishlistUserIds = new Set(
    records
      .filter((record) => record.channel === "WISHLIST")
      .map((record) => record.user.id),
  );
  let multiChannelShoppers = 0;
  for (const channelsForUser of userChannels.values()) {
    if (channelsForUser.size > 1) multiChannelShoppers += 1;
  }

  const productRows = sortProductRows(
    buildProductRows(records),
    "interest",
  );
  const topProducts = [...productRows]
    .sort(
      (a, b) =>
        b.combined.entries - a.combined.entries ||
        b.combined.customers - a.combined.customers ||
        b.combined.value - a.combined.value ||
        a.title.localeCompare(b.title),
    )
    .slice(0, 8);

  return {
    range,
    totals: {
      shoppers: allUsers.size,
      cartShoppers: cartUserIds.size,
      marketplaceShoppers: marketplaceUserIds.size,
      storefrontShoppers: storefrontUserIds.size,
      wishlistShoppers: wishlistUserIds.size,
      multiChannelShoppers,
      products: productIds.size,
      entries: records.length,
      cartEntries,
      cartUnits,
      wishlistSaves,
      cartValue: round2(cartValue),
      wishlistValue: round2(wishlistValue),
      totalValue: round2(cartValue + wishlistValue),
      averageCartDays: cartEntries ? round1(cartAgeSum / cartEntries) : 0,
      averageWishlistDays: wishlistSaves
        ? round1(wishlistAgeSum / wishlistSaves)
        : 0,
      longestDays,
      staleEntries,
      staleValue: round2(staleValue),
    },
    channels: CHANNELS.map((channel) => ({
      channel,
      ...finalizeStat(channelAccumulators[channel]),
    })),
    ageBuckets,
    topProducts,
  };
};

export const getCartWishlistSummary = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<CartWishlistSummary> => {
  const loaded = await loadEngagement(storeId, start, endExclusive);
  return {
    ...buildSummary(loaded.records, loaded.range),
    range: loaded.range,
  };
};

export const getCartWishlistProducts = async (
  storeId: string,
  options: {
    start?: Date | null;
    endExclusive?: Date | null;
    page: number;
    limit: number;
    search?: string;
    channel?: EngagementChannelFilter;
    sort?: EngagementProductSort;
  },
): Promise<CartWishlistProductsResponse> => {
  const loaded = await loadEngagement(
    storeId,
    options.start,
    options.endExclusive,
  );
  const normalizedSearch = options.search?.trim().toLowerCase() ?? "";
  const channelFilter = options.channel ?? "ALL";
  let rows = buildProductRows(
    normalizedSearch
      ? loaded.records.filter((record) =>
          matchesProductSearch(record, normalizedSearch),
        )
      : loaded.records,
  );

  if (channelFilter !== "ALL") {
    const key = channelKey(channelFilter);
    rows = rows.filter((row) => row[key].entries > 0);
  }

  rows = sortProductRows(rows, options.sort ?? "interest");
  const paged = paginate(rows, options.page, options.limit);

  return {
    range: loaded.range,
    page: paged.page,
    limit: paged.limit,
    total: paged.total,
    totalPages: paged.totalPages,
    products: paged.rows,
  };
};

export const getCartWishlistCustomers = async (
  storeId: string,
  options: {
    start?: Date | null;
    endExclusive?: Date | null;
    page: number;
    limit: number;
    search?: string;
    channel?: EngagementChannelFilter;
    sort?: EngagementCustomerSort;
  },
): Promise<CartWishlistCustomersResponse> => {
  const loaded = await loadEngagement(
    storeId,
    options.start,
    options.endExclusive,
  );
  const normalizedSearch = options.search?.trim().toLowerCase() ?? "";
  const channelFilter = options.channel ?? "ALL";
  let rows = buildCustomerRows(
    normalizedSearch
      ? loaded.records.filter((record) =>
          matchesCustomerSearch(record.user, normalizedSearch),
        )
      : loaded.records,
  );

  if (channelFilter !== "ALL") {
    const key = channelKey(channelFilter);
    rows = rows.filter((row) => row[key].entries > 0);
  }

  rows = sortCustomerRows(rows, options.sort ?? "activity");
  const paged = paginate(rows, options.page, options.limit);

  return {
    range: loaded.range,
    page: paged.page,
    limit: paged.limit,
    total: paged.total,
    totalPages: paged.totalPages,
    customers: paged.rows,
  };
};

export const getCartWishlistCustomerItems = async (
  storeId: string,
  userId: string,
  options: {
    start?: Date | null;
    endExclusive?: Date | null;
    page: number;
    limit: number;
    channel?: EngagementChannelFilter;
  },
): Promise<CustomerEngagementItemsResponse> => {
  const loaded = await loadEngagement(
    storeId,
    options.start,
    options.endExclusive,
  );
  const userRecords = loaded.records.filter(
    (record) => record.user.id === userId,
  );
  if (userRecords.length === 0) {
    throw new AppError(
      "Customer not found in this store's carts or wishlist.",
      "CUSTOMER_NOT_FOUND",
      404,
    );
  }

  const channelFilter = options.channel ?? "ALL";
  const filtered =
    channelFilter === "ALL"
      ? userRecords
      : userRecords.filter((record) => record.channel === channelFilter);
  const sorted = [...filtered].sort(
    (a, b) =>
      b.createdAt.getTime() - a.createdAt.getTime() ||
      a.channel.localeCompare(b.channel) ||
      a.itemId.localeCompare(b.itemId),
  );
  const paged = paginate(sorted, options.page, options.limit);

  return {
    customer: {
      id: userRecords[0].user.id,
      name: userRecords[0].user.name,
      email: userRecords[0].user.email,
      avatar: userRecords[0].user.avatar,
      joinedAt: userRecords[0].user.joinedAt,
    },
    page: paged.page,
    limit: paged.limit,
    total: paged.total,
    totalPages: paged.totalPages,
    items: paged.rows.map((record) => ({
      id: record.key,
      channel: record.channel,
      productGroupId: record.product.id,
      productTitle: record.product.title,
      productBrand: record.product.brand,
      productSlug: record.product.slug,
      image: record.product.image,
      variantId: record.variantId,
      variantName: record.variantName,
      sku: record.sku,
      sizeLabel: record.sizeLabel,
      quantity: record.quantity,
      unitPrice: record.unitPrice,
      value: record.value,
      addedAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
      daysStored: record.daysStored,
    })),
  };
};
