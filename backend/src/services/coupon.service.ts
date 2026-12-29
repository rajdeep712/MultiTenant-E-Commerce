import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { resolveStoreAnalyticsRange } from "./analytics-window.service.js";

export type CouponStatus = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "INACTIVE";
export type CouponStatusFilter = CouponStatus | "ALL";

const EXCLUDED_ORDER_STATUSES = ["CANCELLED", "RETURNED"] as const;

const couponInclude = {
  categories: {
    include: {
      category: {
        select: {
          id: true,
          name: true,
          type: true,
          parent: { select: { name: true } },
        },
      },
    },
  },
  variants: {
    include: {
      variant: {
        select: {
          id: true,
          name: true,
          sku: true,
          variantValue: true,
          sellingPrice: true,
          productGroup: { select: { id: true, title: true, slug: true } },
          inventory: { select: { availableQuantity: true } },
          images: {
            select: { url: true },
            orderBy: { isCover: "desc" },
            take: 1,
          },
        },
      },
    },
  },
} satisfies Prisma.CouponInclude;

type CouponWithTargets = Prisma.CouponGetPayload<{
  include: typeof couponInclude;
}>;

export interface CouponTargetCategory {
  id: string;
  name: string;
  type: "GROUP" | "LEAF";
  parentName: string | null;
}

export interface CouponTargetVariant {
  id: string;
  name: string;
  sku: string;
  variantValue: string | null;
  price: number;
  stock: number;
  image: string | null;
  productGroupId: string;
  productTitle: string;
  productSlug: string;
}

export interface CouponListItem {
  id: string;
  name: string;
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  maxDiscountAmount: number | null;
  scope: "ALL" | "CATEGORIES" | "VARIANTS";
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  status: CouponStatus;
  categories: CouponTargetCategory[];
  variants: CouponTargetVariant[];
  orders: number;
  units: number;
  discountAmount: number;
}

export interface CouponListPage {
  coupons: CouponListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    total: number;
    active: number;
    scheduled: number;
    expired: number;
    inactive: number;
    orders: number;
    units: number;
    discountAmount: number;
  };
}

interface CouponStats {
  orders: number;
  units: number;
  discountAmount: number;
}

interface CouponProductStat {
  productGroupId: string;
  productTitle: string;
  variantId: string | null;
  variantName: string | null;
  sku: string | null;
  units: number;
  orders: number;
  revenue: number;
  discountAmount: number;
}

export interface CouponAppliedOrder {
  orderId: string;
  orderNumber: string;
  buyerName: string;
  buyerEmail: string;
  status: string;
  createdAt: string;
  totalAmount: number;
  discountAmount: number;
  units: number;
}

export interface CouponStatsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CouponStatsDetail {
  coupon: CouponListItem;
  totals: CouponStats & { revenue: number };
  products: CouponProductStat[];
  appliedOrders: CouponAppliedOrder[];
  pagination: {
    products: CouponStatsPagination;
    orders: CouponStatsPagination;
  };
}

