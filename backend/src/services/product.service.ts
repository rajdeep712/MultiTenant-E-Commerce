import { randomUUID } from "crypto";
import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { uploadImage } from "../utils/cloudinary/uploadImage.js";
import { deleteImages } from "../utils/cloudinary/deleteImages.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";
import { getTaxonomyCategoryOrder } from "../config/categoryTaxonomy.js";
import {
  getCategorySizeConfig,
  POPULAR_BRANDS,
} from "../config/sizeChartCatalog.js";
import { deriveStockStatus, type StockStatus } from "../utils/stockStatus.js";
import { claimSizeSku, loadTakenSkus } from "../utils/sizeSku.js";
import {
  effectiveSizePrices,
  isSizeVariantType,
  sizePriceOverride,
} from "../utils/sizePricing.js";
import type {
  ProductSizeConfigInput,
  VariantSizeInput,
} from "../utils/sizeChartSchema.js";
import {
  resolveProductSizeConfig,
  type ResolvedProductSizeConfig,
} from "./sizeChart.service.js";
import {
  syncProductCacheAndSearch,
  syncProductCacheBatch,
} from "./product-cache.service.js";
import { queueStoreRatingRecompute } from "./storeRating.service.js";

const generateSku = () => `MKT-${randomUUID().slice(0, 8).toUpperCase()}`;

interface VariantInput {
  variantType?: string;
  variantValue?: string;
  name?: string;
  sku?: string;
  actualPrice: number;
  sellingPrice: number;
  returnPeriodDays?: 0 | 7 | 14;
  specifications?: Record<string, Record<string, string>>;
  quantity?: number;
  lowStockThreshold?: number;
  nestedSizeEnabled?: boolean;
  sizes?: VariantSizeInput[];
  imageCount?: number;
}

interface CreateProductInput {
  title: string;
  brand: string;
  categoryId: string;
  description?: string;
  shippingWeight: number;
  tags?: string[];
  seoTitle?: string;
  seoDescription?: string;
  manufacturer?: Record<string, Record<string, string>>;
  warranty?: Record<string, string>;
  hasVariants: boolean;
  status?: "DRAFT" | "PUBLISHED";
  groupId?: string;
  singleVariant?: VariantInput;
  variants?: VariantInput[];
  sizeConfig?: ProductSizeConfigInput;
}

type StockSizeConfig = Pick<ResolvedProductSizeConfig, "selectedSizes">;

const variantUsesNestedSizes = (variant: {
  variantType?: string | null;
  nestedSizeEnabled?: boolean | null;
}): boolean =>
  Boolean(variant.nestedSizeEnabled && !isSizeVariantType(variant.variantType));

const normalizeVariantType = (value?: string | null): string =>
  (value ?? "").trim().toLowerCase();

const assertUniformVariantTypes = (
  variants: Array<{ variantType?: string | null }>,
) => {
  if (variants.length <= 1) return;
  const expected = normalizeVariantType(variants[0].variantType);
  const mismatch = variants.some(
    (variant) => normalizeVariantType(variant.variantType) !== expected,
  );
  if (mismatch) {
    throw new AppError(
      "All variants in a product must use the same variant type.",
      "VARIANT_TYPE_MISMATCH",
      400,
    );
  }
};

const assertNestedStockAvailable = (
  requested: boolean,
  sizeConfig:
    | {
        useSizeChart?: boolean;
        selectedSizes: string[];
      }
    | null
    | undefined,
  nestedSizeAllowed: boolean,
) => {
  if (!requested) return;
  if (!sizeConfig?.useSizeChart || sizeConfig.selectedSizes.length === 0) {
    throw new AppError(
      "Select at least one size before enabling size-level stock.",
      "SIZE_CHART_SIZES_REQUIRED",
      400,
    );
  }
  if (!nestedSizeAllowed) {
    throw new AppError(
      "Size-level stock is not available for this product's chart.",
      "NESTED_SIZE_STOCK_UNSUPPORTED",
      400,
    );
  }
};

interface ResolvedVariantStock {
  quantity: number;
  lowStockThreshold: number;
  variantStatus: StockStatus;
  sizes: Array<{
    label: string;
    quantity: number;
    lowStockThreshold: number;
    variantStatus: StockStatus;
    sortOrder: number;
    sellingPrice: number;
    actualPrice: number;
    sellingPriceOverride: number | null;
    actualPriceOverride: number | null;
  }>;
}

const roundMoney = (value: number): number => Math.round(value * 100) / 100;

const resolveVariantStock = (
  variant: {
    variantType?: string | null;
    nestedSizeEnabled?: boolean;
    quantity?: number;
    lowStockThreshold?: number;
    sizes?: VariantSizeInput[];
    sellingPrice?: number;
    actualPrice?: number;
  },
  sizeConfig: StockSizeConfig | null | undefined,
): ResolvedVariantStock => {
  const threshold = Math.max(0, Math.trunc(variant.lowStockThreshold ?? 5));

  if (!variantUsesNestedSizes(variant)) {
    const quantity = Math.max(0, Math.trunc(variant.quantity ?? 0));
    return {
      quantity,
      lowStockThreshold: threshold,
      variantStatus: deriveStockStatus(quantity, threshold),
      sizes: [],
    };
  }

  if (!sizeConfig || sizeConfig.selectedSizes.length === 0) {
    throw new AppError(
      "Select at least one size before enabling size-level stock.",
      "SIZE_CHART_SIZES_REQUIRED",
      400,
    );
  }

  const incoming = new Map<string, VariantSizeInput>();
  for (const entry of variant.sizes ?? []) {
    const label = entry.label.trim();
    if (!sizeConfig.selectedSizes.includes(label)) {
      throw new AppError(
        `Size "${label}" is not enabled on this product.`,
        "SIZE_CHART_SIZE_INVALID",
        400,
      );
    }
    if (incoming.has(label)) {
      throw new AppError(
        `Duplicate stock entry for size "${label}".`,
        "SIZE_STOCK_DUPLICATE",
        400,
      );
    }
    incoming.set(label, entry);
  }

  const baseSellingPrice = Math.max(
    0,
    roundMoney(variant.sellingPrice ?? 0),
  );
  const baseActualPrice = Math.max(
    0,
    roundMoney(variant.actualPrice ?? baseSellingPrice),
  );

  const sizes = sizeConfig.selectedSizes.map((label, index) => {
    const entry = incoming.get(label);
    const quantity = Math.max(0, Math.trunc(entry?.quantity ?? 0));
    const sizeThreshold = Math.max(
      0,
      Math.trunc(entry?.lowStockThreshold ?? threshold),
    );
    const prices = effectiveSizePrices(
      {
        sellingPrice: baseSellingPrice,
        actualPrice: baseActualPrice,
      },
      {
        sellingPrice: entry?.sellingPrice,
        actualPrice: entry?.actualPrice,
      },
    );
    return {
      label,
      quantity,
      lowStockThreshold: sizeThreshold,
      variantStatus: deriveStockStatus(quantity, sizeThreshold),
      sortOrder: index,
      sellingPrice: prices.sellingPrice,
      actualPrice: prices.actualPrice,
      sellingPriceOverride: sizePriceOverride(
        entry?.sellingPrice,
        baseSellingPrice,
      ),
      actualPriceOverride: sizePriceOverride(
        entry?.actualPrice,
        baseActualPrice,
      ),
    };
  });
  const quantity = sizes.reduce((sum, entry) => sum + entry.quantity, 0);

  return {
    quantity,
    lowStockThreshold: threshold,
    variantStatus: deriveStockStatus(quantity, threshold),
    sizes,
  };
};

const sizeConfigData = (config: ResolvedProductSizeConfig) => ({
  chartId: config.chartId,
  chartVersion: config.chartVersion,
  useSizeChart: config.useSizeChart,
  templateKey: config.templateKey,
  sizeSystem: config.sizeSystem,
  subtype: config.subtype,
  selectedSizes: config.selectedSizes,
  nestedSizeEnabled: config.nestedSizeEnabled,
  chartSnapshot: config.chartSnapshot,
});

