import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";

export type CouponStatus = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "INACTIVE";
export type CouponStatusFilter = CouponStatus | "ALL";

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
          inventory: { select: { quantity: true } },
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

export interface CouponStatsDetail {
  coupon: CouponListItem;
  totals: CouponStats & { revenue: number };
  products: CouponProductStat[];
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
    stock: variant.inventory?.quantity ?? 0,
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
  const baseWhere: Prisma.CouponWhereInput = {
    storeId,
    deletedAt: null,
  };
  const where: Prisma.CouponWhereInput = {
    ...baseWhere,
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { code: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(status !== "ALL" ? statusWhere(status, now) : {}),
  };

  const [
    coupons,
    total,
    totalCoupons,
    active,
    scheduled,
    expired,
    inactive,
    orders,
    unitAggregate,
    discountAggregate,
  ] = await Promise.all([
    prisma.coupon.findMany({
      where,
      include: couponInclude,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.coupon.count({ where }),
    prisma.coupon.count({ where: baseWhere }),
    prisma.coupon.count({
      where: { ...baseWhere, ...statusWhere("ACTIVE", now) },
    }),
    prisma.coupon.count({
      where: { ...baseWhere, ...statusWhere("SCHEDULED", now) },
    }),
    prisma.coupon.count({
      where: { ...baseWhere, ...statusWhere("EXPIRED", now) },
    }),
    prisma.coupon.count({
      where: { ...baseWhere, ...statusWhere("INACTIVE", now) },
    }),
    prisma.couponRedemption.count({
      where: { storeId, coupon: { deletedAt: null } },
    }),
    prisma.couponRedemptionItem.aggregate({
      where: { coupon: { storeId, deletedAt: null } },
      _sum: { quantity: true },
    }),
    prisma.couponRedemption.aggregate({
      where: { storeId, coupon: { deletedAt: null } },
      _sum: { discountAmount: true },
    }),
  ]);

  const couponIds = coupons.map((coupon) => coupon.id);
  const [redemptionRows, itemRows] = await Promise.all([
    couponIds.length
      ? prisma.couponRedemption.groupBy({
          by: ["couponId"],
          where: { couponId: { in: couponIds } },
          _count: { _all: true },
          _sum: { discountAmount: true },
        })
      : Promise.resolve([]),
    couponIds.length
      ? prisma.couponRedemptionItem.groupBy({
          by: ["couponId"],
          where: { couponId: { in: couponIds } },
          _sum: { quantity: true },
        })
      : Promise.resolve([]),
  ]);

  const orderMap = new Map(
    redemptionRows.map((row) => [
      row.couponId,
      {
        orders: row._count._all,
        discountAmount: Number(row._sum.discountAmount ?? 0),
      },
    ]),
  );
  const unitMap = new Map(
    itemRows.map((row) => [row.couponId, row._sum.quantity ?? 0]),
  );

  return {
    coupons: coupons.map((coupon) =>
      serializeCoupon(coupon, {
        orders: orderMap.get(coupon.id)?.orders ?? 0,
        units: unitMap.get(coupon.id) ?? 0,
        discountAmount: orderMap.get(coupon.id)?.discountAmount ?? 0,
      }),
    ),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    summary: {
      total: totalCoupons,
      active,
      scheduled,
      expired,
      inactive,
      orders,
      units: unitAggregate._sum.quantity ?? 0,
      discountAmount: round2(Number(discountAggregate._sum.discountAmount ?? 0)),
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
      inventory: { select: { quantity: true } },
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
    stock: variant.inventory?.quantity ?? 0,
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
): Promise<CouponStatsDetail> => {
  const coupon = await prisma.coupon.findFirst({
    where: { id: couponId, storeId, deletedAt: null },
    include: couponInclude,
  });

  if (!coupon) {
    throw new AppError("Coupon not found.", "COUPON_NOT_FOUND", 404);
  }

  const [redemptionAggregate, itemAggregate, productRows] = await Promise.all([
    prisma.couponRedemption.aggregate({
      where: { couponId, storeId },
      _count: { _all: true },
      _sum: { discountAmount: true },
    }),
    prisma.couponRedemptionItem.aggregate({
      where: { couponId },
      _sum: { quantity: true, lineTotal: true },
    }),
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
      WHERE ri."couponId" = ${couponId} AND r."storeId" = ${storeId}
      GROUP BY ri."productGroupId", ri."variantId"
      ORDER BY units DESC, "productTitle" ASC
    `),
  ]);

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
  };
};