interface RawCouponProductStat {
  productGroupId: string;
  productTitle: string;
  variantId: string | null;
  variantName: string | null;
  sku: string | null;
  units: number;
  orders: number;
  revenue: unknown;
  discountAmount: unknown;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

const floorToMinute = (date: Date) =>
  new Date(Math.floor(date.getTime() / 60000) * 60000);

const sameTimestamp = (left: Date | null, right: Date | null) =>
  (left?.getTime() ?? null) === (right?.getTime() ?? null);

const uniqueIds = (ids: string[]) => [...new Set(ids)];

const couponStatus = (
  coupon: { isActive: boolean; startsAt: Date | null; endsAt: Date | null },
  now = new Date(),
): CouponStatus => {
  if (!coupon.isActive) return "INACTIVE";
  if (coupon.startsAt && coupon.startsAt.getTime() > now.getTime()) {
    return "SCHEDULED";
  }
  if (coupon.endsAt && coupon.endsAt.getTime() < now.getTime()) {
    return "EXPIRED";
  }
  return "ACTIVE";
};

const statusWhere = (
  status: CouponStatus,
  now: Date,
): Prisma.CouponWhereInput => {
  if (status === "INACTIVE") return { isActive: false };
  if (status === "SCHEDULED") {
    return { isActive: true, startsAt: { gt: now } };
  }
  if (status === "EXPIRED") {
    return { isActive: true, endsAt: { lt: now } };
  }
  return {
    isActive: true,
    AND: [
      { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
      { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
    ],
  };
};

const targetCategories = (coupon: CouponWithTargets): CouponTargetCategory[] =>
  coupon.categories.map(({ category }) => ({
    id: category.id,
    name: category.name,
    type: category.type,
    parentName: category.parent?.name ?? null,
  }));

const targetVariants = (coupon: CouponWithTargets): CouponTargetVariant[] =>
  coupon.variants.map(({ variant }) => ({
    id: variant.id,
    name: variant.name,
    sku: variant.sku,
    variantValue: variant.variantValue,
    price: Number(variant.sellingPrice),
    stock: variant.inventory?.availableQuantity ?? 0,
    image: variant.images[0]?.url ?? null,
    productGroupId: variant.productGroup.id,
    productTitle: variant.productGroup.title,
    productSlug: variant.productGroup.slug,
  }));

const serializeCoupon = (
  coupon: CouponWithTargets,
  stats: CouponStats,
): CouponListItem => ({
  id: coupon.id,
  name: coupon.name,
  code: coupon.code,
  description: coupon.description,
  discountType: coupon.discountType,
  discountValue: Number(coupon.discountValue),
  maxDiscountAmount:
    coupon.maxDiscountAmount == null ? null : Number(coupon.maxDiscountAmount),
  scope: coupon.scope,
  isActive: coupon.isActive,
  startsAt: coupon.startsAt?.toISOString() ?? null,
  endsAt: coupon.endsAt?.toISOString() ?? null,
  createdAt: coupon.createdAt.toISOString(),
  status: couponStatus(coupon),
  categories: targetCategories(coupon),
  variants: targetVariants(coupon),
  orders: stats.orders,
  units: stats.units,
  discountAmount: round2(stats.discountAmount),
});

const emptyStats = (): CouponStats => ({
  orders: 0,
  units: 0,
  discountAmount: 0,
});

export const getCoupons = async (
  storeId: string,
  options: {
    page: number;
    limit: number;
    search?: string;
    status: CouponStatusFilter;
  },
): Promise<CouponListPage> => {
  const { page, limit, search, status } = options;
  const now = new Date();
  const skip = (page - 1) * limit;
  const filters = [
    Prisma.sql`c."storeId" = ${storeId}`,
    Prisma.sql`AND c."deletedAt" IS NULL`,
    search
      ? Prisma.sql`AND (
          strpos(lower(c.name), lower(${search})) > 0
          OR strpos(lower(c.code), lower(${search})) > 0
          OR strpos(lower(COALESCE(c.description, '')), lower(${search})) > 0
        )`
      : Prisma.empty,
    status === "INACTIVE"
      ? Prisma.sql`AND NOT c."isActive"`
      : status === "SCHEDULED"
        ? Prisma.sql`AND c."isActive" AND c."startsAt" > ${now}`
        : status === "EXPIRED"
          ? Prisma.sql`AND c."isActive" AND c."endsAt" < ${now}`
          : status === "ACTIVE"
            ? Prisma.sql`AND c."isActive"
                AND (c."startsAt" IS NULL OR c."startsAt" <= ${now})
                AND (c."endsAt" IS NULL OR c."endsAt" >= ${now})`
            : Prisma.empty,
  ];

  const summaryRows = await prisma.$queryRaw<
    Array<{
      total: number;
      active: number;
      scheduled: number;
      expired: number;
      inactive: number;
      orders: number;
      units: number;
      discount_amount: unknown;
      filtered_total: number;
      coupons: Array<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        discountType: "PERCENTAGE" | "FIXED";
        discountValue: number;
        maxDiscountAmount: number | null;
        scope: "ALL" | "CATEGORIES" | "VARIANTS";
        isActive: boolean;
        startsAt: string | null;
        endsAt: string | null;
        createdAt: string;
        categories: CouponTargetCategory[] | null;
        variants: CouponTargetVariant[] | null;
        orders: number;
        units: number;
        discount_amount: number;
      }> | null;
    }>
  >(Prisma.sql`
    WITH store_coupons AS (
      SELECT *
      FROM "Coupon"
      WHERE "storeId" = ${storeId} AND "deletedAt" IS NULL
    ),
    filtered AS (
      SELECT c.*
      FROM "Coupon" c
      WHERE ${Prisma.join(filters, " ")}
    ),
    valid_redemptions AS (
      SELECT r.id, r."couponId", r."discountAmount"
      FROM "CouponRedemption" r
      JOIN "Order" o ON o.id = r."orderId"
      JOIN store_coupons c ON c.id = r."couponId"
      WHERE o.status::text NOT IN ('CANCELLED', 'RETURNED')
    ),
    units AS (
      SELECT v."couponId", SUM(ri.quantity)::int AS units
      FROM valid_redemptions v
      JOIN "CouponRedemptionItem" ri ON ri."redemptionId" = v.id
      GROUP BY v."couponId"
    ),
    page_stats AS (
      SELECT
        v."couponId" AS coupon_id,
        count(*)::int AS orders,
        COALESCE(MAX(u.units), 0)::int AS units,
        COALESCE(SUM(v."discountAmount"), 0) AS discount_amount
      FROM valid_redemptions v
      LEFT JOIN units u ON u."couponId" = v."couponId"
      GROUP BY v."couponId"
    ),
    page_rows AS (
      SELECT
        c.*,
        COALESCE(ps.orders, 0)::int AS orders,
        COALESCE(ps.units, 0)::int AS units,
        COALESCE(ps.discount_amount, 0) AS discount_amount,
        COALESCE((
          SELECT json_agg(json_build_object(
            'id', cat.id,
            'name', cat.name,
            'type', cat.type::text,
            'parentName', parent.name
          ))
          FROM "CouponCategory" cc
          JOIN "Category" cat ON cat.id = cc."categoryId"
          LEFT JOIN "Category" parent ON parent.id = cat."parentId"
          WHERE cc."couponId" = c.id
        ), '[]'::json) AS categories,
        COALESCE((
          SELECT json_agg(json_build_object(
            'id', v.id,
            'name', v.name,
            'sku', v.sku,
            'variantValue', v."variantValue",
            'price', v."sellingPrice",
            'stock', COALESCE(inv."availableQuantity", 0),
            'image', (
              SELECT img.url
              FROM "ProductImage" img
              WHERE img."productVariantId" = v.id
              ORDER BY img."isCover" DESC, img."createdAt" ASC
              LIMIT 1
            ),
            'productGroupId', pg.id,
            'productTitle', pg.title,
            'productSlug', pg.slug
          ))
          FROM "CouponVariant" cv
          JOIN "ProductVariant" v ON v.id = cv."variantId"
          JOIN "ProductGroup" pg ON pg.id = v."productGroupId"
          LEFT JOIN "Inventory" inv ON inv."productVariantId" = v.id
          WHERE cv."couponId" = c.id
        ), '[]'::json) AS variants
      FROM filtered c
      LEFT JOIN page_stats ps ON ps.coupon_id = c.id
      ORDER BY c."createdAt" DESC, c.id DESC
      LIMIT ${limit}::int OFFSET ${skip}::int
    )
    SELECT
      (SELECT count(*) FROM store_coupons)::int AS total,
      (SELECT count(*) FROM store_coupons
        WHERE "isActive"
          AND ("startsAt" IS NULL OR "startsAt" <= ${now})
          AND ("endsAt" IS NULL OR "endsAt" >= ${now}))::int AS active,
      (SELECT count(*) FROM store_coupons
        WHERE "isActive" AND "startsAt" > ${now})::int AS scheduled,
      (SELECT count(*) FROM store_coupons
        WHERE "isActive" AND "endsAt" < ${now})::int AS expired,
      (SELECT count(*) FROM store_coupons
        WHERE NOT "isActive")::int AS inactive,
      (SELECT count(*) FROM valid_redemptions)::int AS orders,
      (SELECT COALESCE(SUM(ri.quantity), 0)::int
        FROM "CouponRedemptionItem" ri
        WHERE ri."redemptionId" IN (SELECT id FROM valid_redemptions)) AS units,
      (SELECT COALESCE(SUM("discountAmount"), 0)
        FROM valid_redemptions) AS discount_amount,
      (SELECT count(*)::int FROM filtered) AS filtered_total,
      COALESCE((
        SELECT json_agg(row_to_json(p) ORDER BY p."createdAt" DESC, p.id DESC)
        FROM page_rows p
      ), '[]'::json) AS coupons
  `);
  const summary = summaryRows[0];
  const coupons: CouponListItem[] = (summary?.coupons ?? []).map((coupon) => {
    const startsAt = coupon.startsAt ? new Date(coupon.startsAt) : null;
    const endsAt = coupon.endsAt ? new Date(coupon.endsAt) : null;

    return {
      id: coupon.id,
      name: coupon.name,
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      maxDiscountAmount:
        coupon.maxDiscountAmount == null
          ? null
          : Number(coupon.maxDiscountAmount),
      scope: coupon.scope,
      isActive: coupon.isActive,
      startsAt: startsAt?.toISOString() ?? null,
      endsAt: endsAt?.toISOString() ?? null,
      createdAt: new Date(coupon.createdAt).toISOString(),
      status: couponStatus(
        { isActive: coupon.isActive, startsAt, endsAt },
        now,
      ),
      categories: coupon.categories ?? [],
      variants: coupon.variants ?? [],
      orders: coupon.orders ?? 0,
      units: coupon.units ?? 0,
      discountAmount: round2(Number(coupon.discount_amount ?? 0)),
    };
  });
  const total = summary?.filtered_total ?? 0;

  return {
    coupons,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    summary: {
      total: summary?.total ?? 0,
      active: summary?.active ?? 0,
      scheduled: summary?.scheduled ?? 0,
      expired: summary?.expired ?? 0,
      inactive: summary?.inactive ?? 0,
      orders: summary?.orders ?? 0,
      units: summary?.units ?? 0,
      discountAmount: round2(Number(summary?.discount_amount ?? 0)),
    },
  };
};

export const searchCouponCategories = async (
  storeId: string,
  search?: string,
): Promise<CouponTargetCategory[]> => {
  const categories = await prisma.category.findMany({
    where: {
      OR: [
        { products: { some: { storeId } } },
        { children: { some: { products: { some: { storeId } } } } },
      ],
      ...(search
        ? { name: { contains: search, mode: "insensitive" } }
        : {}),
    },
    select: {
      id: true,
      name: true,
      type: true,
      parent: { select: { name: true } },
    },
    orderBy: { name: "asc" },
  });

  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    type: category.type,
    parentName: category.parent?.name ?? null,
  }));
};