const syncProductSizeConfigSummary = async (
  tx: Prisma.TransactionClient,
  groupId: string,
) => {
  const nestedCount = await tx.productVariant.count({
    where: { productGroupId: groupId, nestedSizeEnabled: true },
  });
  await tx.productSizeConfig.updateMany({
    where: { productGroupId: groupId },
    data: { nestedSizeEnabled: nestedCount > 0 },
  });
};

const mapSizeConfigResponse = (
  config:
    | {
        useSizeChart: boolean;
        chartId: string | null;
        chartVersion: number | null;
        templateKey: string | null;
        sizeSystem: string | null;
        subtype: string | null;
        selectedSizes: string[];
        nestedSizeEnabled: boolean;
        chartSnapshot: Prisma.JsonValue | typeof Prisma.JsonNull | null;
      }
    | null
    | undefined,
) => {
  if (!config) return null;
  return {
    useSizeChart: config.useSizeChart,
    chartId: config.chartId,
    chartVersion: config.chartVersion,
    templateKey: config.templateKey,
    sizeSystem: config.sizeSystem,
    subtype: config.subtype,
    selectedSizes: config.selectedSizes,
    nestedSizeEnabled: config.nestedSizeEnabled,
    chart:
      config.chartSnapshot && typeof config.chartSnapshot === "object"
        ? config.chartSnapshot
        : null,
  };
};

const mapVariantSizes = (
  sizes:
    | Array<{
        sku: string;
        sizeLabel: string;
        quantity: number;
        lowStockThreshold: number;
        sortOrder: number;
        sellingPrice?: unknown;
        actualPrice?: unknown;
      }>
    | null
    | undefined,
  variantPrices: { sellingPrice: unknown; actualPrice: unknown },
) =>
  (sizes ?? []).map((entry) => {
    const prices = effectiveSizePrices(variantPrices, entry);
    return {
      sku: entry.sku,
      label: entry.sizeLabel,
      quantity: entry.quantity,
      lowStockThreshold: entry.lowStockThreshold,
      variantStatus: deriveStockStatus(entry.quantity, entry.lowStockThreshold),
      sortOrder: entry.sortOrder,
      sellingPrice: prices.sellingPrice,
      actualPrice: prices.actualPrice,
    };
  });

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .substring(0, 200) || "product";
}

export const createProduct = async (
  storeId: string,
  data: CreateProductInput,
  filesByVariant: Express.Multer.File[][],
  options: { skipCacheInvalidation?: boolean } = {},
) => {
  const slug = slugify(data.title);

  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
  });
  if (!category) {
    return errorResponse("Category not found.", "CATEGORY_NOT_FOUND", 404);
  }
  if (category.type !== "LEAF") {
    return errorResponse(
      "Choose a subcategory instead of a top-level category.",
      "CATEGORY_NOT_LEAF",
      400,
    );
  }

  let existingGroupType = "";
  if (data.groupId) {
    const target = await prisma.productGroup.findFirst({
      where: { id: data.groupId, storeId },
      select: {
        id: true,
        variants: { select: { variantType: true } },
      },
    });
    if (!target) {
      return errorResponse(
        "Product group not found.",
        "PRODUCT_GROUP_NOT_FOUND",
        404,
      );
    }
    existingGroupType =
      target.variants
        .map((variant) => normalizeVariantType(variant.variantType))
        .find(Boolean) ?? "";
  } else {
    const existing = await prisma.productGroup.findUnique({ where: { slug } });
    if (existing) {
      return errorResponse(
        "A product with this title already exists (duplicate slug).",
        "SLUG_EXISTS",
        409,
      );
    }
  }

  const variants = data.hasVariants
    ? data.variants || []
    : data.singleVariant
      ? [data.singleVariant]
      : [];

  if (variants.length === 0) {
    return errorResponse("At least one variant is required.", "NO_VARIANTS", 400);
  }

  if (!data.hasVariants && data.sizeConfig?.useSizeChart) {
    return errorResponse(
      "Turn on variants before using a size chart.",
      "SIZE_CHART_REQUIRES_VARIANTS",
      400,
    );
  }

  if (
    variants.some(
      (variant) =>
        normalizeVariantType(variant.variantType) !==
        normalizeVariantType(variants[0].variantType),
    )
  ) {
    return errorResponse(
      "All variants in a product must use the same variant type.",
      "VARIANT_TYPE_MISMATCH",
      400,
    );
  }

  if (
    existingGroupType &&
    variants.some(
      (variant) =>
        normalizeVariantType(variant.variantType) !== existingGroupType,
    )
  ) {
    return errorResponse(
      "New variants must use the same variant type as this product.",
      "VARIANT_TYPE_MISMATCH",
      400,
    );
  }

  if (
    variants.some((variant) => isSizeVariantType(variant.variantType)) &&
    data.sizeConfig?.useSizeChart
  ) {
    return errorResponse(
      "Size charts cannot be used when the variant type is Size.",
      "SIZE_CHART_UNSUPPORTED_FOR_SIZE_VARIANT",
      400,
    );
  }

  const resolvedSizeConfig = await resolveProductSizeConfig(
    storeId,
    category.slug,
    data.sizeConfig,
  );
  const fallbackNestedSizeEnabled = Boolean(
    resolvedSizeConfig?.nestedSizeEnabled,
  );
  const variantNestedFlags = variants.map((variant) =>
    Boolean(
      !isSizeVariantType(variant.variantType) &&
        (variant.nestedSizeEnabled ?? fallbackNestedSizeEnabled),
    ),
  );
  const variantStocks = variants.map((variant, index) => {
    const nestedSizeEnabled = variantNestedFlags[index];
    assertNestedStockAvailable(
      nestedSizeEnabled,
      resolvedSizeConfig,
      Boolean(resolvedSizeConfig?.nestedSizeAllowed),
    );
    return resolveVariantStock(
      {
        ...variant,
        nestedSizeEnabled,
      },
      resolvedSizeConfig,
    );
  });
  const effectiveSizeConfig = resolvedSizeConfig
    ? {
        ...resolvedSizeConfig,
        nestedSizeEnabled: variantNestedFlags.some(Boolean),
      }
    : null;

  // Upload all images to Cloudinary grouped by variant index
  const uploadedGrouped: { url: string; publicId: string }[][] = [];
  for (let vi = 0; vi < variants.length; vi++) {
    const variantFiles = filesByVariant[vi] || [];
    const uploads = await Promise.all(
      variantFiles.map((file) => uploadImage(file.buffer, "product-images")),
    );
    uploadedGrouped.push(uploads);
  }

  // Create everything in a transaction
  const product = await prisma.$transaction(async (tx) => {
    const takenSizeSkus = await loadTakenSkus(tx);
    const plannedVariantSkus = variants.map(
      (variant) => variant.sku?.trim() || generateSku(),
    );
    for (const sku of plannedVariantSkus) {
      takenSizeSkus.add(sku.toUpperCase());
    }
    const groupFields = {
      categoryId: data.categoryId,
      title: data.title,
      brand: data.brand,
      seoTitle: data.seoTitle || null,
      seoDescription: data.seoDescription || null,
      description: data.description || null,
      shippingWeight: data.shippingWeight,
      tags: data.tags || [],
      manufacturer:
        data.manufacturer && Object.keys(data.manufacturer).length > 0
          ? (data.manufacturer as Prisma.InputJsonValue)
          : undefined,
      warranty:
        data.warranty && Object.keys(data.warranty).length > 0
          ? (data.warranty as Prisma.InputJsonValue)
          : undefined,
      status: data.status || "DRAFT",
    };

    // A duplicate adds variants to an existing group. Keep that group's status
    // as it is, then sync it from all its variants.
    const { status: groupStatus, ...groupEditFields } = groupFields;

    const group = data.groupId
      ? await tx.productGroup.update({
          where: { id: data.groupId },
          data: { ...groupEditFields, hasVariants: true },
        })
      : await tx.productGroup.create({
          data: {
            ...groupFields,
            status: groupStatus,
            storeId,
            slug,
            hasVariants: data.hasVariants,
          },
        });

    if (effectiveSizeConfig) {
      await tx.productSizeConfig.upsert({
        where: { productGroupId: group.id },
        update: sizeConfigData(effectiveSizeConfig),
        create: {
          productGroupId: group.id,
          ...sizeConfigData(effectiveSizeConfig),
        },
      });
    }

    for (let vi = 0; vi < variants.length; vi++) {
      const v = variants[vi];
      const stock = variantStocks[vi];
      const variantName =
        v.name ||
        (v.variantValue ? `${data.title} - ${v.variantValue}` : data.title);
      const variantSku = plannedVariantSkus[vi];
      const sizeSkus = new Map(
        stock.sizes.map((entry) => [
          entry.label,
          claimSizeSku(variantSku, entry.label, takenSizeSkus),
        ]),
      );

      const variant = await tx.productVariant.create({
        data: {
          productGroupId: group.id,
          sku: variantSku,
          name: variantName,
          variantType: v.variantType || null,
          variantValue: v.variantValue || null,
          actualPrice: v.actualPrice,
          sellingPrice: v.sellingPrice,
          returnPeriodDays: v.returnPeriodDays ?? 7,
          specifications: (v.specifications || undefined) as any,
          nestedSizeEnabled: variantNestedFlags[vi],
          variantStatus: stock.variantStatus,
          // Each variant keeps its own status. A DRAFT product must not
          // create PUBLISHED variants.
          status: data.status || "DRAFT",
        },
      });

      await tx.inventory.create({
        data: {
          productVariantId: variant.id,
          quantity: stock.quantity,
          lowStockThreshold: stock.lowStockThreshold,
        },
      });

      if (stock.sizes.length > 0) {
        await tx.variantSizeInventory.createMany({
          data: stock.sizes.map((entry) => ({
            productVariantId: variant.id,
            sku: sizeSkus.get(entry.label) as string,
            chartId: resolvedSizeConfig?.chartId ?? null,
            sizeLabel: entry.label,
            quantity: entry.quantity,
            lowStockThreshold: entry.lowStockThreshold,
            variantStatus: entry.variantStatus,
            sortOrder: entry.sortOrder,
            sellingPrice: entry.sellingPriceOverride,
            actualPrice: entry.actualPriceOverride,
          })),
        });
      }

      const images = uploadedGrouped[vi] || [];
      for (let ii = 0; ii < images.length; ii++) {
        await tx.productImage.create({
          data: {
            productVariantId: variant.id,
            publicId: images[ii].publicId,
            url: images[ii].url,
            isCover: ii === 0,
          },
        });
      }
    }

    if (effectiveSizeConfig) {
      if (data.groupId) {
        await syncGroupSizeInventories(tx, group.id, effectiveSizeConfig);
      }
      await syncProductSizeConfigSummary(tx, group.id);
    }

    await syncProductGroups(tx, [group.id]);

    return tx.productGroup.findUnique({
      where: { id: group.id },
      include: {
        variants: {
          include: {
            images: { orderBy: { createdAt: "asc" } },
            inventory: true,
            sizeInventories: { orderBy: { sortOrder: "asc" } },
          },
          orderBy: { createdAt: "asc" },
        },
        sizeConfig: true,
        category: true,
      },
    });
  });

  if (
    product &&
    !options.skipCacheInvalidation &&
    product.status === "PUBLISHED"
  ) {
    await syncProductCacheAndSearch(product.id);
    queueStoreRatingRecompute(storeId, "product_created");
  }

  return successResponse("Product created successfully.", product, 201);
};

