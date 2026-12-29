"use client";

import { useRef } from "react";
import Link from "next/link";
import { Star, ArrowRight, ChevronLeft, ChevronRight, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreCardSkeleton } from "./marketplace-skeleton";
import { StoreBanner } from "./store-banner";
import { prettifySlug } from "@/lib/format";
import type { MarketplaceHome, MarketplaceStore } from "@/lib/marketplace-types";

export function FeaturedStores({
  data,
  loading,
}: {
  data: MarketplaceHome | null;
  loading: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stores = data?.stores ?? [];

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const amount = direction === "left" ? -340 : 340;
      scrollRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

  return (
    <section className="py-12 lg:py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-3">
            <span className="w-8 h-px bg-foreground/30" />
            Featured stores
          </span>
          <h2 className="text-2xl lg:text-3xl font-display tracking-tight">
            Top Sellers
          </h2>
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <button
            onClick={() => scroll("left")}
            className="w-9 h-9 rounded-full border border-foreground/15 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="w-9 h-9 rounded-full border border-foreground/15 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-5 overflow-x-auto scrollbar-none pb-4 -mx-2 px-2"
        style={{ scrollBehavior: "smooth" }}
      >
        {loading && stores.length === 0
          ? Array.from({ length: 4 }).map((_, index) => (
              <StoreCardSkeleton key={index} />
            ))
          : stores.map((store) => <StoreCard key={store.storeId} store={store} />)}
      </div>
    </section>
  );
}

function StoreCard({ store }: { store: MarketplaceStore }) {
  const category = store.categories[0]
    ? prettifySlug(store.categories[0])
    : "Store";

  return (
    <div className="group w-[300px] shrink-0 border border-foreground/10 rounded-2xl overflow-hidden hover:border-foreground/25 hover:-translate-y-1 transition-all duration-500 bg-card">
      {/* Banner */}
      <div className="h-28 relative overflow-hidden">
        <StoreBanner
          banner={store.banner}
          category={store.categories[0]}
          className="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
      </div>

      {/* Content */}
      <div className="p-5 -mt-8 relative">
        {/* Logo */}
        <div className="w-14 h-14 rounded-xl bg-foreground text-background flex items-center justify-center font-display text-lg border-4 border-card mb-3 overflow-hidden">
          {store.logo ? (
            <img
              src={store.logo}
              alt={store.name}
              className="w-full h-full object-cover"
            />
          ) : (
            store.name.charAt(0)
          )}
        </div>

        <h3 className="text-base font-medium truncate">{store.name}</h3>
        <p className="text-xs font-mono text-muted-foreground mt-0.5">
          {category}
        </p>

        <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-foreground/70 text-foreground/70" />
            {store.rating !== null ? store.rating.toFixed(1) : "New"}
          </span>
          <span className="inline-flex items-center gap-1">
            <Package className="w-3.5 h-3.5" />
            {store.productCount} products
          </span>
        </div>

        <Button
          asChild
          variant="outline"
          size="sm"
          className="mt-4 w-full rounded-full border-foreground/15 hover:bg-foreground hover:text-background transition-all duration-300 group/btn"
        >
          <Link href={`/store/${store.slug}?ref=marketly`}>
            Visit Store
            <ArrowRight className="w-3.5 h-3.5 ml-1 transition-transform group-hover/btn:translate-x-0.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
