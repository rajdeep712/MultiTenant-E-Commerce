"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { categoryIcon } from "./store-banner";
import { trackCategoryClick } from "@/lib/category-track";
import { cn } from "@/lib/utils";
import type { MarketplaceCategoryParent } from "@/lib/marketplace-types";

interface Props {
  parents: MarketplaceCategoryParent[];
  loading?: boolean;
}

export function MarketplaceCategoryExplorer({ parents, loading }: Props) {
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const activeParent =
    parents.find((parent) => parent.slug === activeSlug) ?? parents[0] ?? null;

  return (
    <section
      aria-labelledby="marketplace-category-explorer-title"
      className="rounded-2xl border border-foreground/10 bg-card p-5 transition-colors duration-500 hover:border-foreground/20 lg:p-6"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Browse
          </span>
          <h2
            id="marketplace-category-explorer-title"
            className="mt-1 font-display text-xl tracking-tight lg:text-2xl"
          >
            Shop by Category
          </h2>
        </div>
        <span className="hidden text-xs text-muted-foreground sm:block">
          Hover a category to browse its subcategories
        </span>
      </div>

      {loading && parents.length === 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <span
              key={index}
              className="h-[74px] animate-pulse rounded-xl border border-foreground/10 bg-foreground/[0.03]"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {parents.map((parent) => {
              const Icon = categoryIcon(parent.slug);
              const isActive = activeParent?.slug === parent.slug;
              return (
                <Link
                  key={parent.slug}
                  href={`/search?category=${encodeURIComponent(parent.slug)}`}
                  onMouseEnter={() => setActiveSlug(parent.slug)}
                  onFocus={() => setActiveSlug(parent.slug)}
                  className={cn(
                    "group/card relative flex min-w-0 items-center gap-3 rounded-xl border p-3 transition-all duration-300",
                    isActive
                      ? "border-foreground/25 bg-foreground/[0.045]"
                      : "border-foreground/10 bg-foreground/[0.015] hover:border-foreground/25 hover:bg-foreground/[0.035]",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors duration-300",
                      isActive
                        ? "border-foreground/20 bg-foreground text-background"
                        : "border-foreground/10 bg-background text-foreground/70 group-hover/card:text-foreground",
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {parent.name}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {parent.productCount} products
                    </span>
                  </span>
                  <ChevronRight
                    className={cn(
                      "hidden h-4 w-4 shrink-0 text-muted-foreground transition-all duration-300 sm:block",
                      isActive
                        ? "translate-x-0.5 text-foreground"
                        : "group-hover/card:translate-x-0.5 group-hover/card:text-foreground",
                    )}
                  />
                </Link>
              );
            })}
          </div>

          {activeParent && (
            <div className="mt-4 rounded-xl border border-foreground/10 bg-foreground/[0.02] p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Explore {activeParent.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {activeParent.leafCount} subcategories
                  </p>
                </div>
                <Link
                  href={`/search?category=${encodeURIComponent(activeParent.slug)}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  View all
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {activeParent.leaves.map((leaf) => (
                  <Link
                    key={leaf.slug}
                    href={`/search?category=${encodeURIComponent(leaf.slug)}`}
                    onClick={() => trackCategoryClick(leaf.slug)}
                    className="group/leaf flex min-w-0 items-center justify-between gap-2 rounded-lg border border-foreground/10 bg-background/60 px-3 py-2 text-sm transition-colors duration-200 hover:border-foreground/30 hover:bg-background"
                  >
                    <span className="truncate">{leaf.name}</span>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {leaf.productCount}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
