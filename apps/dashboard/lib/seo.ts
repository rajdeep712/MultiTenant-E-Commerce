export const productMetaTitleSuffix = (storeName?: string | null): string =>
  ` | ${storeName?.trim() || "Marketly"} | Marketly`;

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const stripProductMetaTitleSuffix = (
  value: string,
  storeName?: string | null,
): string => {
  const store = storeName?.trim() || "Marketly";
  return value
    .replace(
      new RegExp(`\\s*\\|\\s*${escapeRegExp(store)}\\s*\\|\\s*Marketly\\s*$`, "i"),
      "",
    )
    .replace(/\s*\|[^|]*\|\s*Marketly\s*$/i, "")
    .replace(/\s*\|\s*Marketly\s*$/i, "")
    .trim();
};

export const buildProductMetaTitle = (
  base: string,
  storeName?: string | null,
  fallback = "Product title",
): string => {
  const clean = stripProductMetaTitleSuffix(base, storeName);
  return `${clean || fallback}${productMetaTitleSuffix(storeName)}`;
};
