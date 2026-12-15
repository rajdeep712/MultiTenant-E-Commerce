import { Suspense } from "react";
import type { Metadata } from "next";
import { MarketplaceContent } from "@/components/marketplace/marketplace-content";
import { parseQuery } from "@/lib/marketplace-query";
import {
  fetchMarketplaceHome,
  fetchMarketplaceProducts,
} from "@/lib/server-catalog";

export const metadata: Metadata = {
  title: "Marketplace | Marketly",
  description:
    "Discover products from thousands of independent sellers. Browse stores, find deals, and shop the best of Marketly's marketplace.",
  alternates: {
    canonical: "/marketplace",
  },
};

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const urlParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const item of value) urlParams.append(key, item);
    } else if (value !== undefined) {
      urlParams.set(key, value);
    }
  }

  const query = parseQuery(urlParams);
  const [products, home] = await Promise.all([
    fetchMarketplaceProducts(query),
    fetchMarketplaceHome(),
  ]);

  const initialProducts = products
    ? {
        groups: products.groups,
        nextCursor: products.page.nextCursor,
        hasMore: products.page.hasMore,
        total: products.page.total,
      }
    : null;

  return (
    <Suspense>
      <MarketplaceContent
        initialProducts={initialProducts}
        initialHome={home}
      />
    </Suspense>
  );
}
