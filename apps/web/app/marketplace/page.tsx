import { Suspense } from "react";
import type { Metadata } from "next";
import { MarketplaceContent } from "@/components/marketplace/marketplace-content";
import {
  fetchMarketplaceCategories,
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

export default async function MarketplacePage() {
  const [products, home, categories] = await Promise.all([
    fetchMarketplaceProducts(),
    fetchMarketplaceHome(),
    fetchMarketplaceCategories(),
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
        initialCategories={categories}
      />
    </Suspense>
  );
}
