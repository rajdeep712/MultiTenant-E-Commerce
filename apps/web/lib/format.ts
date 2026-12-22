const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(value: number): string {
  return inrFormatter.format(Number.isFinite(value) ? value : 0);
}

export function toHttps(url: string | null | undefined): string {
  if (!url) return "";
  return url.replace(/^http:\/\//, "https://");
}

export function discountPercent(
  actualPrice: number,
  sellingPrice: number,
): number {
  if (!actualPrice || actualPrice <= sellingPrice) return 0;
  return Math.round(((actualPrice - sellingPrice) / actualPrice) * 100);
}

export function truncateVariantLabel(value: string, maxLength = 10): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength)}...`;
}

export function prettifySlug(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