export type ProductListStatus =
  | "PUBLISHED"
  | "DRAFT"
  | "OUT_OF_STOCK"
  | "ARCHIVED";

export interface ProductListOptions {
  page: number;
  limit: number;
  status?: ProductListStatus;
  search?: string;
  categoryId?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface ProductVariantListSize {
  sku: string;
  label: string;
  quantity: number;
  lowStockThreshold: number;
  variantStatus: StockStatus;
  sortOrder: number;
  sellingPrice: number;
  actualPrice: number;
}

export interface ProductVariantRow {
  id: string;
  groupId: string;
  title: string;
  name: string;
  variantValue: string | null;
  sku: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  categoryGroupName: string | null;
  price: number;
  compareAtPrice: number;
  stock: number;
  lowStockThreshold: number;
  sales: number;
  status: ProductListStatus;
  variantStatus: string;
  image: string | null;
  createdAt: string;
  sizes: ProductVariantListSize[];
}

export interface ProductListPage {
  products: ProductVariantRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: {
    all: number;
    PUBLISHED: number;
    DRAFT: number;
    OUT_OF_STOCK: number;
    ARCHIVED: number;
  };
}

export const statusWhere = (
  status: ProductListStatus,
): Prisma.ProductVariantWhereInput => {
  if (status === "ARCHIVED") {
    return {
      OR: [
        { status: "ARCHIVED" },
        { productGroup: { status: "ARCHIVED" } },
      ],
    };
  }

  if (status === "DRAFT") {
    return {
      status: { not: "ARCHIVED" },
      productGroup: { status: { not: "ARCHIVED" } },
      OR: [
        { status: "DRAFT" },
        { productGroup: { status: "DRAFT" } },
      ],
    };
  }

  if (status === "OUT_OF_STOCK") {
    return {
      status: "PUBLISHED",
      productGroup: { status: "PUBLISHED" },
      OR: [
        { variantStatus: "OUT_OF_STOCK" },
        { inventory: { is: { availableQuantity: { lte: 0 } } } },
        { inventory: { is: null } },
      ],
    };
  }

  return {
    status: "PUBLISHED",
    variantStatus: { not: "OUT_OF_STOCK" },
    productGroup: { status: "PUBLISHED" },
    inventory: { is: { availableQuantity: { gt: 0 } } },
  };
};

export const buildSearchWhere = (
  search: string,
): Prisma.ProductVariantWhereInput => ({
  OR: [
    { name: { contains: search, mode: "insensitive" } },
    { sku: { contains: search, mode: "insensitive" } },
    {
      sizeInventories: {
        some: { sku: { contains: search, mode: "insensitive" } },
      },
    },
    {
      productGroup: {
        title: { contains: search, mode: "insensitive" },
      },
    },
    {
      productGroup: {
        brand: { contains: search, mode: "insensitive" },
      },
    },
    { productGroup: { tags: { has: search } } },
  ],
});

const deriveStatus = (row: {
  status: string;
  variantStatus: string;
  groupStatus: string;
  quantity: number;
}): ProductListStatus => {
  if (row.status === "ARCHIVED" || row.groupStatus === "ARCHIVED") {
    return "ARCHIVED";
  }
  if (row.status === "DRAFT" || row.groupStatus === "DRAFT") {
    return "DRAFT";
  }
  if (row.variantStatus === "OUT_OF_STOCK" || row.quantity <= 0) {
    return "OUT_OF_STOCK";
  }
  return "PUBLISHED";
};

export const getProducts = async (
  storeId: string,
  options: ProductListOptions,
): Promise<ProductListPage> => {
  const { page, limit, status, search, categoryId, brand, minPrice, maxPrice } =
    options;
  const offset = (page - 1) * limit;

  const filters = [
    Prisma.sql`pg."storeId" = ${storeId}`,
    categoryId
      ? Prisma.sql`AND pg."categoryId" = ${categoryId}`
      : Prisma.empty,
    brand ? Prisma.sql`AND pg.brand = ${brand}` : Prisma.empty,
    minPrice !== undefined
      ? Prisma.sql`AND pv."sellingPrice" >= ${minPrice}`
      : Prisma.empty,
    maxPrice !== undefined
      ? Prisma.sql`AND pv."sellingPrice" <= ${maxPrice}`
      : Prisma.empty,
    search
      ? Prisma.sql`AND (
          strpos(lower(pv.name), lower(${search})) > 0
          OR strpos(lower(pv.sku), lower(${search})) > 0
          OR EXISTS (
            SELECT 1
            FROM "VariantSizeInventory" size_search
            WHERE size_search."productVariantId" = pv.id
              AND strpos(lower(size_search.sku), lower(${search})) > 0
          )
          OR strpos(lower(pg.title), lower(${search})) > 0
          OR strpos(lower(pg.brand), lower(${search})) > 0
          OR ${search} = ANY(pg.tags)
        )`
      : Prisma.empty,
  ];
  const pageStatusFilter = status
    ? Prisma.sql`WHERE f.derived_status = ${status}`
    : Prisma.empty;

  const summaryRows = await prisma.$queryRaw<
    Array<{
      all_count: number;
      published_count: number;
      draft_count: number;
      out_of_stock_count: number;
      archived_count: number;
      id: string | null;
      createdAt: Date | null;
      name: string | null;
      variant_value: string | null;
      sku: string | null;
      selling_price: unknown;
      actual_price: unknown;
      pv_status: string | null;
      variant_status: string | null;
      group_id: string | null;
      title: string | null;
      brand: string | null;
      group_status: string | null;
      category_id: string | null;
      category_name: string | null;
      category_group_name: string | null;
      inventory_quantity: number | null;
      inventory_low_stock_threshold: number | null;
      image_url: string | null;
      sales: number | null;
      size_inventories:
        | Array<{
            sku: string;
            sizeLabel: string;
            quantity: number;
            lowStockThreshold: number;
            sortOrder: number;
            sellingPrice?: unknown;
            actualPrice?: unknown;
          }>
        | null;
    }>
  >(Prisma.sql`
    WITH filtered AS (
      SELECT
        pv.id,
        pv."createdAt",
        pv.name,
        pv."variantValue",
        pv.sku,
        pv."sellingPrice" AS selling_price,
        pv."actualPrice" AS actual_price,
        pv.status::text AS pv_status,
        pv."variantStatus"::text AS variant_status,
        pg.id AS group_id,
        pg.title,
        pg.brand,
        pg.status::text AS group_status,
        pg."categoryId" AS category_id,
        COALESCE(inv.quantity, 0)::int AS inventory_quantity,
        inv."lowStockThreshold" AS inventory_low_stock_threshold,
        CASE
          WHEN pv.status::text = 'ARCHIVED' OR pg.status::text = 'ARCHIVED' THEN 'ARCHIVED'
          WHEN pv.status::text = 'DRAFT' OR pg.status::text = 'DRAFT' THEN 'DRAFT'
          WHEN pv."variantStatus"::text = 'OUT_OF_STOCK'
            OR COALESCE(inv."availableQuantity", 0) <= 0 THEN 'OUT_OF_STOCK'
          ELSE 'PUBLISHED'
        END AS derived_status
      FROM "ProductVariant" pv
      JOIN "ProductGroup" pg ON pg.id = pv."productGroupId"
      LEFT JOIN "Inventory" inv ON inv."productVariantId" = pv.id
      WHERE ${Prisma.join(filters, " ")}
    ),
    counts AS (
      SELECT
        count(*)::int AS all_count,
        count(*) FILTER (WHERE derived_status = 'PUBLISHED')::int AS published_count,
        count(*) FILTER (WHERE derived_status = 'DRAFT')::int AS draft_count,
        count(*) FILTER (WHERE derived_status = 'OUT_OF_STOCK')::int AS out_of_stock_count,
        count(*) FILTER (WHERE derived_status = 'ARCHIVED')::int AS archived_count
      FROM filtered
    ),
    page_rows AS (
      SELECT
        f.*,
        c.name AS category_name,
        parent.name AS category_group_name,
        COALESCE((
          SELECT json_agg(s ORDER BY s."sortOrder", s."sizeLabel")
          FROM (
            SELECT
              si.sku,
              si."sizeLabel",
              si.quantity,
              si."lowStockThreshold",
              si."sortOrder",
              si."sellingPrice",
              si."actualPrice"
            FROM "VariantSizeInventory" si
            WHERE si."productVariantId" = f.id
          ) s
        ), '[]'::json) AS size_inventories,
        (
          SELECT pi.url
          FROM "ProductImage" pi
          WHERE pi."productVariantId" = f.id
          ORDER BY pi."isCover" DESC, pi."createdAt" ASC
          LIMIT 1
        ) AS image_url,
        COALESCE((
          SELECT SUM(oi.quantity)
          FROM "OrderItem" oi
          WHERE oi."variantId" = f.id
        ), 0)::int AS sales
      FROM filtered f
      LEFT JOIN "Category" c ON c.id = f.category_id
      LEFT JOIN "Category" parent ON parent.id = c."parentId"
      ${pageStatusFilter}
      ORDER BY f."createdAt" DESC, f.id DESC
      LIMIT ${limit}::int OFFSET ${offset}::int
    )
    SELECT c.*, p.*
    FROM counts c
    LEFT JOIN page_rows p ON true
    ORDER BY p."createdAt" DESC NULLS LAST, p.id DESC NULLS LAST
  `);

  const summary = summaryRows[0];
  const counts = {
    all: summary?.all_count ?? 0,
    PUBLISHED: summary?.published_count ?? 0,
    DRAFT: summary?.draft_count ?? 0,
    OUT_OF_STOCK: summary?.out_of_stock_count ?? 0,
    ARCHIVED: summary?.archived_count ?? 0,
  };
  const total = status ? counts[status] : counts.all;

  const products: ProductVariantRow[] = summaryRows.flatMap((row) => {
    if (!row.id || !row.createdAt) return [];
    const quantity = row.inventory_quantity ?? 0;
    const variantStatus = row.variant_status ?? "";
    const groupStatus = row.group_status ?? "";

    return [
      {
        id: row.id,
        groupId: row.group_id ?? "",
        title: row.title ?? "",
        name: row.name ?? "",
        variantValue: row.variant_value,
        sku: row.sku ?? "",
        brand: row.brand ?? "",
        categoryId: row.category_id ?? "",
        categoryName: row.category_name ?? "",
        categoryGroupName: row.category_group_name ?? null,
        price: Number(row.selling_price),
        compareAtPrice: Number(row.actual_price),
        stock: quantity,
        lowStockThreshold: row.inventory_low_stock_threshold ?? 5,
        sales: row.sales ?? 0,
        status: deriveStatus({
          status: row.pv_status ?? "",
          variantStatus,
          groupStatus,
          quantity,
        }),
        variantStatus,
        image: row.image_url ?? null,
        createdAt: row.createdAt.toISOString(),
        sizes: mapVariantSizes(row.size_inventories, {
          sellingPrice: row.selling_price,
          actualPrice: row.actual_price,
        }),
      },
    ];
  });

  return {
    products,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    counts,
  };
};

export const getProductOptions = async (storeId: string) => {
  const [result] = await prisma.$queryRaw<
    Array<{
      categories: Array<{
        id: string;
        name: string;
        slug: string;
        type: "GROUP" | "LEAF";
        parentName: string | null;
      }>;
      brands: string[];
      store: { name: string; slug: string; logo: string | null } | null;
    }>
  >(Prisma.sql`
    SELECT
      COALESCE((
        SELECT json_agg(x)
        FROM (
          SELECT
            c.id,
            c.name,
            c.slug,
            c.type::text AS type,
            p.name AS "parentName"
          FROM "Category" c
          LEFT JOIN "Category" p ON p.id = c."parentId"
        ) x
      ), '[]'::json) AS categories,
      COALESCE((
        SELECT json_agg(x.brand ORDER BY x.brand)
        FROM (
          SELECT DISTINCT brand
          FROM "ProductGroup"
          WHERE "storeId" = ${storeId}
        ) x
      ), '[]'::json) AS brands,
      (
        SELECT row_to_json(s)
        FROM (
          SELECT name, slug, logo
          FROM "Store"
          WHERE id = ${storeId}
        ) s
      ) AS store
  `);
  const categories = result?.categories ?? [];
  const brands = result?.brands ?? [];
  const store = result?.store ?? null;

  categories.sort((a, b) => {
    const order =
      getTaxonomyCategoryOrder(a.type, a.slug) -
      getTaxonomyCategoryOrder(b.type, b.slug);
    if (order !== 0) return order;
    const aLabel = `${a.parentName ?? a.name} ${a.name}`;
    const bLabel = `${b.parentName ?? b.name} ${b.name}`;
    return aLabel.localeCompare(bLabel);
  });

  return {
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      type: category.type,
      parentName: category.parentName ?? null,
    })),
    brands,
    popularBrands: POPULAR_BRANDS,
    store: store
      ? { name: store.name, slug: store.slug, logo: store.logo }
      : null,
  };
};

