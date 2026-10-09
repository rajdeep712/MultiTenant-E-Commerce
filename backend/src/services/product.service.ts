import prisma from "../db/prisma.js";
import { uploadImage } from "../utils/cloudinary/uploadImage.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";

interface SpecPair {
  key: string;
  value: string;
}

interface VariantInput {
  variantValue?: string;
  name?: string;
  sku: string;
  actualPrice: number;
  sellingPrice: number;
  specifications?: SpecPair[];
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
          sku: v.sku,
          name: variantName,
          variantValue: v.variantValue || null,
          actualPrice: v.actualPrice,
          sellingPrice: v.sellingPrice,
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
