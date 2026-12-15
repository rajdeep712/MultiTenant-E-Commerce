"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MarketplaceNavigation } from "./marketplace-navigation";
import { BentoGrid } from "./bento-grid";
import { MarketplaceCategories } from "./marketplace-categories";
import { FeaturedStores } from "./featured-stores";
import { MarketplaceFilters } from "./marketplace-filters";
import { ProductGrid } from "./product-grid";
import { useMarketplaceHome, useMarketplaceProducts } from "@/hooks/use-marketplace";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal } from "lucide-react";
import {
  parseQuery,
  serializeQuery,
  SORT_OPTIONS,
  type MarketplaceQuery,
  type MarketplaceSort,
} from "@/lib/marketplace-query";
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
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const query = useMemo(
    () => parseQuery(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  const setQuery = useCallback(
    (patch: Partial<MarketplaceQuery>) => {
      const next = { ...query, ...patch };
      const qs = serializeQuery(next);
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [query, pathname, router],
  );

  const products = useMarketplaceProducts(query, initialProducts);
  const home = useMarketplaceHome(initialHome);
  const facets = home.data?.facets;

  return (
    <main className="relative min-h-screen noise-overlay">
      <MarketplaceNavigation />

      {/* Spacer for fixed nav */}
      <div className="h-24" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Bento Grid Hero */}
        <BentoGrid data={home.data} loading={home.loading} />

        {/* Categories */}
        <MarketplaceCategories
          categories={home.data?.categories ?? []}
          active={query.category}
          onChange={(slug) => setQuery({ category: slug })}
        />

        {/* Featured Stores */}
        <FeaturedStores data={home.data} loading={home.loading} />

        {/* Main Layout: Sidebar + Products */}
        <div className="py-12 lg:py-16">
          {/* Mobile filter trigger */}
          <div className="flex items-center justify-between mb-8 lg:hidden">
            <div>
              <h2 className="text-xl font-display">All Products</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {products.loading ? "Loading…" : `${products.total} results`}
              </p>
            </div>
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-foreground/15 gap-2"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filters
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-full sm:max-w-md overflow-y-auto"
              >
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <div className="mt-4">
                  <MarketplaceFilters
                    query={query}
                    brands={facets?.brands ?? []}
                    priceBounds={facets?.priceRange ?? { min: 0, max: 0 }}
                    onChange={setQuery}
                  />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          <div className="flex gap-10">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block w-[260px] shrink-0">
              <div className="sticky top-24">
                <h3 className="text-sm font-medium mb-5">Filters</h3>
                <MarketplaceFilters
                  query={query}
                  brands={facets?.brands ?? []}
                  priceBounds={facets?.priceRange ?? { min: 0, max: 0 }}
                  onChange={setQuery}
                />
              </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              <div className="hidden lg:flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-display">All Products</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {products.loading
                      ? "Loading…"
                      : products.refreshing
                        ? "Updating…"
                        : `${products.total} result${products.total === 1 ? "" : "s"}`}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
                  <select
                    value={query.sort}
                    onChange={(e) =>
                      setQuery({ sort: e.target.value as MarketplaceSort })
                    }
                    className="text-sm border border-foreground/15 rounded-full px-4 py-2 bg-transparent text-foreground focus:outline-none focus:border-foreground/40"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <ProductGrid {...products} />
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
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