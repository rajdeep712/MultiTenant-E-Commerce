import { randomUUID } from "crypto";
import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { uploadImage } from "../utils/cloudinary/uploadImage.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";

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
  variantStatus?: "IN_STOCK" | "OUT_OF_STOCK" | "LOW_STOCK";
  quantity?: number;
  lowStockThreshold?: number;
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
  singleVariant?: VariantInput;
  variants?: VariantInput[];
}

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
) => {
  const slug = slugify(data.title);

  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
  });
  if (!category) {
    return errorResponse("Category not found.", "CATEGORY_NOT_FOUND", 404);
  }

  const existing = await prisma.productGroup.findUnique({ where: { slug } });
  if (existing) {
    return errorResponse(
      "A product with this title already exists (duplicate slug).",
      "SLUG_EXISTS",
      409,
    );
  }

  const variants = data.hasVariants
    ? data.variants || []
    : data.singleVariant
      ? [data.singleVariant]
      : [];

  if (variants.length === 0) {
    return errorResponse("At least one variant is required.", "NO_VARIANTS", 400);
  }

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
    const group = await tx.productGroup.create({
      data: {
        storeId,
        categoryId: data.categoryId,
        title: data.title,
        slug,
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
        hasVariants: data.hasVariants,
        status: data.status || "DRAFT",
      },
    });

    for (let vi = 0; vi < variants.length; vi++) {
      const v = variants[vi];
      const variantName =
        v.name ||
        (v.variantValue ? `${data.title} - ${v.variantValue}` : data.title);

      const variant = await tx.productVariant.create({
        data: {
          productGroupId: group.id,
          sku: v.sku?.trim() || generateSku(),
          name: variantName,
          variantType: v.variantType || null,
          variantValue: v.variantValue || null,
          actualPrice: v.actualPrice,
          sellingPrice: v.sellingPrice,
          returnPeriodDays: v.returnPeriodDays ?? 7,
          specifications: (v.specifications || undefined) as any,
          variantStatus: v.variantStatus || "IN_STOCK",
        },
      });

      await tx.inventory.create({
        data: {
          productVariantId: variant.id,
          quantity: v.quantity ?? 0,
          lowStockThreshold: v.lowStockThreshold ?? 5,
        },
      });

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

    return tx.productGroup.findUnique({
      where: { id: group.id },
      include: {
        variants: {
          include: {
            images: { orderBy: { createdAt: "asc" } },
            inventory: true,
          },
          orderBy: { createdAt: "asc" },
        },
        category: true,
      },
    });
  });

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
        { inventory: { is: { quantity: { lte: 0 } } } },
        { inventory: { is: null } },
      ],
    };
  }

  return {
    status: "PUBLISHED",
    variantStatus: { not: "OUT_OF_STOCK" },
    productGroup: { status: "PUBLISHED" },
    inventory: { is: { quantity: { gt: 0 } } },
  };
};