export const searchCouponVariants = async (
  storeId: string,
  search?: string,
): Promise<CouponTargetVariant[]> => {
  const variants = await prisma.productVariant.findMany({
    where: {
      productGroup: { storeId, status: { not: "ARCHIVED" } },
      status: { not: "ARCHIVED" },
      ...(search
        ? {
            OR: [
              { sku: { contains: search, mode: "insensitive" } },
              { name: { contains: search, mode: "insensitive" } },
              {
                productGroup: {
                  title: { contains: search, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      sku: true,
      variantValue: true,
      sellingPrice: true,
      productGroup: { select: { id: true, title: true, slug: true } },
      inventory: { select: { availableQuantity: true } },
      images: {
        select: { url: true },
        orderBy: { isCover: "desc" },
        take: 1,
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return variants.map((variant) => ({
    id: variant.id,
    name: variant.name,
    sku: variant.sku,
    variantValue: variant.variantValue,
    price: Number(variant.sellingPrice),
    stock: variant.inventory?.availableQuantity ?? 0,
    image: variant.images[0]?.url ?? null,
    productGroupId: variant.productGroup.id,
    productTitle: variant.productGroup.title,
    productSlug: variant.productGroup.slug,
  }));
};

const validateTargets = async (
  storeId: string,
  data: {
    scope: "ALL" | "CATEGORIES" | "VARIANTS";
    categoryIds: string[];
    variantIds: string[];
  },
) => {
  const categoryIds = uniqueIds(data.categoryIds);
  const variantIds = uniqueIds(data.variantIds);

  if (data.scope === "CATEGORIES" && categoryIds.length > 0) {
    const categories = await prisma.category.findMany({
      where: {
        id: { in: categoryIds },
        OR: [
          { products: { some: { storeId } } },
          { children: { some: { products: { some: { storeId } } } } },
        ],
      },
      select: { id: true },
    });

    if (categories.length !== categoryIds.length) {
      throw new AppError(
        "One or more selected categories could not be found.",
        "CATEGORY_NOT_FOUND",
        404,
      );
    }
  }

  if (data.scope === "VARIANTS" && variantIds.length > 0) {
    const variants = await prisma.productVariant.findMany({
      where: {
        id: { in: variantIds },
        status: { not: "ARCHIVED" },
        productGroup: { storeId },
      },
      select: { id: true },
    });

    if (variants.length !== variantIds.length) {
      throw new AppError(
        "One or more selected product variants could not be found.",
        "PRODUCT_VARIANT_NOT_FOUND",
        404,
      );
    }
  }

  return { categoryIds, variantIds };
};

interface CouponWriteInput {
  name: string;
  code: string;
  description?: string;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  maxDiscountAmount?: number | null;
  scope: "ALL" | "CATEGORIES" | "VARIANTS";
  categoryIds?: string[];
  variantIds?: string[];
  startsAt?: Date | null;
  endsAt?: Date | null;
}

export const createCoupon = async (
  storeId: string,
  data: CouponWriteInput,
): Promise<CouponListItem> => {
  const targets = await validateTargets(storeId, {
    scope: data.scope,
    categoryIds: data.categoryIds ?? [],
    variantIds: data.variantIds ?? [],
  });

  const duplicate = await prisma.coupon.findFirst({
    where: { storeId, code: data.code, deletedAt: null },
    select: { id: true },
  });

  if (duplicate) {
    throw new AppError(
      "A coupon with this code already exists.",
      "COUPON_CODE_EXISTS",
      409,
    );
  }

  let coupon: CouponWithTargets;

  try {
    coupon = await prisma.$transaction(async (tx) => {
      const created = await tx.coupon.create({
        data: {
          storeId,
          name: data.name,
          code: data.code,
          description: data.description || null,
          discountType: data.discountType,
          discountValue: data.discountValue,
          maxDiscountAmount:
            data.discountType === "PERCENTAGE"
              ? (data.maxDiscountAmount ?? null)
              : null,
          scope: data.scope,
          startsAt: data.startsAt ?? null,
          endsAt: data.endsAt ?? null,
        },
      });

      if (data.scope === "CATEGORIES" && targets.categoryIds.length > 0) {
        await tx.couponCategory.createMany({
          data: targets.categoryIds.map((categoryId) => ({
            couponId: created.id,
            categoryId,
          })),
        });
      }

      if (data.scope === "VARIANTS" && targets.variantIds.length > 0) {
        await tx.couponVariant.createMany({
          data: targets.variantIds.map((variantId) => ({
            couponId: created.id,
            variantId,
          })),
        });
      }

      return tx.coupon.findUniqueOrThrow({
        where: { id: created.id },
        include: couponInclude,
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "A coupon with this code already exists.",
        "COUPON_CODE_EXISTS",
        409,
      );
    }
    throw error;
  }

  return serializeCoupon(coupon, emptyStats());
};

export const updateCoupon = async (
  storeId: string,
  couponId: string,
  data: CouponWriteInput,
): Promise<CouponListItem> => {
  const existing = await prisma.coupon.findFirst({
    where: { id: couponId, storeId, deletedAt: null },
    select: { id: true, startsAt: true, endsAt: true },
  });

  if (!existing) {
    throw new AppError("Coupon not found.", "COUPON_NOT_FOUND", 404);
  }

  const nextStartsAt = data.startsAt ?? null;
  const nextEndsAt = data.endsAt ?? null;
  const now = floorToMinute(new Date());

  if (
    nextStartsAt &&
    !sameTimestamp(nextStartsAt, existing.startsAt) &&
    floorToMinute(nextStartsAt).getTime() < now.getTime()
  ) {
    throw new AppError(
      "Start date and time cannot be in the past.",
      "VALIDATION_ERROR",
      400,
    );
  }

  if (
    nextEndsAt &&
    !sameTimestamp(nextEndsAt, existing.endsAt) &&
    floorToMinute(nextEndsAt).getTime() < now.getTime()
  ) {
    throw new AppError(
      "End date and time cannot be in the past.",
      "VALIDATION_ERROR",
      400,
    );
  }

  if (
    nextStartsAt &&
    nextEndsAt &&
    nextEndsAt.getTime() <= nextStartsAt.getTime()
  ) {
    throw new AppError(
      "End date must be after the start date.",
      "VALIDATION_ERROR",
      400,
    );
  }

  const targets = await validateTargets(storeId, {
    scope: data.scope,
    categoryIds: data.categoryIds ?? [],
    variantIds: data.variantIds ?? [],
  });

  const duplicate = await prisma.coupon.findFirst({
    where: {
      storeId,
      code: data.code,
      deletedAt: null,
      id: { not: couponId },
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new AppError(
      "A coupon with this code already exists.",
      "COUPON_CODE_EXISTS",
      409,
    );
  }

  let coupon: CouponWithTargets;

  try {
    coupon = await prisma.$transaction(async (tx) => {
      await tx.couponCategory.deleteMany({ where: { couponId } });
      await tx.couponVariant.deleteMany({ where: { couponId } });

      await tx.coupon.update({
        where: { id: couponId },
        data: {
          name: data.name,
          code: data.code,
          description: data.description || null,
          discountType: data.discountType,
          discountValue: data.discountValue,
          maxDiscountAmount:
            data.discountType === "PERCENTAGE"
              ? (data.maxDiscountAmount ?? null)
              : null,
          scope: data.scope,
          startsAt: nextStartsAt,
          endsAt: nextEndsAt,
        },
      });

      if (data.scope === "CATEGORIES" && targets.categoryIds.length > 0) {
        await tx.couponCategory.createMany({
          data: targets.categoryIds.map((categoryId) => ({
            couponId,
            categoryId,
          })),
        });
      }

      if (data.scope === "VARIANTS" && targets.variantIds.length > 0) {
        await tx.couponVariant.createMany({
          data: targets.variantIds.map((variantId) => ({
            couponId,
            variantId,
          })),
        });
      }

      return tx.coupon.findUniqueOrThrow({
        where: { id: couponId },
        include: couponInclude,
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "A coupon with this code already exists.",
        "COUPON_CODE_EXISTS",
        409,
      );
    }
    throw error;
  }

  return serializeCoupon(coupon, emptyStats());
};

export const setCouponStatus = async (
  storeId: string,
  couponId: string,
  isActive: boolean,
): Promise<{ id: string; isActive: boolean }> => {
  const result = await prisma.coupon.updateMany({
    where: { id: couponId, storeId, deletedAt: null },
    data: { isActive },
  });

  if (result.count === 0) {
    throw new AppError("Coupon not found.", "COUPON_NOT_FOUND", 404);
  }

  return { id: couponId, isActive };
};

export const deleteCoupon = async (
  storeId: string,
  couponId: string,
): Promise<{ id: string }> => {
  const coupon = await prisma.coupon.findFirst({
    where: { id: couponId, storeId, deletedAt: null },
    select: { id: true, code: true },
  });

  if (!coupon) {
    throw new AppError("Coupon not found.", "COUPON_NOT_FOUND", 404);
  }

  await prisma.$transaction([
    prisma.couponCategory.deleteMany({ where: { couponId: coupon.id } }),
    prisma.couponVariant.deleteMany({ where: { couponId: coupon.id } }),
    prisma.coupon.update({
      where: { id: coupon.id },
      data: {
        code: `${coupon.code.slice(0, 20)}-D-${coupon.id.slice(-8).toUpperCase()}`,
        isActive: false,
        deletedAt: new Date(),
      },
    }),
  ]);

  return { id: coupon.id };
};

export const getCouponStats = async (
  storeId: string,
  couponId: string,
  options: { productPage?: number; orderPage?: number; limit?: number } = {},
): Promise<CouponStatsDetail> => {
  const coupon = await prisma.coupon.findFirst({
    where: { id: couponId, storeId, deletedAt: null },
    include: couponInclude,
  });

  if (!coupon) {
    throw new AppError("Coupon not found.", "COUPON_NOT_FOUND", 404);
  }

  const normalizePage = (value?: number) => {
    const parsed = Math.trunc(Number(value));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  };
  const productPage = normalizePage(options.productPage);
  const orderPage = normalizePage(options.orderPage);
  const requestedLimit = Math.trunc(Number(options.limit));
  const limit =
    Number.isFinite(requestedLimit) && requestedLimit > 0
      ? Math.min(requestedLimit, 20)
      : 5;

  const range = await resolveStoreAnalyticsRange(storeId);
  const redemptionWhere: Prisma.CouponRedemptionWhereInput = {
    couponId,
    storeId,
    createdAt: { gte: range.start, lt: range.endExclusive },
    order: { status: { notIn: [...EXCLUDED_ORDER_STATUSES] } },
  };
  const itemWhere: Prisma.CouponRedemptionItemWhereInput = {
    couponId,
    redemption: {
      createdAt: { gte: range.start, lt: range.endExclusive },
      order: { status: { notIn: [...EXCLUDED_ORDER_STATUSES] } },
    },
  };
  const validOrderSql = Prisma.sql`
    ri."couponId" = ${couponId}
    AND r."storeId" = ${storeId}
    AND r."createdAt" >= ${range.start}
    AND r."createdAt" < ${range.endExclusive}
    AND o.status NOT IN ('CANCELLED', 'RETURNED')
  `;

  const [
    redemptionAggregate,
    itemAggregate,
    productCountRows,
    productRows,
    orderTotal,
    appliedOrders,
  ] = await Promise.all([
    prisma.couponRedemption.aggregate({
      where: redemptionWhere,
      _count: { _all: true },
      _sum: { discountAmount: true },
    }),
    prisma.couponRedemptionItem.aggregate({
      where: itemWhere,
      _sum: { quantity: true, lineTotal: true },
    }),
    prisma.$queryRaw<{ total: number }[]>(Prisma.sql`
      SELECT COUNT(*)::int AS total
      FROM (
        SELECT 1
        FROM "CouponRedemptionItem" ri
        JOIN "CouponRedemption" r ON r.id = ri."redemptionId"
        JOIN "Order" o ON o.id = r."orderId"
        WHERE ${validOrderSql}
        GROUP BY ri."productGroupId", ri."variantId"
      ) grouped
    `),
    prisma.$queryRaw<RawCouponProductStat[]>(Prisma.sql`
      SELECT
        ri."productGroupId",
        MAX(ri."productTitle") AS "productTitle",
        ri."variantId",
        MAX(ri."variantName") AS "variantName",
        MAX(ri.sku) AS sku,
        COALESCE(SUM(ri.quantity), 0)::int AS units,
        COUNT(DISTINCT ri."redemptionId")::int AS orders,
        COALESCE(SUM(ri."lineTotal"), 0) AS revenue,
        COALESCE(SUM(ri."discountAmount"), 0) AS "discountAmount"
      FROM "CouponRedemptionItem" ri
      JOIN "CouponRedemption" r ON r.id = ri."redemptionId"
      JOIN "Order" o ON o.id = r."orderId"
      WHERE ${validOrderSql}
      GROUP BY ri."productGroupId", ri."variantId"
      ORDER BY units DESC, "productTitle" ASC, ri."productGroupId" ASC, ri."variantId" ASC
      LIMIT ${limit} OFFSET ${(productPage - 1) * limit}
    `),
    prisma.couponRedemption.count({ where: redemptionWhere }),
    prisma.couponRedemption.findMany({
      where: redemptionWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (orderPage - 1) * limit,
      take: limit,
      select: {
        orderId: true,
        discountAmount: true,
        items: { select: { quantity: true } },
        order: {
          select: {
            orderNumber: true,
            status: true,
            totalAmount: true,
            createdAt: true,
            buyer: { select: { name: true, email: true } },
          },
        },
      },
    }),
  ]);

  const productTotal = Number(productCountRows[0]?.total ?? 0);
  const totals = {
    orders: redemptionAggregate._count._all,
    units: itemAggregate._sum.quantity ?? 0,
    discountAmount: round2(
      Number(redemptionAggregate._sum.discountAmount ?? 0),
    ),
    revenue: round2(Number(itemAggregate._sum.lineTotal ?? 0)),
  };

  return {
    coupon: serializeCoupon(coupon, {
      orders: totals.orders,
      units: totals.units,
      discountAmount: totals.discountAmount,
    }),
    totals,
    products: productRows.map((row) => ({
      productGroupId: row.productGroupId,
      productTitle: row.productTitle,
      variantId: row.variantId,
      variantName: row.variantName,
      sku: row.sku,
      units: Number(row.units),
      orders: Number(row.orders),
      revenue: round2(Number(row.revenue)),
      discountAmount: round2(Number(row.discountAmount)),
    })),
    appliedOrders: appliedOrders.map((row) => ({
      orderId: row.orderId,
      orderNumber: row.order.orderNumber,
      buyerName: row.order.buyer.name,
      buyerEmail: row.order.buyer.email,
      status: row.order.status,
      createdAt: row.order.createdAt.toISOString(),
      totalAmount: round2(Number(row.order.totalAmount)),
      discountAmount: round2(Number(row.discountAmount)),
      units: row.items.reduce((sum, item) => sum + item.quantity, 0),
    })),
    pagination: {
      products: {
        page: productPage,
        limit,
        total: productTotal,
        totalPages: Math.ceil(productTotal / limit),
      },
      orders: {
        page: orderPage,
        limit,
        total: orderTotal,
        totalPages: Math.ceil(orderTotal / limit),
      },
    },
  };
};
