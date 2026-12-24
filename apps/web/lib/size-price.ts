export interface PricedVariantSize {
  label: string;
  sellingPrice: number;
  actualPrice: number;
}

export interface PricedVariant {
  sellingPrice: number;
  actualPrice: number;
  sizes?: PricedVariantSize[] | null;
}

export const effectiveSizePrices = (
  variant: PricedVariant | null | undefined,
  sizeLabel?: string | null,
): { sellingPrice: number; actualPrice: number } => {
  if (!variant) return { sellingPrice: 0, actualPrice: 0 };
  const label = typeof sizeLabel === "string" ? sizeLabel.trim() : "";
  const size = label
    ? variant.sizes?.find((entry) => entry.label === label)
    : undefined;
  const sellingPrice = Number(
    size ? size.sellingPrice : variant.sellingPrice,
  );
  const actualPrice = Number(size ? size.actualPrice : variant.actualPrice);
  return {
    sellingPrice: Number.isFinite(sellingPrice) ? sellingPrice : 0,
    actualPrice: Number.isFinite(actualPrice)
      ? actualPrice
      : Number.isFinite(sellingPrice)
        ? sellingPrice
        : 0,
  };
};

export const discountPercentFor = (
  sellingPrice: number,
  actualPrice: number,
): number =>
  actualPrice > sellingPrice && actualPrice > 0
    ? Math.round(((actualPrice - sellingPrice) / actualPrice) * 100)
    : 0;
