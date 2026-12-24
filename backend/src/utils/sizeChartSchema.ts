import { z } from "zod";

export const SIZE_CHART_BASES = ["BODY", "GARMENT", "PRODUCT_DIMENSIONS"] as const;
export const SIZE_CHART_UNITS = ["cm", "in"] as const;
export const SIZE_CHART_SOURCE_TYPES = [
  "BRAND_OFFICIAL",
  "PLATFORM_STANDARD",
  "PUBLIC_REFERENCE",
  "ADMIN_IMPORTED",
  "DEVELOPMENT_EXAMPLE",
  "CUSTOM",
] as const;
export const SIZE_CHART_VERIFICATIONS = ["UNVERIFIED", "VERIFIED", "REJECTED"] as const;
export const SIZE_CHART_STATUSES = ["ACTIVE", "ARCHIVED"] as const;

const fieldKeyPattern = /^[a-zA-Z][a-zA-Z0-9_]*$/;

export const sizeChartFieldSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "Field key is required.")
    .max(60)
    .regex(fieldKeyPattern, "Use letters, numbers and underscores only."),
  label: z.string().trim().min(1, "Field label is required.").max(120),
  unit: z.string().trim().max(20).optional().nullable(),
  basis: z.enum(SIZE_CHART_BASES).optional().default("BODY"),
  fieldType: z.enum(["NUMBER", "TEXT"]).optional().default("NUMBER"),
  required: z.boolean().optional().default(true),
  helpText: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.number().int().min(0).max(500).optional(),
});

const cellValueSchema = z.union([z.string(), z.number()]).transform((value) => String(value).trim());

export const sizeChartRowSchema = z.object({
  label: z.string().trim().min(1, "Size label is required.").max(100),
  values: z.record(z.string(), cellValueSchema).default({}),
  isFreeSize: z.boolean().optional().default(false),
  sortOrder: z.number().int().min(0).max(500).optional(),
});

const baseChartFields = {
  name: z.string().trim().min(1, "Chart name is required.").max(180),
  description: z.string().trim().max(1000).optional().nullable(),
  categorySlug: z.string().trim().max(120).optional().nullable(),
  templateKey: z.string().trim().min(1).max(80),
  sizeSystem: z.string().trim().min(1).max(50),
  subtype: z.string().trim().max(50).optional().nullable(),
  brand: z.string().trim().max(120).optional().nullable(),
  fit: z.string().trim().max(40).optional().nullable(),
  market: z.string().trim().min(2).max(20).optional().default("IN"),
  basis: z.enum(SIZE_CHART_BASES).default("BODY"),
  unit: z.enum(SIZE_CHART_UNITS).default("cm"),
  notes: z.string().trim().max(2000).optional().nullable(),
  fields: z.array(sizeChartFieldSchema).min(1, "Add at least one measurement field.").max(40),
  rows: z.array(sizeChartRowSchema).min(1, "Add at least one size row.").max(150),
};

const validateUniqueLabels = (
  value: { fields: Array<{ key: string }>; rows: Array<{ label: string }> },
  ctx: z.RefinementCtx,
) => {
  const fieldKeys = new Set<string>();
  value.fields.forEach((field, index) => {
    if (fieldKeys.has(field.key)) {
      ctx.addIssue({
        code: "custom",
        path: ["fields", index, "key"],
        message: "Field keys must be unique.",
      });
    }
    fieldKeys.add(field.key);
  });
  const sizeLabels = new Set<string>();
  value.rows.forEach((row, index) => {
    const normalized = row.label.toLowerCase();
    if (sizeLabels.has(normalized)) {
      ctx.addIssue({
        code: "custom",
        path: ["rows", index, "label"],
        message: "Size labels must be unique.",
      });
    }
    sizeLabels.add(normalized);
  });
};

export const sizeChartInputSchema = z
  .object({
    ...baseChartFields,
    sourceType: z.enum(SIZE_CHART_SOURCE_TYPES).optional(),
    sourceUrl: z.string().trim().url("Enter a valid source URL.").max(500).optional().nullable(),
    sourceLabel: z.string().trim().max(200).optional().nullable(),
    verification: z.enum(SIZE_CHART_VERIFICATIONS).optional(),
    verificationNotes: z.string().trim().max(1000).optional().nullable(),
    status: z.enum(SIZE_CHART_STATUSES).optional(),
  })
  .superRefine(validateUniqueLabels);

export const sizeChartImportSchema = z.object({
  formatVersion: z.number().int().optional().default(1),
  name: z.string().trim().min(1).max(180).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  categorySlug: z.string().trim().max(120).optional().nullable(),
  templateKey: z.string().trim().min(1).max(80),
  sizeSystem: z.string().trim().min(1).max(50),
  subtype: z.string().trim().max(50).optional().nullable(),
  brand: z.string().trim().max(120).optional().nullable(),
  fit: z.string().trim().max(40).optional().nullable(),
  market: z.string().trim().min(2).max(20).optional().default("IN"),
  basis: z.enum(SIZE_CHART_BASES).default("BODY"),
  unit: z.enum(SIZE_CHART_UNITS).default("cm"),
  notes: z.string().trim().max(2000).optional().nullable(),
  fields: z.array(sizeChartFieldSchema).min(1).max(40),
  rows: z.array(sizeChartRowSchema).min(1).max(150),
  sourceLabel: z.string().trim().max(200).optional().nullable(),
  sourceUrl: z.string().trim().max(500).optional().nullable(),
});

export const productSizeConfigSchema = z
  .object({
    useSizeChart: z.boolean().optional().default(false),
    chartId: z.string().trim().min(1).optional().nullable(),
    selectedSizes: z.array(z.string().trim().min(1).max(100)).max(150).optional().default([]),
    nestedSizeEnabled: z.boolean().optional().default(false),
    subtype: z.string().trim().max(50).optional().nullable(),
    templateKey: z.string().trim().max(80).optional().nullable(),
    sizeSystem: z.string().trim().max(50).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.useSizeChart && !value.chartId) {
      ctx.addIssue({
        code: "custom",
        path: ["chartId"],
        message: "Select a size chart.",
      });
    }
    if (value.useSizeChart && value.selectedSizes.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["selectedSizes"],
        message: "Select at least one available size.",
      });
    }
    if (value.nestedSizeEnabled && !value.useSizeChart) {
      ctx.addIssue({
        code: "custom",
        path: ["nestedSizeEnabled"],
        message: "Select a size chart before enabling size-level stock.",
      });
    }
  });

export const variantSizeInputSchema = z.object({
  label: z.string().trim().min(1).max(100),
  quantity: z.number().int().min(0).max(10_000_000).optional().default(0),
  lowStockThreshold: z.number().int().min(0).max(10_000_000).optional().default(5),
  sellingPrice: z.number().min(0).max(99_999_999.99).optional(),
  actualPrice: z.number().min(0).max(99_999_999.99).optional(),
});

export type SizeChartInput = z.infer<typeof sizeChartInputSchema>;
export type SizeChartImportInput = z.infer<typeof sizeChartImportSchema>;
export type ProductSizeConfigInput = z.infer<typeof productSizeConfigSchema>;
export type VariantSizeInput = z.infer<typeof variantSizeInputSchema>;
