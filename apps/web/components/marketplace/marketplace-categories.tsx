"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { trackCategoryClick } from "@/lib/category-track";
import { cn } from "@/lib/utils";
import type { MarketplaceCategoryNavigation } from "@/lib/marketplace-types";

const PAGE_SIZE = 10;

interface Props {
  navigation: MarketplaceCategoryNavigation | null;
  loading?: boolean;
  selectedCategory: string | null;
  onSelectCategory: (slug: string | null) => void;
}

export function MarketplaceCategories({
  navigation,
  loading,
  selectedCategory,
  onSelectCategory,
}: Props) {
  const [page, setPage] = useState(0);
  const leaves = navigation?.leaves ?? [];
  const isAuthenticated = navigation?.audience === "authenticated";
  const totalPages = Math.max(1, Math.ceil(leaves.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleLeaves = leaves.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE,
  );

  useEffect(() => {
    setPage(0);
  }, [navigation?.audience, leaves.length]);

  useEffect(() => {
    if (!selectedCategory) return;
    const index = leaves.findIndex((leaf) => leaf.slug === selectedCategory);
    if (index >= 0) setPage(Math.floor(index / PAGE_SIZE));
  }, [selectedCategory, leaves]);

  const isAllSelected = selectedCategory === null;

  return (
    <section
      aria-label="Filter products by category"
      className="mb-6 border-b border-foreground/10 pb-5"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          aria-pressed={isAllSelected}
          className={cn(
            "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-medium transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            isAllSelected
              ? "border-foreground bg-foreground text-background"
              : "border-foreground/10 text-muted-foreground hover:border-foreground/30 hover:text-foreground",
          )}
        >
          <Sparkles className="h-4 w-4" />
          {isAuthenticated ? "For you" : "All"}
        </button>

        <div className="group relative min-w-0 flex-1">
          <div className="flex scrollbar-none items-center gap-2 overflow-x-auto">
            {loading && leaves.length === 0
              ? Array.from({ length: 8 }).map((_, index) => (
                  <span
                    key={index}
                    className="h-10 w-28 shrink-0 animate-pulse rounded-full border border-foreground/10 bg-foreground/[0.03]"
                  />
                ))
              : visibleLeaves.map((leaf) => {
                  const isSelected = selectedCategory === leaf.slug;
                  return (
                    <button
                      key={leaf.slug}
                      type="button"
                      onClick={() => {
                        trackCategoryClick(leaf.slug);
                        onSelectCategory(isSelected ? null : leaf.slug);
                      }}
                      aria-pressed={isSelected}
                      title={`${leaf.name} (${leaf.productCount} products)`}
                      className={cn(
                        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-medium transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                        isSelected
                          ? "border-foreground bg-foreground text-background"
                          : "border-foreground/10 text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                      )}
                    >
                      {leaf.name}
                    </button>
                  );
                })}
          </div>

          {safePage > 0 && (
            <button
              type="button"
              onClick={() => setPage(Math.max(0, safePage - 1))}
              aria-label="Previous categories"
              className="absolute left-0 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-foreground/10 bg-background/95 text-foreground shadow-md backdrop-blur-sm transition-opacity duration-200 hover:bg-background sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          {safePage < totalPages - 1 && (
            <button
              type="button"
              onClick={() => setPage(Math.min(totalPages - 1, safePage + 1))}
              aria-label="Next categories"
              className="absolute right-0 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-foreground/10 bg-background/95 text-foreground shadow-md backdrop-blur-sm transition-opacity duration-200 hover:bg-background sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
