import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { syncProductCacheAndSearch } from "./product-cache.service.js";

export interface DiscountVariant {
  id: string;
  name: string;
  variantType: string | null;
  variantValue: string | null;
  sku: string;
  actualPrice: number;
  sellingPrice: number;
  discountPercent: number;
  image: string | null;
}

export interface DiscountProductGroup {
  id: string;
  title: string;
  brand: string;
  categoryName: string;
  image: string | null;
  variants: DiscountVariant[];
}

export interface DiscountCatalog {
  groups: DiscountProductGroup[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totalGroups: number;
  totalVariants: number;
}

export interface GetDiscountsOptions {
  page: number;
  limit: number;
  search?: string;
}

export interface UpdateVariantDiscountInput {
  actualPrice?: number;
  sellingPrice?: number;
  discountPercent?: number;
}

const variantSelect = {
  id: true,
  name: true,
  variantType: true,
  variantValue: true,
  sku: true,
  actualPrice: true,
  sellingPrice: true,
  images: {
    orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
    take: 1,
    select: { url: true },
  },
} satisfies Prisma.ProductVariantSelect;

type DiscountVariantRow = Prisma.ProductVariantGetPayload<{
  select: typeof variantSelect;
}>;

const roundTwo = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const discountPercentFor = (actualPrice: number, sellingPrice: number) => {
  if (actualPrice <= 0) return 0;
  return Math.max(
    0,
    roundTwo(((actualPrice - sellingPrice) / actualPrice) * 100),
  );
};

const serializeVariant = (variant: DiscountVariantRow): DiscountVariant => {
  const actualPrice = Number(variant.actualPrice);
  const sellingPrice = Number(variant.sellingPrice);

  return {
    id: variant.id,
    name: variant.name,
    variantType: variant.variantType ?? null,
    variantValue: variant.variantValue ?? null,
    sku: variant.sku,
    actualPrice,
    sellingPrice,
    discountPercent: discountPercentFor(actualPrice, sellingPrice),
    image: variant.images[0]?.url ?? null,
  };
};

const matchesSearch = (value: string | null | undefined, search: string) =>
  Boolean(value && value.toLowerCase().includes(search));

export const getDiscounts = async (
  storeId: string,
  options: GetDiscountsOptions,
): Promise<DiscountCatalog> => {
  const { page, limit } = options;
  const search = options.search?.trim();
  const searchTerm = search?.toLowerCase() ?? "";
  const skip = (page - 1) * limit;
  const searchFilter = search
    ? Prisma.sql`AND (
        strpos(lower(pg.title), lower(${search})) > 0
        OR strpos(lower(pg.brand), lower(${search})) > 0
        OR strpos(lower(cat.name), lower(${search})) > 0
        OR strpos(lower(COALESCE(parent.name, '')), lower(${search})) > 0
        OR EXISTS (
          SELECT 1
          FROM "ProductVariant" sv
          WHERE sv."productGroupId" = pg.id
            AND (
              strpos(lower(sv.name), lower(${search})) > 0
              OR strpos(lower(sv.sku), lower(${search})) > 0
              OR strpos(lower(COALESCE(sv."variantValue", '')), lower(${search})) > 0
              OR strpos(lower(COALESCE(sv."variantType", '')), lower(${search})) > 0
            )
        )
      )`
    : Prisma.empty;

  const rows = await prisma.$queryRaw<
    Array<{
      total: number;
      total_groups: number;
      total_variants: number;
      groups:
        | Array<{
            id: string;
            title: string;
            brand: string;
            category_name: string;
            variants:
              | Array<{
                  id: string;
                  name: string;
                  variantType: string | null;
                  variantValue: string | null;
                  sku: string;
                  actualPrice: number | string;
                  sellingPrice: number | string;
                  image: string | null;
                }>
              | null;
          }>
        | null;
    }>
  >(Prisma.sql`
    WITH filtered_groups AS (
      SELECT
        pg.id,
        pg.title,
        pg.brand,
        cat.name AS category_name,
        parent.name AS parent_name
      FROM "ProductGroup" pg
      JOIN "Category" cat ON cat.id = pg."categoryId"
      LEFT JOIN "Category" parent ON parent.id = cat."parentId"
      WHERE pg."storeId" = ${storeId}
        ${searchFilter}
    ),
    page_groups AS (
      SELECT *
      FROM filtered_groups
      ORDER BY title ASC, id ASC
      LIMIT ${limit}::int OFFSET ${skip}::int
    ),
    page_variants AS (
      SELECT
        pg.id AS group_id,
        json_agg(
          json_build_object(
            'id', v.id,
            'name', v.name,
            'variantType', v."variantType",
            'variantValue', v."variantValue",
            'sku', v.sku,
            'actualPrice', v."actualPrice",
            'sellingPrice', v."sellingPrice",
            'image', (
              SELECT img.url
              FROM "ProductImage" img
              WHERE img."productVariantId" = v.id
              ORDER BY img."isCover" DESC, img."createdAt" ASC
              LIMIT 1
            )
          )
          ORDER BY v."createdAt" ASC, v.id ASC
        ) FILTER (WHERE v.id IS NOT NULL) AS variants
      FROM page_groups pg
      LEFT JOIN "ProductVariant" v ON v."productGroupId" = pg.id
      GROUP BY pg.id
    )
    SELECT
      (
        SELECT count(*)::int
        FROM filtered_groups
      ) AS total,
      (
        SELECT count(*)::int
        FROM "ProductGroup" g
        WHERE g."storeId" = ${storeId}
      ) AS total_groups,
      (
        SELECT count(*)::int
        FROM "ProductVariant" gv
        JOIN "ProductGroup" g ON g.id = gv."productGroupId"
        WHERE g."storeId" = ${storeId}
      ) AS total_variants,
      COALESCE((
        SELECT json_agg(
          json_build_object(
            'id', pg.id,
            'title', pg.title,
            'brand', pg.brand,
            'category_name', CASE
              WHEN pg.parent_name IS NOT NULL
                THEN pg.parent_name || ' / ' || pg.category_name
              ELSE pg.category_name
            END,
            'variants', COALESCE(pv.variants, '[]'::json)
          )
          ORDER BY pg.title ASC, pg.id ASC
        )
        FROM page_groups pg
        LEFT JOIN page_variants pv ON pv.group_id = pg.id
      ), '[]'::json) AS groups
  `);

  const result = rows[0];
  const groups: DiscountProductGroup[] = (result?.groups ?? []).map((group) => {
    const categoryName = group.category_name;
    const allVariants: DiscountVariant[] = (group.variants ?? []).map(
      (variant) => {
        const actualPrice = Number(variant.actualPrice);
        const sellingPrice = Number(variant.sellingPrice);
        return {
          id: variant.id,
          name: variant.name,
          variantType: variant.variantType ?? null,
          variantValue: variant.variantValue ?? null,
          sku: variant.sku,
          actualPrice,
          sellingPrice,
          discountPercent: discountPercentFor(actualPrice, sellingPrice),
          image: variant.image ?? null,
        };
      },
    );
    const groupMatches =
      !searchTerm ||
      matchesSearch(group.title, searchTerm) ||
      matchesSearch(group.brand, searchTerm) ||
      matchesSearch(categoryName, searchTerm);
    const variants = groupMatches
      ? allVariants
      : allVariants.filter(
          (variant) =>
            matchesSearch(variant.name, searchTerm) ||
            matchesSearch(variant.sku, searchTerm) ||
            matchesSearch(variant.variantValue, searchTerm) ||
            matchesSearch(variant.variantType, searchTerm),
        );

    return {
      id: group.id,
      title: group.title,
      brand: group.brand,
      categoryName,
      image: allVariants.find((variant) => variant.image)?.image ?? null,
      variants,
    };
  });
  const total = result?.total ?? 0;

  return {
    groups,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    totalGroups: result?.total_groups ?? 0,
    totalVariants: result?.total_variants ?? 0,
  };
};

export const updateVariantDiscount = async (
  storeId: string,
  variantId: string,
  input: UpdateVariantDiscountInput,
): Promise<DiscountVariant> => {
  const existing = await prisma.productVariant.findFirst({
    where: {
      id: variantId,
      productGroup: { storeId },
    },
    select: {
      ...variantSelect,
      productGroupId: true,
      productGroup: { select: { slug: true } },
    },
  });

  if (!existing) {
    throw new AppError("Product variant not found.", "PRODUCT_NOT_FOUND", 404);
  }

  const currentActual = roundTwo(Number(existing.actualPrice));
  const currentSelling = roundTwo(Number(existing.sellingPrice));
  const actualPrice = roundTwo(input.actualPrice ?? currentActual);

  let sellingPrice: number;
  if (input.sellingPrice !== undefined) {
    sellingPrice = roundTwo(input.sellingPrice);
  } else if (input.discountPercent !== undefined) {
    sellingPrice = roundTwo(
      actualPrice * (1 - input.discountPercent / 100),
    );
  } else {
    sellingPrice = currentSelling;
  }

  if (actualPrice < 0 || sellingPrice < 0) {
    throw new AppError(
      "Prices cannot be negative.",
      "INVALID_PRICE",
      400,
    );
  }

  if (sellingPrice > actualPrice) {
    throw new AppError(
      "Selling price cannot be greater than the actual price.",
      "INVALID_PRICE",
      400,
    );
  }

  if (actualPrice === currentActual && sellingPrice === currentSelling) {
    return serializeVariant(existing);
  }

  const updated = await prisma.productVariant.update({
    where: { id: variantId },
    data: { actualPrice, sellingPrice },
    select: variantSelect,
  });

  await syncProductCacheAndSearch(existing.productGroupId, {
    oldSlug: existing.productGroup.slug,
  });

  return serializeVariant(updated);
};
