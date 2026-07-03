"use client";

import { useState } from "react";
import { MarketplaceNavigation } from "./marketplace-navigation";
import { BentoGrid } from "./bento-grid";
import { MarketplaceCategories } from "./marketplace-categories";
import { FeaturedStores } from "./featured-stores";
import { MarketplaceFilters } from "./marketplace-filters";
import { ProductGrid } from "./product-grid";
import { DiscoveryBlocks } from "./discovery-blocks";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal } from "lucide-react";

export function MarketplaceContent() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [filters, setFilters] = useState({
    priceRange: [0, 500] as [number, number],
    rating: 0,
    discount: false,
    verified: false,
    brands: [] as string[],
  });

  return (
    <main className="relative min-h-screen noise-overlay">
      <MarketplaceNavigation />

      {/* Spacer for fixed nav */}
      <div className="h-24" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Bento Grid Hero */}
        <BentoGrid />

        {/* Categories */}
        <MarketplaceCategories
          active={activeCategory}
          onChange={setActiveCategory}
        />

        {/* Featured Stores */}
        <FeaturedStores />

        {/* Main Layout: Sidebar + Products */}
        <div className="py-12 lg:py-16">
          {/* Mobile filter trigger */}
          <div className="flex items-center justify-between mb-8 lg:hidden">
            <div>
              <h2 className="text-xl font-display">All Products</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                248 results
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
                  <MarketplaceFilters filters={filters} onChange={setFilters} />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          <div className="flex gap-10">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block w-[260px] shrink-0">
              <div className="sticky top-24">
                <h3 className="text-sm font-medium mb-5">Filters</h3>
                <MarketplaceFilters filters={filters} onChange={setFilters} />
              </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              <div className="hidden lg:flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-display">All Products</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    248 results
                  </p>
                </div>
                <select className="text-sm border border-foreground/15 rounded-full px-4 py-2 bg-transparent text-muted-foreground focus:outline-none focus:border-foreground/40">
                  <option>Most Relevant</option>
                  <option>Price: Low to High</option>
                  <option>Price: High to Low</option>
                  <option>Newest First</option>
                  <option>Best Rated</option>
                </select>
              </div>

              <ProductGrid />
              <DiscoveryBlocks />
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