const uniqueIds = (ids: string[]) => [...new Set(ids)];

const loadScopedVariants = async (
  tx: Prisma.TransactionClient,
  storeId: string,
  ids: string[],
) => {
  const scopedIds = uniqueIds(ids);
  const variants = await tx.productVariant.findMany({
    where: {
      id: { in: scopedIds },
      productGroup: { storeId },
    },
    select: {
      id: true,
      status: true,
      productGroupId: true,
      inventory: {
        select: { quantity: true, lowStockThreshold: true },
      },
    },
  });

  if (variants.length !== scopedIds.length) {
    throw new AppError(
      "One or more selected products could not be found.",
      "PRODUCT_NOT_FOUND",
      404,
    );
  }

  return variants;
};

const syncProductGroups = async (
  tx: Prisma.TransactionClient,
  groupIds: string[],
) => {
  if (groupIds.length === 0) return;

  const groups = await tx.productGroup.findMany({
    where: { id: { in: groupIds } },
    select: {
      id: true,
      status: true,
      variants: { select: { status: true } },
    },
  });

  for (const group of groups) {
    if (group.variants.length === 0) continue;

    const nextStatus = group.variants.every(
      (variant) => variant.status === "ARCHIVED",
    )
      ? "ARCHIVED"
      : group.variants.some((variant) => variant.status === "PUBLISHED")
        ? "PUBLISHED"
        : "DRAFT";

    if (nextStatus !== group.status) {
      await tx.productGroup.update({
        where: { id: group.id },
        data: { status: nextStatus },
      });
    }
  }
};

