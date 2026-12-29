import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { deriveStockStatus } from "../utils/stockStatus.js";
import { syncProductCacheAndSearch } from "./product-cache.service.js";

export type CategorySort = "products" | "name" | "stock" | "sales";
export type BrandSort = "products" | "name" | "stock" | "sales";
export type InventorySort = "updated" | "stock" | "stock_desc" | "name" | "sales";
export type InventoryStockFilter = "all" | "in" | "low" | "out";

export interface CategoryOverviewRow {
  id: string;
  name: string;
  slug: string;
  type: "GROUP" | "LEAF";
  parentName: string | null;
  productCount: number;
  variantCount: number;
  publishedCount: number;
  draftCount: number;
  archivedCount: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  sales: number;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface CategoryOverview {
  categories: CategoryOverviewRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    categories: number;
    products: number;
    units: number;
    lowStock: number;
    outOfStock: number;
  };
}

export interface BrandOverviewRow {
  name: string;
  productCount: number;
  variantCount: number;
  categoryCount: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  sales: number;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface BrandOverview {
  brands: BrandOverviewRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    brands: number;
    products: number;
    units: number;
    lowStock: number;
    outOfStock: number;
  };
}

export interface InventorySizeStock {
  sku: string;
  sizeLabel: string;
  quantity: number;
  lowStockThreshold: number;
  variantStatus: string;
}

export interface InventoryRow {
  id: string;
  name: string;
  sku: string;
  variantValue: string | null;
  title: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  price: number;
  quantity: number;
  lowStockThreshold: number;
  sales: number;
  status: string;
  variantStatus: string;
  image: string | null;
  stockUpdatedAt: string;
  sizes: InventorySizeStock[];
}

export interface InventoryPage {
  variants: InventoryRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    variants: number;
    units: number;
    lowStock: number;
    outOfStock: number;
    stockValue: number;
  };
}

interface RawCategoryRow {
  id: string;
  name: string;
  slug: string;
  type: "GROUP" | "LEAF";
  parentName: string | null;
  productCount: number;
  variantCount: number;
  publishedCount: number;
  draftCount: number;
  archivedCount: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  sales: number;
  minPrice: unknown;
  maxPrice: unknown;
  total?: number;
}

interface RawBrandRow {
  name: string;
  productCount: number;
  variantCount: number;
  categoryCount: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  sales: number;
  minPrice: unknown;
  maxPrice: unknown;
  total?: number;
}

interface RawInventoryRow {
  id: string;
  name: string;
  sku: string;
  variantValue: string | null;
  title: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  price: unknown;
  quantity: number;
  lowStockThreshold: number;
  sales: number;
  status: string;
  variantStatus: string;
  image: string | null;
  stockUpdatedAt: Date;
  sizes:
    | Array<{
        sku: string;
        sizeLabel: string;
        quantity: number;
        lowStockThreshold: number;
        variantStatus: string;
      }>
    | null;
  total?: number;
}

interface RawCountRow {
  total: number;
}

const searchFilter = (search: string, column: string) =>
  Prisma.sql`${Prisma.raw(column)} ILIKE ${`%${search}%`}`;

