import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { effectiveSizePrices } from "../utils/sizePricing.js";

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
  start?: Date | null,
  endExclusive?: Date | null,
): EngagementRangeMeta => ({
  start: start?.toISOString() ?? null,
  end: endExclusive
    ? new Date(endExclusive.getTime() - 1).toISOString()
    : null,
  isAllTime: !start && !endExclusive,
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

  const groups = await prisma.productGroup.findMany({
    where: { storeId, id: { in: productGroupIds } },
    select: {
      id: true,
      title: true,
      brand: true,
      slug: true,
      category: { select: { name: true } },
      variants: {
        select: {
          sku: true,
          status: true,
          sellingPrice: true,
          sizeInventories: { select: { sellingPrice: true } },
          images: {
            select: { url: true, isCover: true },
            orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
          },
        },
      },
    },
  });

  const meta = new Map<string, ProductMeta>();
  for (const group of groups) {
    const images = group.variants.flatMap((variant) => variant.images);
    const cover = images.find((image) => image.isCover) ?? images[0];
    const published = group.variants.filter(
      (variant) => variant.status === "PUBLISHED",
    );
    const priceVariants = published.length > 0 ? published : group.variants;
    const priceCandidates = priceVariants.flatMap((variant) => [
      Number(variant.sellingPrice),
      ...variant.sizeInventories
        .filter((entry) => entry.sellingPrice !== null)
        .map((entry) => Number(entry.sellingPrice)),
    ]);
    const validPrices = priceCandidates.filter(
      (value) => Number.isFinite(value) && value >= 0,
    );

    meta.set(group.id, {
      id: group.id,
      title: group.title,
      brand: group.brand,
      category: group.category.name,
      slug: group.slug,
      image: cover?.url ?? null,
      startingPrice: validPrices.length > 0 ? Math.min(...validPrices) : 0,
      skus: group.variants.map((variant) => variant.sku).filter(Boolean),
    });
  }

  return meta;
};

const loadEngagement = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
) => {
  const now = new Date();
  const dateFilter =
    start || endExclusive
      ? {
          ...(start ? { gte: start } : {}),
          ...(endExclusive ? { lt: endExclusive } : {}),
        }
      : undefined;

  const [marketplaceRows, storefrontRows, wishlistRows] = await Promise.all([
    prisma.cartItem.findMany({
      where: {
        ...(dateFilter ? { createdAt: dateFilter } : {}),
        variant: { productGroup: { storeId } },
      },
      select: {
        id: true,
        variantId: true,
        sizeLabel: true,
        quantity: true,
        createdAt: true,
        updatedAt: true,
        cart: {
          select: {
            userId: true,
            user: { select: userSelect },
          },
        },
        variant: { select: variantSelect },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    prisma.storeCartItem.findMany({
      where: {
        storeId,
        ...(dateFilter ? { createdAt: dateFilter } : {}),
      },
      select: {
        id: true,
        variantId: true,
        sizeLabel: true,
        quantity: true,
        createdAt: true,
        updatedAt: true,
        user: { select: userSelect },
        variant: { select: variantSelect },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    prisma.wishlistItem.findMany({
      where: {
        ...(dateFilter ? { createdAt: dateFilter } : {}),
        productGroup: { storeId },
      },
      select: {
        id: true,
        productGroupId: true,
        createdAt: true,
        user: { select: userSelect },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
  ]);

  const productIds = new Set<string>();
  for (const row of marketplaceRows) {
    productIds.add(row.variant.productGroupId);
  }
  for (const row of storefrontRows) {
    productIds.add(row.variant.productGroupId);
  }
  for (const row of wishlistRows) {
    productIds.add(row.productGroupId);
  }

  const products = await loadProductMeta(storeId, [...productIds]);
  const records: EngagementRecord[] = [];

  const pushRecord = (input: {
    itemId: string;
    channel: EngagementChannel;
    user: CustomerMini;
    product: ProductMeta | undefined;
    variantId: string | null;
    variantName: string | null;
    sku: string | null;
    sizeLabel: string | null;
    quantity: number;
    unitPrice: number;
    createdAt: Date;
    updatedAt: Date;
  }) => {
    if (!input.product) return;
    const ageDays = Math.max(
      0,
      (now.getTime() - input.createdAt.getTime()) / DAY_MS,
    );
    const daysStored = Math.floor(ageDays);
    const unitPrice = round2(input.unitPrice);
    records.push({
      key: `${input.channel}:${input.itemId}`,
      itemId: input.itemId,
      channel: input.channel,
      user: input.user,
      product: input.product,
      variantId: input.variantId,
      variantName: input.variantName,
      sku: input.sku,
      sizeLabel: input.sizeLabel,
      quantity: input.quantity,
      unitPrice,
      value: round2(unitPrice * input.quantity),
      createdAt: input.createdAt,
      updatedAt: input.updatedAt,
      ageDays,
      daysStored,
    });
  };

  for (const row of marketplaceRows) {
    const product = products.get(row.variant.productGroupId);
    const sizeLabel = row.sizeLabel.trim();
    const sizeEntry = row.variant.sizeInventories.find(
      (entry) => entry.sizeLabel === sizeLabel,
    );
    const { sellingPrice } = effectiveSizePrices(row.variant, sizeEntry);
    pushRecord({
      itemId: row.id,
      channel: "MARKETPLACE",
      user: toCustomerMini(row.cart.user),
      product,
      variantId: row.variantId,
      variantName: row.variant.name,
      sku: row.variant.sku,
      sizeLabel:
        sizeLabel || row.variant.variantValue?.trim() || null,
      quantity: row.quantity,
      unitPrice: sellingPrice,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  for (const row of storefrontRows) {
    const product = products.get(row.variant.productGroupId);
    const sizeLabel = row.sizeLabel.trim();
    const sizeEntry = row.variant.sizeInventories.find(
      (entry) => entry.sizeLabel === sizeLabel,
    );
    const { sellingPrice } = effectiveSizePrices(row.variant, sizeEntry);
    pushRecord({
      itemId: row.id,
      channel: "STOREFRONT",
      user: toCustomerMini(row.user),
      product,
      variantId: row.variantId,
      variantName: row.variant.name,
      sku: row.variant.sku,
      sizeLabel:
        sizeLabel || row.variant.variantValue?.trim() || null,
      quantity: row.quantity,
      unitPrice: sellingPrice,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  for (const row of wishlistRows) {
    const product = products.get(row.productGroupId);
    pushRecord({
      itemId: row.id,
      channel: "WISHLIST",
      user: toCustomerMini(row.user),
      product,
      variantId: null,
      variantName: null,
      sku: null,
      sizeLabel: null,
      quantity: 1,
      unitPrice: product?.startingPrice ?? 0,
      createdAt: row.createdAt,
      updatedAt: row.createdAt,
    });
  }

  return {
    now,
    records,
    range: serializeRange(now, start, endExclusive),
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