export const archiveProductVariants = async (
  storeId: string,
  ids: string[],
  archived: boolean,
) => {
  const result = await prisma.$transaction(async (tx) => {
    const variants = await loadScopedVariants(tx, storeId, ids);
    const groupIds = uniqueIds(variants.map((variant) => variant.productGroupId));

    await tx.productVariant.updateMany({
      where: { id: { in: variants.map((variant) => variant.id) } },
      data: { status: archived ? "ARCHIVED" : "DRAFT" },
    });

    await syncProductGroups(tx, groupIds);
    return { updated: variants.length, groupIds };
  });

  await syncProductCacheBatch(result.groupIds);
  queueStoreRatingRecompute(storeId, "product_archive_changed");
  return { updated: result.updated };
};

export const updateProductVariantsStatus = async (
  storeId: string,
  ids: string[],
  status: ProductListStatus,
) => {
  const result = await prisma.$transaction(async (tx) => {
    const variants = await loadScopedVariants(tx, storeId, ids);
    const groupIds = uniqueIds(variants.map((variant) => variant.productGroupId));

    for (const variant of variants) {
      let data: Prisma.ProductVariantUpdateInput;

      if (status === "PUBLISHED") {
        const quantity = variant.inventory?.quantity ?? 0;
        const lowStockThreshold = variant.inventory?.lowStockThreshold ?? 5;
        data = {
          status: "PUBLISHED",
          variantStatus:
            quantity <= 0
              ? "OUT_OF_STOCK"
              : quantity <= lowStockThreshold
                ? "LOW_STOCK"
                : "IN_STOCK",
        };
      } else if (status === "OUT_OF_STOCK") {
        data = { status: "PUBLISHED", variantStatus: "OUT_OF_STOCK" };
      } else if (status === "ARCHIVED") {
        data = { status: "ARCHIVED" };
      } else {
        data = { status: "DRAFT" };
      }

      await tx.productVariant.update({
        where: { id: variant.id },
        data,
      });
    }

    await syncProductGroups(tx, groupIds);
    return { updated: variants.length, groupIds };
  });

  await syncProductCacheBatch(result.groupIds);
  queueStoreRatingRecompute(storeId, "product_status_changed");
  return { updated: result.updated };
};

export const updateProductVariantsCategory = async (
  storeId: string,
  ids: string[],
  categoryId: string,
) => {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true, type: true },
  });

  if (!category) {
    throw new AppError("Category not found.", "CATEGORY_NOT_FOUND", 404);
  }
  if (category.type !== "LEAF") {
    throw new AppError(
      "Choose a subcategory instead of a top-level category.",
      "CATEGORY_NOT_LEAF",
      400,
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const variants = await loadScopedVariants(tx, storeId, ids);
    const groupIds = uniqueIds(variants.map((variant) => variant.productGroupId));

    await tx.productGroup.updateMany({
      where: { id: { in: groupIds }, storeId },
      data: { categoryId },
    });

    return { updated: variants.length, groupIds };
  });

  await syncProductCacheBatch(result.groupIds);
  return { updated: result.updated };
};

export const deleteProductVariants = async (storeId: string, ids: string[]) => {
  const result = await prisma.$transaction(async (tx) => {
    const variants = await loadScopedVariants(tx, storeId, ids);
    const groupIds = uniqueIds(variants.map((variant) => variant.productGroupId));
    const groupRefs = await tx.productGroup.findMany({
      where: { id: { in: groupIds } },
      select: { id: true, slug: true },
    });

    await tx.productVariant.deleteMany({
      where: { id: { in: variants.map((variant) => variant.id) } },
    });

    const removedGroups = await tx.productGroup.deleteMany({
      where: {
        id: { in: groupIds },
        storeId,
        variants: { none: {} },
      },
    });

    const removedGroupIds = new Set<string>();
    if (removedGroups.count > 0) {
      const remainingGroups = await tx.productGroup.findMany({
        where: { id: { in: groupIds } },
        select: { id: true },
      });
      const remainingIds = new Set(remainingGroups.map((group) => group.id));
      for (const id of groupIds) {
        if (!remainingIds.has(id)) removedGroupIds.add(id);
      }
    }

    await syncProductGroups(
      tx,
      groupIds.filter((id) => !removedGroupIds.has(id)),
    );

    return { deleted: variants.length, groupRefs };
  });

  await syncProductCacheBatch(result.groupRefs.map((group) => group.id));
  queueStoreRatingRecompute(storeId, "product_deleted");
  return { deleted: result.deleted };
};

export interface UpdateVariantInput {
  title: string;
  brand: string;
  categoryId: string;
  description: string;
  shippingWeight: number;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  manufacturer: Record<string, Record<string, string>>;
  warranty: Record<string, string>;
  status: "DRAFT" | "PUBLISHED";
  variantType: string;
  variantValue: string;
  actualPrice: number;
  sellingPrice: number;
  returnPeriodDays: 0 | 7 | 14;
  specifications: Record<string, Record<string, string>>;
  quantity: number;
  lowStockThreshold: number;
  nestedSizeEnabled?: boolean;
  sizes?: VariantSizeInput[];
  keepImages: string[];
  sizeConfig?: ProductSizeConfigInput;
}

const imageSelect = {
  orderBy: [{ isCover: "desc" as const }, { createdAt: "asc" as const }],
};

type ImageRow = { id: string; publicId: string; url: string; isCover: boolean };

const mapImages = (images: ImageRow[]) =>
  images.map((image) => ({
    id: image.id,
    publicId: image.publicId,
    url: image.url,
    isCover: image.isCover,
  }));

