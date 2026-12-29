"use client";

import { MarketplaceNavigation } from "./marketplace-navigation";
import { BentoGrid } from "./bento-grid";
import { MarketplaceCategories } from "./marketplace-categories";
import { MarketplaceCategoryExplorer } from "./marketplace-category-explorer";
import { FeaturedStores } from "./featured-stores";
import { ProductGrid } from "./product-grid";
import { useMarketplaceHome, useMarketplaceProducts } from "@/hooks/use-marketplace";
import { useMarketplaceCategories } from "@/hooks/use-marketplace-categories";
import type {
  MarketplaceCategoryNavigation,
  MarketplaceHome,
  MarketplaceProductsInitialData,
} from "@/lib/marketplace-types";

export function MarketplaceContent({
  initialProducts = null,
  initialHome = null,
  initialCategories = null,
}: {
  initialProducts?: MarketplaceProductsInitialData | null;
  initialHome?: MarketplaceHome | null;
  initialCategories?: MarketplaceCategoryNavigation | null;
}) {
  const products = useMarketplaceProducts(initialProducts);
  const { category: selectedCategory, setCategory, onProductNavigate } =
    products;
  const {
    groups,
    total,
    hasMore,
    loading,
    refreshing,
    loadingMore,
    error,
    loadMore,
    retry,
  } = products;
  const home = useMarketplaceHome(initialHome);
  const categories = useMarketplaceCategories(initialCategories);

  const selectedCategoryName =
    categories.data?.leaves.find((leaf) => leaf.slug === selectedCategory)
      ?.name ?? null;

  return (
    <main className="relative min-h-screen noise-overlay">
      <MarketplaceNavigation />

      {/* Spacer for fixed nav */}
      <div className="h-24" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <BentoGrid data={home.data} loading={home.loading} />

        <MarketplaceCategoryExplorer
          parents={categories.data?.parents ?? []}
          loading={categories.loading}
        />

        <FeaturedStores data={home.data} loading={home.loading} />

        <div className="py-12 lg:py-16">
          <MarketplaceCategories
            navigation={categories.data}
            loading={categories.loading}
            selectedCategory={selectedCategory}
            onSelectCategory={setCategory}
          />

          <div className="mb-8">
            <h2 className="text-2xl font-display">
              {selectedCategoryName ?? "All Products"}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {loading
                ? "Loading..."
                : refreshing
                  ? "Updating..."
                  : `${total} result${total === 1 ? "" : "s"}`}
            </p>
          </div>

          <ProductGrid
            groups={groups}
            total={total}
            hasMore={hasMore}
            loading={loading}
            refreshing={refreshing}
            loadingMore={loadingMore}
            error={error}
            loadMore={loadMore}
            retry={retry}
            onProductNavigate={onProductNavigate}
            emptyMessage={
              selectedCategory
                ? "No products are available in this category yet."
                : undefined
            }
          />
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
