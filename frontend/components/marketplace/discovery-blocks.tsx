"use client";

import { Star, ArrowRight, Heart, Users, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  trendingProducts,
  topRatedStores,
  newStores,
  gridProducts,
} from "./marketplace-data";

export function DiscoveryBlocks() {
  return (
    <div className="space-y-14 mt-16">
      {/* ─── Trending Now ─── */}
      <DiscoverySection
        emoji="🔥"
        title="Trending Now"
        action="View all trending"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {trendingProducts.map((product, i) => (
            <div
              key={product.name}
              className="group flex flex-col border border-foreground/10 rounded-2xl overflow-hidden hover:border-foreground/25 hover:-translate-y-1 transition-all duration-500 bg-card"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-foreground/[0.03]">
                <img
                  src={product.image}
                  alt={product.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {/* Rank badge */}
                <span className="absolute top-3 left-3 inline-flex items-center justify-center w-7 h-7 rounded-full bg-foreground text-background text-xs font-display">
                  {i + 1}
                </span>
                <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-full bg-background/85 backdrop-blur-sm text-[10px] font-medium text-foreground">
                  {product.sold}
                </span>
              </div>
              <div className="flex flex-col flex-1 p-4">
                <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wide">
                  {product.store}
                </p>
                <p className="text-sm font-medium mt-0.5 truncate">
                  {product.name}
                </p>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <span className="text-base font-display">
                    ${product.price}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
                    <Star className="w-3 h-3 fill-foreground/70 text-foreground/70" />
                    {product.rating}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </DiscoverySection>

      {/* ─── Top Rated Stores ─── */}
      <DiscoverySection
        emoji="🏆"
        title="Top Rated Stores"
        action="Browse all stores"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {topRatedStores.map((store) => (
            <StoreCard key={store.name} store={store} />
          ))}
        </div>
      </DiscoverySection>

      {/* ─── New Stores This Week ─── */}
      <DiscoverySection
        emoji="✨"
        title="New Stores This Week"
        action="See all new"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {newStores.map((store) => (
            <StoreCard key={store.name} store={store} isNew />
          ))}
        </div>
      </DiscoverySection>

      {/* ─── Continue Shopping ─── */}
      <DiscoverySection
        emoji="👀"
        title="Continue Shopping"
        action="View history"
      >
        <div className="flex gap-4 overflow-x-auto scrollbar-none pb-2 -mx-2 px-2">
          {gridProducts.slice(0, 6).map((product) => (
            <div
              key={product.name}
              className="group w-[180px] shrink-0 border border-foreground/10 rounded-2xl overflow-hidden hover:border-foreground/25 hover:-translate-y-1 transition-all duration-500 bg-card cursor-pointer"
            >
              <div className="relative aspect-square overflow-hidden bg-foreground/[0.03]">
                <img
                  src={product.image}
                  alt={product.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-3">
                <p className="text-[10px] font-mono text-muted-foreground uppercase">
                  {product.store}
                </p>
                <p className="text-xs font-medium mt-0.5 truncate">
                  {product.name}
                </p>
                <p className="text-sm font-display mt-1">${product.price}</p>
              </div>
            </div>
          ))}
        </div>
      </DiscoverySection>
    </div>
  );
}

function StoreCard({
  store,
  isNew,
}: {
  store: {
    name: string;
    category: string;
    products: number;
    logo: string;
    banner: string;
    rating?: number;
  };
  isNew?: boolean;
}) {
  return (
    <div className="group border border-foreground/10 rounded-2xl overflow-hidden hover:border-foreground/25 hover:-translate-y-1 transition-all duration-500 bg-card">
      {/* Banner */}
      <div className="relative h-24 overflow-hidden">
        <img
          src={store.banner}
          alt=""
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
        {isNew ? (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-foreground text-background text-[10px] font-medium">
            NEW
          </span>
        ) : store.rating ? (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-background/85 backdrop-blur-sm text-[10px] font-medium text-foreground">
            <Star className="w-2.5 h-2.5 fill-foreground/70 text-foreground/70" />
            {store.rating}
          </span>
        ) : null}
      </div>

      {/* Content */}
      <div className="px-4 pb-4 -mt-6 relative">
        <div className="w-12 h-12 rounded-xl bg-foreground text-background flex items-center justify-center font-display text-base border-2 border-card">
          {store.logo}
        </div>
        <p className="text-sm font-medium mt-2">{store.name}</p>
        <p className="text-[11px] font-mono text-muted-foreground">
          {store.category}
        </p>

        <div className="flex items-center gap-3 mt-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Package className="w-3 h-3" />
            {store.products} products
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="mt-3 w-full rounded-full border-foreground/15 text-xs h-8 group/btn hover:bg-foreground hover:text-background transition-all"
        >
          Visit Store
          <ArrowRight className="w-3 h-3 ml-1 transition-transform group-hover/btn:translate-x-0.5" />
        </Button>
      </div>
    </div>
  );
}

function DiscoverySection({
  emoji,
  title,
  action,
  children,
}: {
  emoji: string;
  title: string;
  action: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-foreground/10 pt-10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg lg:text-xl font-display flex items-center gap-2">
          <span>{emoji}</span> {title}
        </h3>
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-muted-foreground hover:text-foreground gap-1 group"
        >
          {action}
          <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </div>
      {children}
    </div>
  );
}
