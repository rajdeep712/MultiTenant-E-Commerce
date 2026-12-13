import type {
  StorefrontData,
  StorefrontProductDetail,
  StorefrontProductList,
} from "./storefront-types";

const API_BASE =
  process.env.PUBLIC_API_URL || "https://marketly.local/api";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

async function getData<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      cache: "no-store",
    });
    if (!response.ok) return null;
    const body = (await response.json()) as ApiEnvelope<T>;
    return body.data ?? null;
  } catch {
    return null;
  }
}

export function fetchStorefront(slug: string): Promise<StorefrontData | null> {
  return getData<StorefrontData>(
    `/marketplace/stores/${encodeURIComponent(slug)}`,
  );
}

export function fetchStorefrontProducts(
  slug: string,
): Promise<StorefrontProductList | null> {
  return getData<StorefrontProductList>(
    `/marketplace/stores/${encodeURIComponent(slug)}/products`,
  );
}

export function fetchStorefrontProduct(
  slug: string,
  productSlug: string,
): Promise<StorefrontProductDetail | null> {
  return getData<StorefrontProductDetail>(
    `/marketplace/stores/${encodeURIComponent(slug)}/products/${encodeURIComponent(productSlug)}`,
  );
}

export function truncateDescription(
  value: string | null | undefined,
  maxLength = 160,
): string | null {
  if (!value) return null;
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}...`;
}
