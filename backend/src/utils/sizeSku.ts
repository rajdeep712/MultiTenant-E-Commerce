import type { Prisma } from "../../generated/prisma/client.js";

const MAX_SKU_LENGTH = 100;
const MAX_VARIANT_SKU_LENGTH = 59;
const MAX_SIZE_LABEL_LENGTH = 40;

const sanitizeSkuPart = (
  value: string,
  maxLength: number,
  fallback: string,
): string => {
  const sanitized = value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return sanitized || fallback;
};

export const buildSizeSkuBase = (variantSku: string, sizeLabel: string) =>
  `${sanitizeSkuPart(variantSku, MAX_VARIANT_SKU_LENGTH, "SKU")}-${sanitizeSkuPart(
    sizeLabel,
    MAX_SIZE_LABEL_LENGTH,
    "SIZE",
  )}`;

export const loadTakenSkus = async (
  tx: Prisma.TransactionClient,
  options: { excludeVariantIds?: string[] } = {},
): Promise<Set<string>> => {
  const excludeVariantIds = options.excludeVariantIds ?? [];
  const [variants, sizes] = await Promise.all([
    tx.productVariant.findMany({ select: { sku: true } }),
    tx.variantSizeInventory.findMany({
      where:
        excludeVariantIds.length > 0
          ? { productVariantId: { notIn: excludeVariantIds } }
          : undefined,
      select: { sku: true },
    }),
  ]);
  return new Set(
    [...variants, ...sizes].map((row) => row.sku.trim().toUpperCase()),
  );
};

export const claimSizeSku = (
  variantSku: string,
  sizeLabel: string,
  taken: Set<string>,
): string => {
  const base = buildSizeSkuBase(variantSku, sizeLabel);
  let candidate = base;
  let suffix = 2;
  while (taken.has(candidate.toUpperCase())) {
    const suffixText = `-${suffix}`;
    const prefix = base
      .slice(0, MAX_SKU_LENGTH - suffixText.length)
      .replace(/-+$/g, "");
    candidate = `${prefix}${suffixText}`;
    suffix += 1;
  }
  taken.add(candidate.toUpperCase());
  return candidate;
};
