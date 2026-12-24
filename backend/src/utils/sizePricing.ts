const round2 = (value: number): number => Math.round(value * 100) / 100;

export const isSizeVariantType = (
  variantType: string | null | undefined,
): boolean => (variantType ?? "").trim().toLowerCase() === "size";

const numericOr = (value: unknown, fallback: number): number => {
  if (value === null || value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? round2(parsed) : fallback;
};

export interface VariantPriceSource {
  sellingPrice: unknown;
  actualPrice: unknown;
}

export interface SizePriceSource {
  sellingPrice?: unknown;
  actualPrice?: unknown;
}

export const effectiveSizePrices = (
  variant: VariantPriceSource,
  sizeEntry?: SizePriceSource | null,
): { sellingPrice: number; actualPrice: number } => {
  const baseSelling = Math.max(0, numericOr(variant.sellingPrice, 0));
  const baseActual = Math.max(0, numericOr(variant.actualPrice, baseSelling));
  return {
    sellingPrice: Math.max(
      0,
      numericOr(sizeEntry?.sellingPrice, baseSelling),
    ),
    actualPrice: Math.max(0, numericOr(sizeEntry?.actualPrice, baseActual)),
  };
};

export const sizePriceOverride = (
  value: number | null | undefined,
  variantValue: unknown,
): number | null => {
  if (value === null || value === undefined) return null;
  const rounded = round2(value);
  const base = numericOr(variantValue, 0);
  return Math.abs(rounded - base) < 0.005 ? null : rounded;
};
