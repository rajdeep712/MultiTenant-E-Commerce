"use client";

import { MarketplaceNavigation } from "./marketplace-navigation";
import { BentoGrid } from "./bento-grid";
import { MarketplaceCategories } from "./marketplace-categories";
import { FeaturedStores } from "./featured-stores";
import { ProductGrid } from "./product-grid";
import { useMarketplaceHome, useMarketplaceProducts } from "@/hooks/use-marketplace";
import type {
  MarketplaceHome,
  MarketplaceProductsInitialData,
} from "@/lib/marketplace-types";

export function MarketplaceContent({
  initialProducts = null,
  initialHome = null,
}: {
  initialProducts?: MarketplaceProductsInitialData | null;
  initialHome?: MarketplaceHome | null;
}) {
  const products = useMarketplaceProducts(initialProducts);
  const home = useMarketplaceHome(initialHome);

  return (
    <main className="relative min-h-screen noise-overlay">
      <MarketplaceNavigation />

      {/* Spacer for fixed nav */}
      <div className="h-24" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <BentoGrid data={home.data} loading={home.loading} />

        <MarketplaceCategories categories={home.data?.categories ?? []} />

        <FeaturedStores data={home.data} loading={home.loading} />

        <div className="py-12 lg:py-16">
          <div className="mb-8">
            <h2 className="text-2xl font-display">All Products</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {products.loading
                ? "Loading..."
                : products.refreshing
                  ? "Updating..."
                  : `${products.total} result${products.total === 1 ? "" : "s"}`}
            </p>
          </div>

          <ProductGrid {...products} />
        </div>
      </div>

      <footer className="border-t border-foreground/10 py-12">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="font-display text-xl tracking-tight">
                Marketly
              </span>
              <span className="text-muted-foreground font-mono text-[10px] mt-0.5">
                TM
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              © 2026 Marketly. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
