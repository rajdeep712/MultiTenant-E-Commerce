import { z } from "zod";
const specPairSchema = z.object({
    key: z.string().min(1, "Key is required"),
    value: z.string().min(1, "Value is required"),
});
const variantSchema = z.object({
    variantValue: z.string().max(200).optional().default(""),
    name: z.string().max(500).optional().default(""),
    sku: z.string().min(1, "SKU is required").max(100),
    actualPrice: z.number().min(0, "Price must be ≥ 0"),
    sellingPrice: z.number().min(0, "Price must be ≥ 0"),
    specifications: z.array(specPairSchema).optional().default([]),
    variantStatus: z.enum(["IN_STOCK", "OUT_OF_STOCK", "LOW_STOCK"]).optional().default("IN_STOCK"),
    quantity: z.number().int().min(0).optional().default(0),
    lowStockThreshold: z.number().int().min(0).optional().default(5),
    imageCount: z.number().int().min(0).optional().default(0),
});
export const createProductSchema = z.object({
    title: z.string().min(1, "Title is required").max(500),
    brand: z.string().min(1, "Brand is required").max(200),
    categoryId: z.string().min(1, "Category is required"),
    description: z.string().optional().default(""),
    shippingWeight: z.number().min(0, "Weight must be ≥ 0"),
    tags: z.array(z.string()).optional().default([]),
    seoTitle: z.string().max(200).optional().default(""),
    seoDescription: z.string().max(500).optional().default(""),
    hasVariants: z.boolean(),
    status: z.enum(["DRAFT", "PUBLISHED"]).optional().default("DRAFT"),
    singleVariant: variantSchema.optional(),
    variants: z.array(variantSchema).optional().default([]),
});