export const getVariantDetail = async (storeId: string, variantId: string) => {
  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, productGroup: { storeId } },
    include: {
      inventory: true,
      sizeInventories: { orderBy: { sortOrder: "asc" } },
      images: imageSelect,
      productGroup: {
        include: {
          store: { select: { name: true } },
          sizeConfig: true,
          category: {
            select: { name: true, parent: { select: { name: true } } },
          },
          variants: {
            orderBy: { createdAt: "asc" },
            include: {
              inventory: true,
              images: imageSelect,
              sizeInventories: { orderBy: { sortOrder: "asc" } },
            },
          },
        },
      },
    },
  });

  if (!variant) {
    throw new AppError("Product not found.", "PRODUCT_NOT_FOUND", 404);
  }

  const group = variant.productGroup;
  const quantity = variant.inventory?.quantity ?? 0;
  const lowStockThreshold = variant.inventory?.lowStockThreshold ?? 5;

  return {
    id: variant.id,
    groupId: group.id,
    storeName: group.store?.name ?? "",
    title: group.title,
    brand: group.brand,
    categoryId: group.categoryId,
    categoryName: group.category.name,
    categoryGroupName: group.category.parent?.name ?? null,
    description: group.description ?? "",
    shippingWeight: Number(group.shippingWeight),
    tags: group.tags,
    seoTitle: group.seoTitle ?? "",
    seoDescription: group.seoDescription ?? "",
    manufacturer: (group.manufacturer ?? {}) as Record<
      string,
      Record<string, string>
    >,
    warranty: (group.warranty ?? {}) as Record<string, string>,
    status: variant.status,
    hasVariants: group.hasVariants || group.variants.length > 1,
    name: variant.name,
    sku: variant.sku,
    variantType: variant.variantType ?? "",
    variantValue: variant.variantValue ?? "",
    actualPrice: Number(variant.actualPrice),
    sellingPrice: Number(variant.sellingPrice),
    returnPeriodDays: variant.returnPeriodDays,
    specifications: (variant.specifications ?? {}) as Record<
      string,
      Record<string, string>
    >,
    variantStatus: deriveStockStatus(quantity, lowStockThreshold),
    quantity,
    lowStockThreshold,
    nestedSizeEnabled: variantUsesNestedSizes(variant),
    sizes: mapVariantSizes(variant.sizeInventories, variant),
    sizeConfig: mapSizeConfigResponse(group.sizeConfig),
    images: mapImages(variant.images),
    variants: group.variants.map((row) => {
      const rowQuantity = row.inventory?.quantity ?? 0;
      const rowThreshold = row.inventory?.lowStockThreshold ?? 5;
      return {
        id: row.id,
        variantValue: row.variantValue ?? "",
        actualPrice: Number(row.actualPrice),
        sellingPrice: Number(row.sellingPrice),
        nestedSizeEnabled: variantUsesNestedSizes(row),
        variantStatus: deriveStockStatus(rowQuantity, rowThreshold),
        specifications: (row.specifications ?? {}) as Record<
          string,
          Record<string, string>
        >,
        quantity: rowQuantity,
        lowStockThreshold: rowThreshold,
        sizes: mapVariantSizes(row.sizeInventories, row),
        images: mapImages(row.images),
      };
    }),
  };
};

export const getGroupDetail = async (storeId: string, groupId: string) => {
  const group = await prisma.productGroup.findFirst({
    where: { id: groupId, storeId },
    include: {
      category: {
        select: { name: true, parent: { select: { name: true } } },
      },
      sizeConfig: true,
      variants: {
        orderBy: { createdAt: "asc" },
        take: 1,
        include: {
          inventory: true,
          sizeInventories: { orderBy: { sortOrder: "asc" } },
        },
      },
    },
  });

  if (!group) {
    throw new AppError("Product group not found.", "PRODUCT_GROUP_NOT_FOUND", 404);
  }

  const firstVariant = group.variants[0];

  return {
    id: group.id,
    title: group.title,
    brand: group.brand,
    categoryId: group.categoryId,
    categoryName: group.category.name,
    categoryGroupName: group.category.parent?.name ?? null,
    description: group.description ?? "",
    shippingWeight: Number(group.shippingWeight),
    tags: group.tags,
    seoTitle: group.seoTitle ?? "",
    seoDescription: group.seoDescription ?? "",
    manufacturer: (group.manufacturer ?? {}) as Record<
      string,
      Record<string, string>
    >,
    warranty: (group.warranty ?? {}) as Record<string, string>,
    status: group.status,
    hasVariants: group.hasVariants,
    variantType: firstVariant?.variantType ?? "",
    nestedSizeEnabled: firstVariant
      ? variantUsesNestedSizes(firstVariant)
      : false,
    sizeConfig: mapSizeConfigResponse(group.sizeConfig),
    sizes: mapVariantSizes(firstVariant?.sizeInventories, {
      sellingPrice: firstVariant?.sellingPrice ?? 0,
      actualPrice: firstVariant?.actualPrice ?? 0,
    }),
  };
};

// Stable JSON text, so equal objects with a different key order compare equal.
const stableJson = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value ?? null);
};

// Empty objects and null hold the same meaning, so compare them as null.
const compactJson = (value: Record<string, unknown>) =>
  Object.keys(value).length > 0 ? value : null;

const clearGroupNestedSizes = async (
  tx: Prisma.TransactionClient,
  groupId: string,
) => {
  await tx.productVariant.updateMany({
    where: { productGroupId: groupId },
    data: { nestedSizeEnabled: false },
  });
  await tx.variantSizeInventory.deleteMany({
    where: { productVariant: { productGroupId: groupId } },
  });
};

const syncGroupSizeInventories = async (
  tx: Prisma.TransactionClient,
  groupId: string,
  config: Pick<
    ResolvedProductSizeConfig,
    "chartId" | "selectedSizes" | "nestedSizeAllowed"
  >,
  currentVariant?: { id: string; stock: ResolvedVariantStock },
) => {
  if (!config.nestedSizeAllowed) {
    await clearGroupNestedSizes(tx, groupId);
    return;
  }

  const variants = await tx.productVariant.findMany({
    where: { productGroupId: groupId },
    include: { inventory: true, sizeInventories: true },
  });
  const takenSizeSkus = await loadTakenSkus(tx, {
    excludeVariantIds: variants.map((variant) => variant.id),
  });
  const existingSkusByVariant = new Map(
    variants.map((variant) => [
      variant.id,
      new Map(
        variant.sizeInventories.map((entry) => [entry.sizeLabel, entry.sku]),
      ),
    ]),
  );
  for (const variant of variants) {
    if (variant.sku.trim()) {
      takenSizeSkus.add(variant.sku.trim().toUpperCase());
    }
    for (const sku of existingSkusByVariant.get(variant.id)?.values() ?? []) {
      takenSizeSkus.add(sku.toUpperCase());
    }
  }

  for (const variant of variants) {
    const existingSizes = new Map(
      variant.sizeInventories.map((entry) => [entry.sizeLabel, entry]),
    );
    const existingSkus = existingSkusByVariant.get(variant.id);
    const inventory = variant.inventory;
    const nestedSizeEnabled = variantUsesNestedSizes(variant);
    if (variant.nestedSizeEnabled !== nestedSizeEnabled) {
      await tx.productVariant.update({
        where: { id: variant.id },
        data: { nestedSizeEnabled },
      });
    }
    const stock =
      currentVariant?.id === variant.id
        ? currentVariant.stock
        : resolveVariantStock(
            {
              variantType: variant.variantType,
              nestedSizeEnabled,
              quantity: inventory?.quantity ?? 0,
              lowStockThreshold: inventory?.lowStockThreshold ?? 5,
              sellingPrice: Number(variant.sellingPrice),
              actualPrice: Number(variant.actualPrice),
              sizes: nestedSizeEnabled
                ? config.selectedSizes.map((label) => ({
                    label,
                    quantity: existingSizes.get(label)?.quantity ?? 0,
                    lowStockThreshold:
                      existingSizes.get(label)?.lowStockThreshold ??
                      inventory?.lowStockThreshold ??
                      5,
                    sellingPrice:
                      existingSizes.get(label)?.sellingPrice == null
                        ? undefined
                        : Number(existingSizes.get(label)?.sellingPrice),
                    actualPrice:
                      existingSizes.get(label)?.actualPrice == null
                        ? undefined
                        : Number(existingSizes.get(label)?.actualPrice),
                  }))
                : [],
            },
            config,
          );

    await tx.inventory.upsert({
      where: { productVariantId: variant.id },
      update: {
        quantity: stock.quantity,
        lowStockThreshold: stock.lowStockThreshold,
      },
      create: {
        productVariantId: variant.id,
        quantity: stock.quantity,
        lowStockThreshold: stock.lowStockThreshold,
      },
    });
    if (variant.variantStatus !== stock.variantStatus) {
      await tx.productVariant.update({
        where: { id: variant.id },
        data: { variantStatus: stock.variantStatus },
      });
    }
    const sizeSkus = new Map(
      stock.sizes.map((entry) => [
        entry.label,
        existingSkus?.get(entry.label) ||
          claimSizeSku(variant.sku, entry.label, takenSizeSkus),
      ]),
    );
    await tx.variantSizeInventory.deleteMany({
      where: { productVariantId: variant.id },
    });
    if (stock.sizes.length > 0) {
      await tx.variantSizeInventory.createMany({
        data: stock.sizes.map((entry) => ({
          productVariantId: variant.id,
          sku: sizeSkus.get(entry.label) as string,
          chartId: config.chartId,
          sizeLabel: entry.label,
          quantity: entry.quantity,
          lowStockThreshold: entry.lowStockThreshold,
          variantStatus: entry.variantStatus,
          sortOrder: entry.sortOrder,
          sellingPrice: entry.sellingPriceOverride,
          actualPrice: entry.actualPriceOverride,
        })),
      });
    }
  }
};