export const buildSearchWhere = (
  search: string,
): Prisma.ProductVariantWhereInput => ({
  OR: [
    { name: { contains: search, mode: "insensitive" } },
    { sku: { contains: search, mode: "insensitive" } },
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
  const { page, limit } = options;
  const groupWhere: Prisma.ProductGroupWhereInput = { storeId };

  if (options.categoryId) groupWhere.categoryId = options.categoryId;
  if (options.brand) groupWhere.brand = options.brand;

  const baseWhere: Prisma.ProductVariantWhereInput = {
    productGroup: groupWhere,
    ...(options.search
      ? buildSearchWhere(options.search)
      : {}),
    ...(options.minPrice !== undefined
      ? { sellingPrice: { gte: options.minPrice } }
      : {}),
    ...(options.maxPrice !== undefined
      ? {
          sellingPrice: {
            ...(options.minPrice !== undefined
              ? { gte: options.minPrice }
              : {}),
            lte: options.maxPrice,
          },
        }
      : {}),
  };

  const allWhere = baseWhere;
  const pageWhere: Prisma.ProductVariantWhereInput = options.status
    ? { AND: [baseWhere, statusWhere(options.status)] }
    : baseWhere;

  const [rows, total, all, published, draft, outOfStock, archived] =
    await Promise.all([
      prisma.productVariant.findMany({
        where: pageWhere,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          variantValue: true,
          sku: true,
          sellingPrice: true,
          actualPrice: true,
          status: true,
          variantStatus: true,
          createdAt: true,
          productGroup: {
            select: {
              id: true,
              title: true,
              brand: true,
              status: true,
              categoryId: true,
              category: {
                select: {
                  name: true,
                  parent: { select: { name: true } },
                },
              },
            },
          },
          inventory: {
            select: { quantity: true, lowStockThreshold: true },
          },
          images: {
            orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
            take: 1,
            select: { url: true },
          },
        },
      }),
      prisma.productVariant.count({ where: pageWhere }),
      prisma.productVariant.count({ where: allWhere }),
      prisma.productVariant.count({
        where: { AND: [baseWhere, statusWhere("PUBLISHED")] },
      }),
      prisma.productVariant.count({
        where: { AND: [baseWhere, statusWhere("DRAFT")] },
      }),
      prisma.productVariant.count({
        where: { AND: [baseWhere, statusWhere("OUT_OF_STOCK")] },
      }),
      prisma.productVariant.count({
        where: { AND: [baseWhere, statusWhere("ARCHIVED")] },
      }),
    ]);

  const variantIds = rows.map((row) => row.id);
  const salesRows =
    variantIds.length > 0
      ? await prisma.orderItem.groupBy({
          by: ["variantId"],
          where: { variantId: { in: variantIds } },
          _sum: { quantity: true },
        })
      : [];

  const salesByVariant = new Map(
    salesRows.map((row) => [row.variantId, row._sum.quantity ?? 0]),
  );

  const products = rows.map((row) => {
    const quantity = row.inventory?.quantity ?? 0;
    const group = row.productGroup;

    return {
      id: row.id,
      groupId: group.id,
      title: group.title,
      name: row.name,
      variantValue: row.variantValue,
      sku: row.sku,
      brand: group.brand,
      categoryId: group.categoryId,
      categoryName: group.category.name,
      categoryGroupName: group.category.parent?.name ?? null,
      price: Number(row.sellingPrice),
      compareAtPrice: Number(row.actualPrice),
      stock: quantity,
      lowStockThreshold: row.inventory?.lowStockThreshold ?? 5,
      sales: salesByVariant.get(row.id) ?? 0,
      status: deriveStatus({
        status: row.status,
        variantStatus: row.variantStatus,
        groupStatus: group.status,
        quantity,
      }),
      variantStatus: row.variantStatus,
      image: row.images[0]?.url ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  });

  return {
    products,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    counts: {
      all,
      PUBLISHED: published,
      DRAFT: draft,
      OUT_OF_STOCK: outOfStock,
      ARCHIVED: archived,
    },
  };
};

export const getProductOptions = async (storeId: string) => {
  const [categories, brands, store] = await Promise.all([
    prisma.category.findMany({
      select: {
        id: true,
        name: true,
        type: true,
        parent: { select: { name: true } },
      },
    }),
    prisma.productGroup.findMany({
      where: { storeId },
      distinct: ["brand"],
      orderBy: { brand: "asc" },
      select: { brand: true },
    }),
    prisma.store.findUnique({
      where: { id: storeId },
      select: { name: true, slug: true, logo: true },
    }),
  ]);

  categories.sort((a, b) => {
    const aLabel = `${a.parent?.name ?? a.name} ${a.name}`;
    const bLabel = `${b.parent?.name ?? b.name} ${b.name}`;
    return aLabel.localeCompare(bLabel);
  });

  return {
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      type: category.type,
      parentName: category.parent?.name ?? null,
    })),
    brands: brands.map((row) => row.brand),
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
  return prisma.$transaction(async (tx) => {
    const variants = await loadScopedVariants(tx, storeId, ids);
    const groupIds = uniqueIds(variants.map((variant) => variant.productGroupId));

    await tx.productVariant.updateMany({
      where: { id: { in: variants.map((variant) => variant.id) } },
      data: { status: archived ? "ARCHIVED" : "DRAFT" },
    });

    await syncProductGroups(tx, groupIds);
    return { updated: variants.length };
  });
};

export const updateProductVariantsStatus = async (
  storeId: string,
  ids: string[],
  status: ProductListStatus,
) => {
  return prisma.$transaction(async (tx) => {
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
    return { updated: variants.length };
  });
};

export const updateProductVariantsCategory = async (
  storeId: string,
  ids: string[],
  categoryId: string,
) => {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) {
    throw new AppError("Category not found.", "CATEGORY_NOT_FOUND", 404);
  }

  return prisma.$transaction(async (tx) => {
    const variants = await loadScopedVariants(tx, storeId, ids);
    const groupIds = uniqueIds(variants.map((variant) => variant.productGroupId));

    await tx.productGroup.updateMany({
      where: { id: { in: groupIds }, storeId },
      data: { categoryId },
    });

    return { updated: variants.length };
  });
};

export const deleteProductVariants = async (storeId: string, ids: string[]) => {
  return prisma.$transaction(async (tx) => {
    const variants = await loadScopedVariants(tx, storeId, ids);
    const groupIds = uniqueIds(variants.map((variant) => variant.productGroupId));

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

    return { deleted: variants.length };
  });
};