export const getCategoryOverview = async (
  storeId: string,
  options: {
    page: number;
    limit: number;
    search?: string;
    sort: CategorySort;
  },
): Promise<CategoryOverview> => {
  const { page, limit, search, sort } = options;
  const offset = (page - 1) * limit;

  const filters: Prisma.Sql[] = [];
  if (search) filters.push(searchFilter(search, "s.name"));
  const where = filters.length
    ? Prisma.sql`WHERE ${Prisma.join(filters, " AND ")}`
    : Prisma.empty;

  const orderBy =
    sort === "name"
      ? Prisma.raw(`s.name ASC`)
      : sort === "stock"
        ? Prisma.raw(`s."totalStock" DESC, s.name ASC`)
        : sort === "sales"
          ? Prisma.raw(`s.sales DESC, s.name ASC`)
          : Prisma.raw(`s."productCount" DESC, s.name ASC`);

  const [rows, summaryRows] = await Promise.all([
    prisma.$queryRaw<RawCategoryRow[]>(Prisma.sql`
      WITH stats AS (
        SELECT
          c.id,
          c.name,
          c.slug,
          c.type::text AS type,
          p.name AS "parentName",
          COUNT(DISTINCT pg.id)::int AS "productCount",
          COUNT(pv.id)::int AS "variantCount",
          COUNT(pv.id) FILTER (WHERE pv.status = 'PUBLISHED')::int AS "publishedCount",
          COUNT(pv.id) FILTER (WHERE pv.status = 'DRAFT')::int AS "draftCount",
          COUNT(pv.id) FILTER (WHERE pv.status = 'ARCHIVED')::int AS "archivedCount",
          COALESCE(SUM(i.quantity), 0)::int AS "totalStock",
          COUNT(pv.id) FILTER (
            WHERE COALESCE(i."availableQuantity", 0) > 0
              AND COALESCE(i."availableQuantity", 0) <= COALESCE(i."lowStockThreshold", 5)
          )::int AS "lowStockCount",
          COUNT(pv.id) FILTER (WHERE COALESCE(i."availableQuantity", 0) <= 0)::int AS "outOfStockCount",
          COALESCE((
            SELECT SUM(oi.quantity)
            FROM "OrderItem" oi
            JOIN "ProductVariant" pv2 ON pv2.id = oi."variantId"
            JOIN "ProductGroup" pg2 ON pg2.id = pv2."productGroupId"
            WHERE pg2."categoryId" = c.id AND pg2."storeId" = ${storeId}
          ), 0)::int AS sales,
          MIN(pv."sellingPrice") AS "minPrice",
          MAX(pv."sellingPrice") AS "maxPrice"
        FROM "ProductGroup" pg
        JOIN "Category" c ON c.id = pg."categoryId"
        LEFT JOIN "Category" p ON p.id = c."parentId"
        LEFT JOIN "ProductVariant" pv ON pv."productGroupId" = pg.id
        LEFT JOIN "Inventory" i ON i."productVariantId" = pv.id
        WHERE pg."storeId" = ${storeId}
        GROUP BY c.id, c.name, c.slug, c.type, p.name
      )
      SELECT s.*, CAST(COUNT(*) OVER() AS int) AS "total"
      FROM stats s
      ${where}
      ORDER BY ${orderBy}
      LIMIT ${limit} OFFSET ${offset}
    `),
    prisma.$queryRaw<
      {
        categories: number;
        products: number;
        units: number;
        lowStock: number;
        outOfStock: number;
      }[]
    >(Prisma.sql`
      SELECT
        COUNT(DISTINCT c.id)::int AS "categories",
        COUNT(DISTINCT pg.id)::int AS "products",
        COALESCE(SUM(i.quantity), 0)::int AS "units",
        COUNT(pv.id) FILTER (
          WHERE COALESCE(i."availableQuantity", 0) > 0
            AND COALESCE(i."availableQuantity", 0) <= COALESCE(i."lowStockThreshold", 5)
        )::int AS "lowStock",
        COUNT(pv.id) FILTER (WHERE COALESCE(i."availableQuantity", 0) <= 0)::int AS "outOfStock"
      FROM "ProductGroup" pg
      JOIN "Category" c ON c.id = pg."categoryId"
      LEFT JOIN "ProductVariant" pv ON pv."productGroupId" = pg.id
      LEFT JOIN "Inventory" i ON i."productVariantId" = pv.id
      WHERE pg."storeId" = ${storeId}
    `),
  ]);

  const summary = summaryRows[0] ?? {
    categories: 0,
    products: 0,
    units: 0,
    lowStock: 0,
    outOfStock: 0,
  };
  const total = rows[0]?.total ?? 0;

  return {
    categories: rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      type: row.type,
      parentName: row.parentName,
      productCount: row.productCount,
      variantCount: row.variantCount,
      publishedCount: row.publishedCount,
      draftCount: row.draftCount,
      archivedCount: row.archivedCount,
      totalStock: row.totalStock,
      lowStockCount: row.lowStockCount,
      outOfStockCount: row.outOfStockCount,
      sales: row.sales,
      minPrice: row.minPrice === null ? null : Number(row.minPrice),
      maxPrice: row.maxPrice === null ? null : Number(row.maxPrice),
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    summary,
  };
};

