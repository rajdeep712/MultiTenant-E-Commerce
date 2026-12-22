"use client";

import { useState } from "react";
import { ArrowUpDown, SlidersHorizontal } from "lucide-react";
import { MarketplaceNavigation } from "./marketplace-navigation";
import { MarketplaceFilters } from "./marketplace-filters";
import { ProductGrid } from "./product-grid";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useSearchResults } from "@/hooks/use-search-results";
import { useMarketplaceCategories } from "@/hooks/use-marketplace-categories";
import { SEARCH_SORT_OPTIONS } from "@/lib/search-query";
import type {
  MarketplaceCategoryNavigation,
} from "@/lib/marketplace-types";
import type { SearchResponse, SearchState } from "@/lib/search-types";

const categoryLabel = (
  navigation: MarketplaceCategoryNavigation | null,
  slug: string | null,
): string | null => {
  if (!navigation || !slug) return null;
  const parent = navigation.parents.find((item) => item.slug === slug);
  if (parent) return parent.name;
  for (const item of navigation.parents) {
    const leaf = item.leaves.find((entry) => entry.slug === slug);
    if (leaf) return leaf.name;
  }
  return null;
};

export function SearchPageContent({
  initialState,
  initialData,
  initialCategories = null,
}: {
  initialState: SearchState;
  initialData: SearchResponse | null;
  initialCategories?: MarketplaceCategoryNavigation | null;
}) {
  const search = useSearchResults(initialState, initialData);
  const categoryNavigation = useMarketplaceCategories(initialCategories);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const facets = search.facets;
  const response = search.response;
  const hasQuery = search.state.q.trim().length > 0;
  const displayQuery = response?.wasCorrected ? response.query : search.state.q;
  const activeCategoryName = categoryLabel(
    categoryNavigation.data,
    search.state.category,
  );

  const renderFilters = () => (
    <MarketplaceFilters
      query={search.state}
      categories={facets?.categories ?? []}
      categoryNavigation={categoryNavigation.data}
      brands={facets?.brands ?? []}
      priceBounds={facets?.priceRange ?? { min: 0, max: 0 }}
      onChange={search.updateState}
    />
  );

  return (
    <main className="relative min-h-screen noise-overlay">
      <MarketplaceNavigation />
      <div className="h-24" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-8 lg:py-12">
        {response?.wasCorrected && (
          <div className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 text-sm">
            <span>
              Showing results for{" "}
              <span className="font-medium">&quot;{response.query}&quot;</span>{" "}
              ({response.total} results)
            </span>
            <button
              type="button"
              onClick={() =>
                search.updateState({
                  q: response.originalQuery,
                  exact: true,
                })
              }
              className="cursor-pointer font-medium underline underline-offset-4 hover:opacity-80"
            >
              Search instead for &quot;{response.originalQuery}&quot;
            </button>
          </div>
        )}

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display tracking-tight text-balance">
              {hasQuery
                ? `Search results for "${displayQuery}"`
                : activeCategoryName
                  ? activeCategoryName
                  : "All products"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              {search.loading
                ? "Searching..."
                : search.refreshing
                  ? "Updating..."
                  : `${search.total} result${search.total === 1 ? "" : "s"}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-foreground/15 gap-2 lg:hidden"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filters
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                data-lenis-prevent
                className="w-full sm:max-w-md overflow-y-auto overscroll-contain"
              >
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <div className="mt-4">{renderFilters()}</div>
              </SheetContent>
            </Sheet>

            <div className="flex items-center gap-2 text-sm">
              <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
              <Select
                value={search.state.sort}
                onValueChange={(value) =>
                  search.updateState({ sort: value as SearchState["sort"] })
                }
              >
                <SelectTrigger
                  aria-label="Sort search results"
                  className="h-9 rounded-full border-foreground/15 px-4 text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {SEARCH_SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex gap-10">
          <aside className="hidden lg:block w-[260px] shrink-0">
            <div
              data-lenis-prevent
              className="sticky top-24 max-h-[calc(100vh-7.5rem)] -mr-2 overflow-y-auto overscroll-contain pr-2"
            >
              <h2 className="text-sm font-medium mb-5">Filters</h2>
              {renderFilters()}
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <ProductGrid
              groups={search.groups}
              total={search.total}
              hasMore={search.hasMore}
              loading={search.loading}
              refreshing={search.refreshing}
              loadingMore={search.loadingMore}
              error={search.error}
              loadMore={search.loadMore}
              retry={search.retry}
              emptyMessage={
                hasQuery
                  ? `No products found for "${displayQuery}". Try a different search or clear some filters.`
                  : undefined
              }
            />
          </div>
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
