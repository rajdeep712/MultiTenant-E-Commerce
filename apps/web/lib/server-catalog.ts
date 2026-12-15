import { cookies } from "next/headers";
import type {
  MarketplaceGroup,
  MarketplaceGroupsBatch,
  MarketplaceHome,
  MarketplaceProductDetail,
  MarketplaceProductsPage,
  MarketplaceSellerStates,
  MarketplaceTopProducts,
} from "@/lib/marketplace-types";
import type { MarketplaceQuery } from "@/lib/marketplace-query";
import { serializeQuery } from "@/lib/marketplace-query";
import type {
  StorefrontData,
  StorefrontProduct,
  StorefrontProductDetail,
  StorefrontProductIds,
  StorefrontProductList,
  StorefrontProductsBatch,
} from "@/lib/storefront-types";

const REVALIDATE_SECONDS = 60;
const BATCH_SIZE = 50;
const API_REQUEST_TIMEOUT_MS = 4000;

const normalizeApiBase = (value: string | undefined): string | null => {
  const base = value?.trim().replace(/\/+$/, "");
  return base ? base : null;
};

const apiBases = [
  normalizeApiBase(process.env.PUBLIC_API_URL),
  normalizeApiBase(process.env.NEXT_PUBLIC_API_URL),
  "http://127.0.0.1:5000/api",
  "http://localhost:5000/api",
  "https://marketly.local/api",
].filter((base): base is string => Boolean(base));

const API_BASES = [...new Set(apiBases)];
let resolvedApiBase: string | null = null;

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

const chunk = <T,>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
};

const uniqueIds = (ids: string[]): string[] => [...new Set(ids.filter(Boolean))];

async function getAuthCookie(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;
  return token ? `accessToken=${token}` : null;
}

async function serverGet<T>(path: string, tags: string[]): Promise<T | null> {
  const authCookie = await getAuthCookie();
  const bases = resolvedApiBase ? [resolvedApiBase] : API_BASES;

  for (const base of bases) {
    try {
      const response = await fetch(
        `${base}${path}`,
        authCookie
          ? {
              headers: { Cookie: authCookie },
              cache: "no-store",
              signal: AbortSignal.timeout(API_REQUEST_TIMEOUT_MS),
            }
          : {
              next: { revalidate: REVALIDATE_SECONDS, tags },
              signal: AbortSignal.timeout(API_REQUEST_TIMEOUT_MS),
            },
      );
      if (!response.ok) continue;

      const body = (await response.json()) as ApiEnvelope<T>;
      resolvedApiBase = base;
      return body.data ?? null;
    } catch {
      continue;
    }
  }

  return null;
}

async function marketplaceGroupsByIds(
  ids: string[],
  tags: string[],
): Promise<MarketplaceGroup[] | null> {
  const unique = uniqueIds(ids);
  if (unique.length === 0) return [];

  const responses = await Promise.all(
    chunk(unique, BATCH_SIZE).map((batch) =>
      serverGet<MarketplaceGroupsBatch>(
        `/marketplace/product-groups/batch?ids=${encodeURIComponent(batch.join(","))}`,
        tags,
      ),
    ),
  );
  if (responses.some((response) => response === null)) return null;

  const byId = new Map<string, MarketplaceGroup>();
  for (const response of responses) {
    for (const group of response?.groups ?? []) {
      byId.set(group.groupId, group);
    }
  }

  return unique
    .map((id) => byId.get(id))
    .filter((group): group is MarketplaceGroup => Boolean(group));
}

async function storefrontProductsByIds(
  slug: string,
  ids: string[],
  tags: string[],
): Promise<StorefrontProduct[] | null> {
  const unique = uniqueIds(ids);
  if (unique.length === 0) return [];

  const responses = await Promise.all(
    chunk(unique, BATCH_SIZE).map((batch) =>
      serverGet<StorefrontProductsBatch>(
        `/marketplace/stores/${encodeURIComponent(slug)}/products/batch?ids=${encodeURIComponent(batch.join(","))}`,
        tags,
      ),
    ),
  );
  if (responses.some((response) => response === null)) return null;

  const byId = new Map<string, StorefrontProduct>();
  for (const response of responses) {
    for (const product of response?.products ?? []) {
      byId.set(product.id, product);
    }
  }

  return unique
    .map((id) => byId.get(id))
    .filter((product): product is StorefrontProduct => Boolean(product));
}

export async function fetchMarketplaceProducts(
  query: MarketplaceQuery,
): Promise<{
  page: MarketplaceProductsPage;
  groups: MarketplaceGroup[];
} | null> {
  const qs = serializeQuery(query);
  const page = await serverGet<MarketplaceProductsPage>(
    `/marketplace/products${qs ? `?${qs}` : ""}`,
    ["marketplace:products"],
  );
  if (!page) return null;

  const groups = await marketplaceGroupsByIds(page.groupIds, [
    "marketplace:products",
  ]);
  if (!groups) return null;

  return { page, groups };
}

export function fetchMarketplaceHome(): Promise<MarketplaceHome | null> {
  return serverGet<MarketplaceHome>("/marketplace/home", [
    "marketplace:home",
  ]);
}

export function fetchMarketplaceTopProducts(): Promise<MarketplaceTopProducts | null> {
  return serverGet<MarketplaceTopProducts>(
    "/marketplace/home/top-products",
    ["marketplace:home"],
  );
}

export function fetchMarketplaceSellerStates(): Promise<MarketplaceSellerStates | null> {
  return serverGet<MarketplaceSellerStates>(
    "/marketplace/home/seller-states",
    ["marketplace:home"],
  );
}

export function fetchMarketplaceProduct(
  slug: string,
): Promise<MarketplaceProductDetail | null> {
  return serverGet<MarketplaceProductDetail>(
    `/marketplace/products/${encodeURIComponent(slug)}`,
    [`marketplace:product:${slug}`],
  );
}

export function fetchStorefrontData(
  slug: string,
): Promise<StorefrontData | null> {
  return serverGet<StorefrontData>(
    `/marketplace/stores/${encodeURIComponent(slug)}`,
    [`store:${slug}`],
  );
}

export async function fetchStorefrontCatalog(
  slug: string,
): Promise<StorefrontProductList | null> {
  const list = await serverGet<StorefrontProductIds>(
    `/marketplace/stores/${encodeURIComponent(slug)}/products`,
    [`store:${slug}:products`],
  );
  if (!list) return null;

  const products = await storefrontProductsByIds(slug, list.productIds, [
    `store:${slug}:products`,
  ]);
  if (!products) return null;

  return { store: list.store, products };
}

export function fetchStorefrontProduct(
  slug: string,
  productSlug: string,
): Promise<StorefrontProductDetail | null> {
  return serverGet<StorefrontProductDetail>(
    `/marketplace/stores/${encodeURIComponent(slug)}/products/${encodeURIComponent(productSlug)}`,
    [`store:${slug}:product:${productSlug}`],
  );
}