export const getBrandOverview = async (
  storeId: string,
  options: {
    page: number;
    limit: number;
    search?: string;
    sort: BrandSort;
  },
): Promise<BrandOverview> => {
  const { page, limit, search, sort } = options;
  const offset = (page - 1) * limit;

  const filters: Prisma.Sql[] = [];
  if (search) filters.push(searchFilter(search, "s.name"));
  const where = filters.length
    ? Prisma.sql`WHERE ${Prisma.join(filters, " AND ")}`
    : Prisma.empty;

  const orderBy =
    sort === "name"
      ? Prisma.raw(`s.name ASC`)
      : sort === "stock"
        ? Prisma.raw(`s."totalStock" DESC, s.name ASC`)
        : sort === "sales"
          ? Prisma.raw(`s.sales DESC, s.name ASC`)
          : Prisma.raw(`s."productCount" DESC, s.name ASC`);

  const [rows, summaryRows] = await Promise.all([
    prisma.$queryRaw<RawBrandRow[]>(Prisma.sql`
      WITH stats AS (
        SELECT
          pg.brand AS name,
          COUNT(DISTINCT pg.id)::int AS "productCount",
          COUNT(pv.id)::int AS "variantCount",
          COUNT(DISTINCT pg."categoryId")::int AS "categoryCount",
          COALESCE(SUM(i.quantity), 0)::int AS "totalStock",
          COUNT(pv.id) FILTER (
            WHERE COALESCE(i."availableQuantity", 0) > 0
              AND COALESCE(i."availableQuantity", 0) <= COALESCE(i."lowStockThreshold", 5)
          )::int AS "lowStockCount",
          COUNT(pv.id) FILTER (WHERE COALESCE(i."availableQuantity", 0) <= 0)::int AS "outOfStockCount",
          COALESCE((
            SELECT SUM(oi.quantity)
            FROM "OrderItem" oi
            JOIN "ProductVariant" pv3 ON pv3.id = oi."variantId"
            JOIN "ProductGroup" pg3 ON pg3.id = pv3."productGroupId"
            WHERE pg3."brand" = pg.brand AND pg3."storeId" = ${storeId}
          ), 0)::int AS sales,
          MIN(pv."sellingPrice") AS "minPrice",
          MAX(pv."sellingPrice") AS "maxPrice"
        FROM "ProductGroup" pg
        LEFT JOIN "ProductVariant" pv ON pv."productGroupId" = pg.id
        LEFT JOIN "Inventory" i ON i."productVariantId" = pv.id
        WHERE pg."storeId" = ${storeId}
        GROUP BY pg.brand
      )
      SELECT s.*, CAST(COUNT(*) OVER() AS int) AS "total"
      FROM stats s
      ${where}
      ORDER BY ${orderBy}
      LIMIT ${limit} OFFSET ${offset}
    `),
    prisma.$queryRaw<
      {
        brands: number;
        products: number;
        units: number;
        lowStock: number;
        outOfStock: number;
      }[]
    >(Prisma.sql`
      SELECT
        COUNT(DISTINCT pg.brand)::int AS "brands",
        COUNT(DISTINCT pg.id)::int AS "products",
        COALESCE(SUM(i.quantity), 0)::int AS "units",
        COUNT(pv.id) FILTER (
          WHERE COALESCE(i."availableQuantity", 0) > 0
            AND COALESCE(i."availableQuantity", 0) <= COALESCE(i."lowStockThreshold", 5)
        )::int AS "lowStock",
        COUNT(pv.id) FILTER (WHERE COALESCE(i."availableQuantity", 0) <= 0)::int AS "outOfStock"
      FROM "ProductGroup" pg
      LEFT JOIN "ProductVariant" pv ON pv."productGroupId" = pg.id
      LEFT JOIN "Inventory" i ON i."productVariantId" = pv.id
      WHERE pg."storeId" = ${storeId}
    `),
  ]);

  const summary = summaryRows[0] ?? {
    brands: 0,
    products: 0,
    units: 0,
    lowStock: 0,
    outOfStock: 0,
  };
  const total = rows[0]?.total ?? 0;

  return {
    brands: rows.map((row) => ({
      name: row.name,
      productCount: row.productCount,
      variantCount: row.variantCount,
      categoryCount: row.categoryCount,
      totalStock: row.totalStock,
      lowStockCount: row.lowStockCount,
      outOfStockCount: row.outOfStockCount,
      sales: row.sales,
      minPrice: row.minPrice === null ? null : Number(row.minPrice),
      maxPrice: row.maxPrice === null ? null : Number(row.maxPrice),
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    summary,
  };
};

export const getInventoryPage = async (
  storeId: string,
  options: {
    page: number;
    limit: number;
    search?: string;
    stock: InventoryStockFilter;
    categoryId?: string;
    brand?: string;
    sort: InventorySort;
  },
): Promise<InventoryPage> => {
  const { page, limit, search, stock, categoryId, brand, sort } = options;
  const offset = (page - 1) * limit;

  const filters: Prisma.Sql[] = [Prisma.sql`pg."storeId" = ${storeId}`];
  if (search) {
    const like = `%${search}%`;
    filters.push(Prisma.sql`(
      pv.name ILIKE ${like}
      OR pv.sku ILIKE ${like}
      OR EXISTS (
        SELECT 1
        FROM "VariantSizeInventory" size_search
        WHERE size_search."productVariantId" = pv.id
          AND size_search.sku ILIKE ${like}
      )
      OR pg.title ILIKE ${like}
      OR pg.brand ILIKE ${like}
      OR c.name ILIKE ${like}
    )`);
  }
  if (categoryId) filters.push(Prisma.sql`pg."categoryId" = ${categoryId}`);
  if (brand) filters.push(Prisma.sql`pg.brand = ${brand}`);
  if (stock === "in") {
    filters.push(
      Prisma.sql`COALESCE(i."availableQuantity", 0) > COALESCE(i."lowStockThreshold", 5)`,
    );
  } else if (stock === "low") {
    filters.push(
      Prisma.sql`COALESCE(i."availableQuantity", 0) > 0 AND COALESCE(i."availableQuantity", 0) <= COALESCE(i."lowStockThreshold", 5)`,
    );
  } else if (stock === "out") {
    filters.push(Prisma.sql`COALESCE(i."availableQuantity", 0) <= 0`);
  }
  const where = Prisma.sql`WHERE ${Prisma.join(filters, " AND ")}`;

  const orderBy =
    sort === "stock"
      ? Prisma.raw(`r.quantity ASC, r.name ASC`)
      : sort === "stock_desc"
        ? Prisma.raw(`r.quantity DESC, r.name ASC`)
        : sort === "name"
          ? Prisma.raw(`r.name ASC`)
          : sort === "sales"
            ? Prisma.raw(`r.sales DESC, r.name ASC`)
            : Prisma.raw(`r."stockUpdatedAt" DESC, r.name ASC`);

  const [rows, summaryRows] = await Promise.all([
    prisma.$queryRaw<RawInventoryRow[]>(Prisma.sql`
      WITH rows AS (
        SELECT
          pv.id,
          pv.name,
          pv.sku,
          pv."variantValue",
          pv.status::text AS status,
          pv."variantStatus"::text AS "variantStatus",
          pv."sellingPrice" AS price,
          pg.id AS "groupId",
          pg.title,
          pg.brand,
          pg."categoryId" AS "categoryId",
          c.name AS "categoryName",
          COALESCE(i.quantity, 0)::int AS quantity,
          COALESCE(i."lowStockThreshold", 5)::int AS "lowStockThreshold",
          COALESCE((
            SELECT SUM(oi.quantity)
            FROM "OrderItem" oi
            WHERE oi."variantId" = pv.id
          ), 0)::int AS sales,
          COALESCE(i."updatedAt", pv."updatedAt") AS "stockUpdatedAt",
          (
            SELECT pi.url
            FROM "ProductImage" pi
            WHERE pi."productVariantId" = pv.id
            ORDER BY pi."isCover" DESC, pi."createdAt" ASC
            LIMIT 1
          ) AS image,
          COALESCE((
            SELECT json_agg(
              json_build_object(
                'sku', vsi.sku,
                'sizeLabel', vsi."sizeLabel",
                'quantity', vsi.quantity,
                'lowStockThreshold', vsi."lowStockThreshold",
                'variantStatus', vsi."variantStatus"::text
              )
              ORDER BY vsi."sortOrder" ASC, vsi."createdAt" ASC
            )
            FROM "VariantSizeInventory" vsi
            WHERE vsi."productVariantId" = pv.id
          ), '[]'::json) AS sizes
        FROM "ProductVariant" pv
        JOIN "ProductGroup" pg ON pg.id = pv."productGroupId"
        JOIN "Category" c ON c.id = pg."categoryId"
        LEFT JOIN "Inventory" i ON i."productVariantId" = pv.id
        ${where}
      )
      SELECT r.*, CAST(COUNT(*) OVER() AS int) AS "total"
      FROM rows r
      ORDER BY ${orderBy}
      LIMIT ${limit} OFFSET ${offset}
    `),
    prisma.$queryRaw<
      {
        variants: number;
        units: number;
        lowStock: number;
        outOfStock: number;
        stockValue: number;
      }[]
    >(Prisma.sql`
      SELECT
        COUNT(pv.id)::int AS variants,
        COALESCE(SUM(COALESCE(i.quantity, 0)), 0)::int AS units,
        COUNT(pv.id) FILTER (
          WHERE COALESCE(i."availableQuantity", 0) > 0
            AND COALESCE(i."availableQuantity", 0) <= COALESCE(i."lowStockThreshold", 5)
        )::int AS "lowStock",
        COUNT(pv.id) FILTER (WHERE COALESCE(i."availableQuantity", 0) <= 0)::int AS "outOfStock",
        COALESCE(SUM(COALESCE(i.quantity, 0) * pv."sellingPrice"), 0)::float8 AS "stockValue"
      FROM "ProductVariant" pv
      JOIN "ProductGroup" pg ON pg.id = pv."productGroupId"
      LEFT JOIN "Inventory" i ON i."productVariantId" = pv.id
      WHERE pg."storeId" = ${storeId}
    `),
  ]);

  const summary = summaryRows[0] ?? {
    variants: 0,
    units: 0,
    lowStock: 0,
    outOfStock: 0,
    stockValue: 0,
  };
  const total = rows[0]?.total ?? 0;

  return {
    variants: rows.map((row) => ({
      id: row.id,
      name: row.name,
      sku: row.sku,
      variantValue: row.variantValue,
      title: row.title,
      brand: row.brand,
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      price: Number(row.price),
      quantity: row.quantity,
      lowStockThreshold: row.lowStockThreshold,
      sales: row.sales,
      status: row.status,
      variantStatus: row.variantStatus,
      image: row.image,
      stockUpdatedAt: new Date(row.stockUpdatedAt).toISOString(),
      sizes: row.sizes ?? [],
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    summary,
  };
};

interface InventorySizeUpdate {
  sizeLabel: string;
  quantity: number;
  lowStockThreshold: number;
}

const normalizeInventoryNumber = (value: number, label: string): number => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new AppError(
      `${label} must be a valid number.`,
      "INVALID_INVENTORY",
      400,
    );
  }
  return Math.max(0, Math.trunc(parsed));
};

export const updateVariantInventory = async (
  storeId: string,
  variantId: string,
  data: {
    quantity: number;
    lowStockThreshold: number;
    sizes?: InventorySizeUpdate[];
  },
) => {
  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, productGroup: { storeId } },
    select: {
      id: true,
      productGroupId: true,
      productGroup: { select: { slug: true } },
      inventory: { select: { quantity: true, lowStockThreshold: true } },
      sizeInventories: {
        orderBy: { sortOrder: "asc" },
        select: {
          sku: true,
          sizeLabel: true,
          quantity: true,
          lowStockThreshold: true,
          variantStatus: true,
        },
      },
    },
  });

  if (!variant) {
    throw new AppError("Product not found.", "PRODUCT_NOT_FOUND", 404);
  }

  const nested = variant.sizeInventories.length > 0;
  const sizeSkus = new Map(
    variant.sizeInventories.map((entry) => [entry.sizeLabel, entry.sku]),
  );
  let quantity: number;
  let lowStockThreshold: number;
  let variantStatus: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  let sizes: Array<
    InventorySizeUpdate & {
      variantStatus: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
    }
  > = [];

  if (nested) {
    if (!data.sizes || data.sizes.length === 0) {
      throw new AppError(
        "This product uses size-level inventory. Update stock for each size.",
        "SIZE_STOCK_REQUIRED",
        400,
      );
    }

    const configured = new Set(
      variant.sizeInventories.map((entry) => entry.sizeLabel),
    );
    const incoming = new Map<string, InventorySizeUpdate>();
    for (const entry of data.sizes) {
      const sizeLabel =
        typeof entry.sizeLabel === "string" ? entry.sizeLabel.trim() : "";
      if (!sizeLabel) {
        throw new AppError(
          "A size label is required for every size stock entry.",
          "SIZE_STOCK_INVALID",
          400,
        );
      }
      if (!configured.has(sizeLabel)) {
        throw new AppError(
          `Size "${sizeLabel}" is not configured for this variant.`,
          "SIZE_STOCK_UNKNOWN",
          400,
        );
      }
      if (incoming.has(sizeLabel)) {
        throw new AppError(
          `Duplicate stock entry for size "${sizeLabel}".`,
          "SIZE_STOCK_DUPLICATE",
          400,
        );
      }
      incoming.set(sizeLabel, {
        sizeLabel,
        quantity: normalizeInventoryNumber(entry.quantity, "Size quantity"),
        lowStockThreshold: normalizeInventoryNumber(
          entry.lowStockThreshold,
          "Size low-stock threshold",
        ),
      });
    }

    if (incoming.size !== configured.size) {
      throw new AppError(
        "Provide stock values for every configured size.",
        "SIZE_STOCK_INCOMPLETE",
        400,
      );
    }

    sizes = variant.sizeInventories.map((existing) => {
      const entry = incoming.get(existing.sizeLabel)!;
      return {
        ...entry,
        variantStatus: deriveStockStatus(
          entry.quantity,
          entry.lowStockThreshold,
        ),
      };
    });
    quantity = sizes.reduce((sum, entry) => sum + entry.quantity, 0);
    lowStockThreshold = normalizeInventoryNumber(
      data.lowStockThreshold,
      "Low-stock threshold",
    );
    variantStatus = deriveStockStatus(quantity, lowStockThreshold);
  } else {
    if (data.sizes && data.sizes.length > 0) {
      throw new AppError(
        "This product does not use size-level inventory.",
        "SIZE_STOCK_NOT_SUPPORTED",
        400,
      );
    }
    quantity = normalizeInventoryNumber(data.quantity, "Quantity");
    lowStockThreshold = normalizeInventoryNumber(
      data.lowStockThreshold,
      "Low-stock threshold",
    );
    variantStatus = deriveStockStatus(quantity, lowStockThreshold);
  }

  const result = await prisma.$transaction(async (tx) => {
    if (nested) {
      for (const entry of sizes) {
        await tx.variantSizeInventory.update({
          where: {
            productVariantId_sizeLabel: {
              productVariantId: variantId,
              sizeLabel: entry.sizeLabel,
            },
          },
          data: {
            quantity: entry.quantity,
            lowStockThreshold: entry.lowStockThreshold,
            variantStatus: entry.variantStatus,
          },
        });
      }
    }

    const inventory = await tx.inventory.upsert({
      where: { productVariantId: variantId },
      update: { quantity, lowStockThreshold },
      create: { productVariantId: variantId, quantity, lowStockThreshold },
    });

    await tx.productVariant.update({
      where: { id: variantId },
      data: { variantStatus },
    });

    return {
      id: variantId,
      quantity: inventory.quantity,
      lowStockThreshold: inventory.lowStockThreshold,
      variantStatus,
      updatedAt: inventory.updatedAt.toISOString(),
      sizes: sizes.map((entry) => ({
        sku: sizeSkus.get(entry.sizeLabel) ?? "",
        sizeLabel: entry.sizeLabel,
        quantity: entry.quantity,
        lowStockThreshold: entry.lowStockThreshold,
        variantStatus: entry.variantStatus,
      })),
    };
  });

  await syncProductCacheAndSearch(variant.productGroupId, {
    oldSlug: variant.productGroup.slug,
  });

  return result;
};
