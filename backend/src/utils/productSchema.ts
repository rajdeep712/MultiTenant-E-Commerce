import { z } from "zod";
import {
  productSizeConfigSchema,
  variantSizeInputSchema,
} from "./sizeChartSchema.js";

const specSectionSchema = z.record(z.string(), z.string());

const manufacturerSchema = z.record(z.string(), specSectionSchema);

const warrantySchema = z.record(z.string(), z.string());

const tagsSchema = z
  .array(z.string())
  .optional()
  .default([])
  .transform((tags) =>
    Array.from(new Set(tags.map((tag) => tag.trim()).filter(Boolean))),
  );

const variantSchema = z.object({
  variantType: z.string().max(80).optional().default(""),
  variantValue: z.string().max(200).optional().default(""),
  name: z.string().max(500).optional().default(""),
  sku: z.string().max(100).optional().default(""),
  actualPrice: z.number().min(0, "Price must be ≥ 0"),
  sellingPrice: z.number().min(0, "Price must be ≥ 0"),
  returnPeriodDays: z
    .union([z.literal(0), z.literal(7), z.literal(14)])
    .optional()
    .default(7),
  specifications: z.record(z.string(), specSectionSchema).optional().default({}),
  quantity: z.number().int().min(0).optional().default(0),
  lowStockThreshold: z.number().int().min(0).optional().default(5),
  nestedSizeEnabled: z.boolean().optional(),
  sizes: z.array(variantSizeInputSchema).max(150).optional(),
  imageCount: z.number().int().min(0).optional().default(0),
});

export const createProductSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  brand: z.string().min(1, "Brand is required").max(200),
  categoryId: z.string().min(1, "Category is required"),
  description: z.string().optional().default(""),
  shippingWeight: z.number().min(0, "Weight must be ≥ 0"),
  tags: tagsSchema,
  seoTitle: z.string().max(200).optional().default(""),
  seoDescription: z.string().max(500).optional().default(""),
  manufacturer: manufacturerSchema.optional().default({}),
  warranty: warrantySchema.optional().default({}),
  hasVariants: z.boolean(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional().default("DRAFT"),
  groupId: z.string().min(1).optional(),
  singleVariant: variantSchema.optional(),
  variants: z.array(variantSchema).optional().default([]),
  sizeConfig: productSizeConfigSchema.optional(),
});

export const updateVariantSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  brand: z.string().min(1, "Brand is required").max(200),
  categoryId: z.string().min(1, "Category is required"),
  description: z.string().optional().default(""),
  shippingWeight: z.number().min(0, "Weight must be ≥ 0"),
  tags: tagsSchema,
  seoTitle: z.string().max(200).optional().default(""),
  seoDescription: z.string().max(500).optional().default(""),
  manufacturer: manufacturerSchema.optional().default({}),
  warranty: warrantySchema.optional().default({}),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional().default("PUBLISHED"),
  variantType: z.string().max(80).optional().default(""),
  variantValue: z.string().max(200).optional().default(""),
  // The SKU is set once at creation and can never change. A sent value is ignored.
  actualPrice: z.number().min(0, "Price must be ≥ 0"),
  sellingPrice: z.number().min(0, "Price must be ≥ 0"),
  returnPeriodDays: z
    .union([z.literal(0), z.literal(7), z.literal(14)])
    .optional()
    .default(7),
  specifications: z.record(z.string(), specSectionSchema).optional().default({}),
  quantity: z.number().int().min(0).optional().default(0),
  lowStockThreshold: z.number().int().min(0).optional().default(5),
  nestedSizeEnabled: z.boolean().optional(),
  sizes: z.array(variantSizeInputSchema).max(150).optional(),
  keepImages: z.array(z.string()).max(5).optional().default([]),
  sizeConfig: productSizeConfigSchema.optional(),
});

export const updateVariantDiscountSchema = z
  .object({
    actualPrice: z
      .number()
      .min(0, "Actual price must be 0 or more.")
      .max(99_999_999.99, "Actual price is too large.")
      .optional(),
    sellingPrice: z
      .number()
      .min(0, "Selling price must be 0 or more.")
      .max(99_999_999.99, "Selling price is too large.")
      .optional(),
    discountPercent: z
      .number()
      .min(0, "Discount must be 0 or more.")
      .max(100, "Discount cannot exceed 100%.")
      .optional(),
  })
  .refine(
    (data) =>
      data.actualPrice !== undefined ||
      data.sellingPrice !== undefined ||
      data.discountPercent !== undefined,
    {
      message: "Enter a price or discount.",
      path: ["actualPrice"],
    },
  );

const bulkProductIds = z
  .array(z.string().min(1))
  .min(1, "Select at least one product.")
  .max(100);

export const bulkArchiveSchema = z.object({
  ids: bulkProductIds,
  archived: z.boolean(),
});

export const bulkStatusSchema = z.object({
  ids: bulkProductIds,
  status: z.enum(["PUBLISHED", "DRAFT", "OUT_OF_STOCK", "ARCHIVED"]),
});

export const updateInventorySchema = z.object({
  quantity: z.coerce.number().int().min(0).max(10_000_000),
  lowStockThreshold: z.coerce.number().int().min(0).max(10_000_000),
  sizes: z
    .array(
      z.object({
        sizeLabel: z.string().trim().min(1).max(100),
        quantity: z.coerce.number().int().min(0).max(10_000_000),
        lowStockThreshold: z.coerce.number().int().min(0).max(10_000_000),
      }),
    )
    .max(100)
    .optional(),
});

export const bulkCategorySchema = z.object({
  ids: bulkProductIds,
  categoryId: z.string().min(1),
});

export const bulkDeleteSchema = z.object({
  ids: bulkProductIds,
});
