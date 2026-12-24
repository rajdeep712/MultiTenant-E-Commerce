export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export const deriveStockStatus = (
  quantity: number,
  lowStockThreshold: number,
): StockStatus => {
  if (quantity <= 0) return "OUT_OF_STOCK";
  if (quantity <= lowStockThreshold) return "LOW_STOCK";
  return "IN_STOCK";
};

export const stockStatusLabel: Record<StockStatus, string> = {
  IN_STOCK: "In stock",
  LOW_STOCK: "Low stock",
  OUT_OF_STOCK: "Out of stock",
};

export const stockStatusTone: Record<StockStatus, string> = {
  IN_STOCK: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  LOW_STOCK: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  OUT_OF_STOCK: "bg-destructive/10 text-destructive",
};
