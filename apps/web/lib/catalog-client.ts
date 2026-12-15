import { api } from "@/lib/api";
import type {
  MarketplaceGroup,
  MarketplaceGroupsBatch,
} from "@/lib/marketplace-types";
import type {
  StorefrontProduct,
  StorefrontProductsBatch,
} from "@/lib/storefront-types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

const BATCH_SIZE = 50;

const chunk = <T,>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
};

const uniqueIds = (ids: string[]): string[] => [...new Set(ids.filter(Boolean))];

export async function fetchMarketplaceGroupsByIds(
  ids: string[],
): Promise<MarketplaceGroup[]> {
  const unique = uniqueIds(ids);
  if (unique.length === 0) return [];

  const responses = await Promise.all(
    chunk(unique, BATCH_SIZE).map((batch) =>
      api.get<ApiEnvelope<MarketplaceGroupsBatch>>(
        "/marketplace/product-groups/batch",
        { params: { ids: batch.join(",") } },
      ),
    ),
  );

  const byId = new Map<string, MarketplaceGroup>();
  for (const response of responses) {
    for (const group of response.data.data.groups) {
      byId.set(group.groupId, group);
    }
  }

  return unique
    .map((id) => byId.get(id))
    .filter((group): group is MarketplaceGroup => Boolean(group));
}

export async function fetchStorefrontProductsByIds(
  slug: string,
  ids: string[],
): Promise<StorefrontProduct[]> {
  const unique = uniqueIds(ids);
  if (unique.length === 0) return [];

  const responses = await Promise.all(
    chunk(unique, BATCH_SIZE).map((batch) =>
      api.get<ApiEnvelope<StorefrontProductsBatch>>(
        `/marketplace/stores/${encodeURIComponent(slug)}/products/batch`,
        { params: { ids: batch.join(",") } },
      ),
    ),
  );

  const byId = new Map<string, StorefrontProduct>();
  for (const response of responses) {
    for (const product of response.data.data.products) {
      byId.set(product.id, product);
    }
  }

  return unique
    .map((id) => byId.get(id))
    .filter((product): product is StorefrontProduct => Boolean(product));
}