export const updateVariant = async (
  storeId: string,
  variantId: string,
  data: UpdateVariantInput,
  files: Express.Multer.File[],
) => {
  // The original row is the only source of truth. The frontend sends the full
  // form, so the backend works out the difference by itself.
  const existing = await prisma.productVariant.findFirst({
    where: { id: variantId, productGroup: { storeId } },
    include: {
      images: imageSelect,
      inventory: true,
      sizeInventories: { orderBy: { sortOrder: "asc" } },
      productGroup: {
        include: {
          variants: { select: { id: true, variantType: true } },
          sizeConfig: {
            include: {
              chart: { select: { basis: true } },
            },
          },
        },
      },
    },
  });

  if (!existing) {
    throw new AppError("Product not found.", "PRODUCT_NOT_FOUND", 404);
  }

  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
    select: { id: true, type: true, slug: true },
  });
  if (!category) {
    throw new AppError("Category not found.", "CATEGORY_NOT_FOUND", 404);
  }
  if (category.type !== "LEAF") {
    throw new AppError(
      "Choose a subcategory instead of a top-level category.",
      "CATEGORY_NOT_LEAF",
      400,
    );
  }

  const existingConfig = existing.productGroup.sizeConfig;
  const hasConfigInput = data.sizeConfig !== undefined;
  const hasSiblingVariants = existing.productGroup.variants.some(
    (variant) => variant.id !== variantId,
  );
  const siblingType = existing.productGroup.variants
    .filter((variant) => variant.id !== variantId)
    .map((variant) => normalizeVariantType(variant.variantType))
    .find(Boolean);
  if (
    !hasSiblingVariants &&
    data.sizeConfig?.useSizeChart &&
    existing.productGroup.hasVariants === false
  ) {
    throw new AppError(
      "Turn on variants before using a size chart.",
      "SIZE_CHART_REQUIRES_VARIANTS",
      400,
    );
  }
  if (
    siblingType &&
    normalizeVariantType(data.variantType) !== siblingType
  ) {
    throw new AppError(
      "All variants in a product must use the same variant type.",
      "VARIANT_TYPE_MISMATCH",
      400,
    );
  }
  if (
    isSizeVariantType(data.variantType) &&
    data.sizeConfig?.useSizeChart
  ) {
    throw new AppError(
      "Size charts cannot be used when the variant type is Size.",
      "SIZE_CHART_UNSUPPORTED_FOR_SIZE_VARIANT",
      400,
    );
  }
  const resolvedConfigUpdate = hasConfigInput
    ? await resolveProductSizeConfig(storeId, category.slug, data.sizeConfig)
    : undefined;
  const activeSizeConfig = hasConfigInput
    ? (resolvedConfigUpdate ?? null)
    : existingConfig;
  const existingNestedSizeAllowed = Boolean(
    existingConfig?.useSizeChart &&
      existingConfig.chart &&
      existingConfig.chart.basis !== "PRODUCT_DIMENSIONS" &&
      getCategorySizeConfig(category.slug)?.supportsNestedSizes,
  );
  const activeNestedSizeAllowed = hasConfigInput
    ? Boolean(resolvedConfigUpdate?.nestedSizeAllowed)
    : existingNestedSizeAllowed;
  const fallbackNestedSizeEnabled = hasConfigInput
    ? Boolean(resolvedConfigUpdate?.nestedSizeEnabled)
    : existing.nestedSizeEnabled;
  const requestedNestedSizeEnabled = Boolean(
    (data.nestedSizeEnabled ?? fallbackNestedSizeEnabled) &&
      !isSizeVariantType(data.variantType),
  );
  assertNestedStockAvailable(
    requestedNestedSizeEnabled,
    activeSizeConfig,
    activeNestedSizeAllowed,
  );
  const effectiveNestedSizeEnabled = requestedNestedSizeEnabled;
  const effectiveStockConfig: StockSizeConfig | null = activeSizeConfig
    ? { selectedSizes: activeSizeConfig.selectedSizes }
    : null;
  const stock = resolveVariantStock(
    {
      variantType: data.variantType,
      nestedSizeEnabled: effectiveNestedSizeEnabled,
      quantity: data.quantity,
      lowStockThreshold: data.lowStockThreshold,
      sellingPrice: data.sellingPrice,
      actualPrice: data.actualPrice,
      sizes:
        data.sizes ??
        existing.sizeInventories
          .filter(
            (entry) =>
              !effectiveStockConfig ||
              effectiveStockConfig.selectedSizes.includes(entry.sizeLabel),
          )
          .map((entry) => ({
            label: entry.sizeLabel,
            quantity: entry.quantity,
            lowStockThreshold: entry.lowStockThreshold,
            sellingPrice:
              entry.sellingPrice == null
                ? undefined
                : Number(entry.sellingPrice),
            actualPrice:
              entry.actualPrice == null ? undefined : Number(entry.actualPrice),
          })),
    },
    effectiveStockConfig,
  );
  const nestedFlagChanged =
    effectiveNestedSizeEnabled !== existing.nestedSizeEnabled;
  const existingSizesNormalized = existing.sizeInventories.map((entry) => ({
    label: entry.sizeLabel,
    quantity: entry.quantity,
    lowStockThreshold: entry.lowStockThreshold,
    variantStatus: deriveStockStatus(entry.quantity, entry.lowStockThreshold),
    sortOrder: entry.sortOrder,
    sellingPriceOverride:
      entry.sellingPrice == null ? null : roundMoney(Number(entry.sellingPrice)),
    actualPriceOverride:
      entry.actualPrice == null ? null : roundMoney(Number(entry.actualPrice)),
  }));
  const stockSizesNormalized = stock.sizes.map((entry) => ({
    label: entry.label,
    quantity: entry.quantity,
    lowStockThreshold: entry.lowStockThreshold,
    variantStatus: entry.variantStatus,
    sortOrder: entry.sortOrder,
    sellingPriceOverride: entry.sellingPriceOverride,
    actualPriceOverride: entry.actualPriceOverride,
  }));
  const sizesChanged =
    stableJson(existingSizesNormalized) !== stableJson(stockSizesNormalized);

  const keepOrder = new Map(
    data.keepImages.map((publicId, index) => [publicId, index]),
  );
  const kept = existing.images
    .filter((image) => keepOrder.has(image.publicId))
    .sort(
      (a, b) =>
        (keepOrder.get(a.publicId) ?? 0) - (keepOrder.get(b.publicId) ?? 0),
    );
  const removed = existing.images.filter(
    (image) => !keepOrder.has(image.publicId),
  );

  if (kept.length + files.length > 5) {
    throw new AppError("Use at most 5 images.", "TOO_MANY_IMAGES", 400);
  }

  const group = existing.productGroup;
  const groupData: Prisma.ProductGroupUncheckedUpdateInput = {};
  if (data.title !== group.title) groupData.title = data.title;
  if (data.brand !== group.brand) groupData.brand = data.brand;
  if (data.categoryId !== group.categoryId) groupData.categoryId = data.categoryId;
  if ((data.description || null) !== group.description) {
    groupData.description = data.description || null;
  }
  if (data.shippingWeight !== Number(group.shippingWeight)) {
    groupData.shippingWeight = data.shippingWeight;
  }
  if (stableJson(data.tags) !== stableJson(group.tags)) {
    groupData.tags = data.tags;
  }
  if ((data.seoTitle || null) !== group.seoTitle) {
    groupData.seoTitle = data.seoTitle || null;
  }
  if ((data.seoDescription || null) !== group.seoDescription) {
    groupData.seoDescription = data.seoDescription || null;
  }
  if (
    stableJson(compactJson(data.manufacturer)) !==
    stableJson(group.manufacturer ?? null)
  ) {
    groupData.manufacturer =
      Object.keys(data.manufacturer).length > 0
        ? (data.manufacturer as Prisma.InputJsonValue)
        : Prisma.JsonNull;
  }
  if (
    stableJson(compactJson(data.warranty)) !== stableJson(group.warranty ?? null)
  ) {
    groupData.warranty =
      Object.keys(data.warranty).length > 0
        ? (data.warranty as Prisma.InputJsonValue)
        : Prisma.JsonNull;
  }
  const variantName = `${data.title}${
    data.variantValue ? ` - ${data.variantValue}` : ""
  }`;
  const variantData: Prisma.ProductVariantUncheckedUpdateInput = {};
  if (variantName !== existing.name) variantData.name = variantName;
  if ((data.variantType || null) !== existing.variantType) {
    variantData.variantType = data.variantType || null;
  }
  if ((data.variantValue || null) !== existing.variantValue) {
    variantData.variantValue = data.variantValue || null;
  }
  if (nestedFlagChanged) {
    variantData.nestedSizeEnabled = effectiveNestedSizeEnabled;
  }
  if (data.actualPrice !== Number(existing.actualPrice)) {
    variantData.actualPrice = data.actualPrice;
  }
  if (data.sellingPrice !== Number(existing.sellingPrice)) {
    variantData.sellingPrice = data.sellingPrice;
  }
  if (data.returnPeriodDays !== existing.returnPeriodDays) {
    variantData.returnPeriodDays = data.returnPeriodDays;
  }
  if (
    stableJson(data.specifications) !==
    stableJson(existing.specifications ?? null)
  ) {
    variantData.specifications = data.specifications as Prisma.InputJsonValue;
  }
  if (stock.variantStatus !== existing.variantStatus) {
    variantData.variantStatus = stock.variantStatus;
  }
  // The status belongs to this variant only. The group status is synced from
  // all its variants below.
  if (data.status !== existing.status) variantData.status = data.status;

  const inventory = existing.inventory;
  const inventoryChanged =
    !inventory ||
    inventory.quantity !== stock.quantity ||
    inventory.lowStockThreshold !== stock.lowStockThreshold;

  const coversToFix = kept.filter(
    (image, index) => image.isCover !== (index === 0),
  );
  const imagesChanged =
    removed.length > 0 || files.length > 0 || coversToFix.length > 0;

  const hasChanges =
    Object.keys(groupData).length > 0 ||
    Object.keys(variantData).length > 0 ||
    inventoryChanged ||
    hasConfigInput ||
    sizesChanged ||
    imagesChanged;

  if (!hasChanges) {
    return successResponse("No changes to save.", {
      id: existing.id,
      images: mapImages(existing.images),
      quantity: inventory?.quantity ?? 0,
      sizes: mapVariantSizes(existing.sizeInventories, existing),
    });
  }

  const uploaded = await Promise.all(
    files.map((file) => uploadImage(file.buffer, "product-images")),
  );

  const result = await prisma.$transaction(async (tx) => {
    if (hasConfigInput) {
      if (resolvedConfigUpdate) {
        await tx.productSizeConfig.upsert({
          where: { productGroupId: existing.productGroupId },
          update: sizeConfigData(resolvedConfigUpdate),
          create: {
            productGroupId: existing.productGroupId,
            ...sizeConfigData(resolvedConfigUpdate),
          },
        });
      } else {
        await tx.productSizeConfig.deleteMany({
          where: { productGroupId: existing.productGroupId },
        });
      }
    }

    if (Object.keys(groupData).length > 0) {
      await tx.productGroup.update({
        where: { id: existing.productGroupId },
        data: groupData,
      });
    }

    if (Object.keys(variantData).length > 0) {
      await tx.productVariant.update({
        where: { id: variantId },
        data: variantData,
      });
      if (variantData.status) {
        await syncProductGroups(tx, [existing.productGroupId]);
      }
    }

    const syncHandlesInventories = Boolean(
      hasConfigInput &&
        resolvedConfigUpdate?.useSizeChart &&
        resolvedConfigUpdate.nestedSizeAllowed,
    );

    if (hasConfigInput) {
      if (syncHandlesInventories && resolvedConfigUpdate) {
        await syncGroupSizeInventories(
          tx,
          existing.productGroupId,
          resolvedConfigUpdate,
          { id: variantId, stock },
        );
      } else {
        await clearGroupNestedSizes(tx, existing.productGroupId);
      }
      await syncProductSizeConfigSummary(tx, existing.productGroupId);
    } else if (nestedFlagChanged || sizesChanged) {
      const takenSizeSkus = await loadTakenSkus(tx, {
        excludeVariantIds: [variantId],
      });
      takenSizeSkus.add(existing.sku.toUpperCase());
      const existingSizeSkus = new Map(
        existing.sizeInventories.map((entry) => [entry.sizeLabel, entry.sku]),
      );
      const sizeSkus = new Map(
        stock.sizes.map((entry) => {
          const preserved = existingSizeSkus.get(entry.label);
          if (preserved) takenSizeSkus.add(preserved.toUpperCase());
          return [entry.label, preserved];
        }),
      );
      for (const entry of stock.sizes) {
        if (!sizeSkus.get(entry.label)) {
          sizeSkus.set(
            entry.label,
            claimSizeSku(existing.sku, entry.label, takenSizeSkus),
          );
        }
      }
      await tx.variantSizeInventory.deleteMany({
        where: { productVariantId: variantId },
      });
      if (stock.sizes.length > 0) {
        await tx.variantSizeInventory.createMany({
          data: stock.sizes.map((entry) => ({
            productVariantId: variantId,
            sku: sizeSkus.get(entry.label) as string,
            chartId: existingConfig?.chartId ?? null,
            sizeLabel: entry.label,
            quantity: entry.quantity,
            lowStockThreshold: entry.lowStockThreshold,
            variantStatus: entry.variantStatus,
            sortOrder: entry.sortOrder,
            sellingPrice: entry.sellingPriceOverride,
            actualPrice: entry.actualPriceOverride,
          })),
        });
      }
      if (nestedFlagChanged) {
        await syncProductSizeConfigSummary(tx, existing.productGroupId);
      }
    }

    if (inventoryChanged && !syncHandlesInventories) {
      await tx.inventory.upsert({
        where: { productVariantId: variantId },
        update: {
          quantity: stock.quantity,
          lowStockThreshold: stock.lowStockThreshold,
        },
        create: {
          productVariantId: variantId,
          quantity: stock.quantity,
          lowStockThreshold: stock.lowStockThreshold,
        },
      });
    }

    if (removed.length > 0) {
      await tx.productImage.deleteMany({
        where: { id: { in: removed.map((image) => image.id) } },
      });
    }

    for (const image of coversToFix) {
      await tx.productImage.update({
        where: { id: image.id },
        data: { isCover: kept[0]?.id === image.id },
      });
    }

    if (uploaded.length > 0) {
      await tx.productImage.createMany({
        data: uploaded.map((image, index) => ({
          productVariantId: variantId,
          publicId: image.publicId,
          url: image.url,
          isCover: kept.length === 0 && index === 0,
        })),
      });
    }

    return tx.productVariant.findUnique({
      where: { id: variantId },
      include: {
        images: imageSelect,
        inventory: true,
        sizeInventories: { orderBy: { sortOrder: "asc" } },
      },
    });
  });

  if (removed.length > 0) {
    await deleteImages(removed.map((image) => image.publicId));
  }

  await syncProductCacheAndSearch(existing.productGroupId, {
    oldSlug: existing.productGroup.slug,
  });

  if (data.status !== existing.status) {
    queueStoreRatingRecompute(storeId, "product_status_changed");
  }

  return successResponse("Product updated successfully.", result);
};
