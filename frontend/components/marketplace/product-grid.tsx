"use client";

import { Star, Heart, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreHoverCard } from "./store-hover-card";
import { gridProducts as products } from "./marketplace-data";

export function ProductGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
      {products.map((product, index) => (
        <ProductCard
          key={`${product.name}-${index}`}
          product={product}
          index={index}
        />
      ))}
    </div>
  );
}

function ProductCard({
  product,
  index,
}: {
  product: (typeof products)[number];
  index: number;
}) {
  return (
    <div
      className="group flex flex-col border border-foreground/10 rounded-2xl overflow-hidden hover:border-foreground/25 hover:-translate-y-1 transition-all duration-500 bg-card"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-foreground/[0.03]">
        <img
          src={product.image}
          alt={product.name}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Wishlist */}
        <button className="absolute top-3 right-3 w-8 h-8 rounded-full bg-card/80 backdrop-blur-sm border border-foreground/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-card">
          <Heart className="w-4 h-4 text-muted-foreground" />
        </button>

        {/* Quick Add */}
        <div className="absolute bottom-3 left-3 right-3 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
          <Button
            size="sm"
            className="w-full bg-foreground/90 backdrop-blur-sm hover:bg-foreground text-background rounded-full text-xs"
          >
            <ShoppingBag className="w-3.5 h-3.5 mr-1.5" />
            Quick Add
          </Button>
        </div>

        {/* Discount badge */}
        {product.originalPrice && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-foreground text-background text-[10px] font-medium">
            {Math.round(
              ((product.originalPrice - product.price) /
                product.originalPrice) *
                100,
            )}
            % OFF
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5">
        {/* Store */}
        <div className="flex items-center gap-2 mb-2">
          <StoreHoverCard storeName={product.store}>
            <button className="flex items-center gap-2 group/store">
              <div className="w-5 h-5 rounded-md bg-foreground/10 flex items-center justify-center">
                <span className="text-[9px] font-bold text-foreground/70">
                  {product.store.charAt(0)}
                </span>
              </div>
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-wide group-hover/store:text-foreground transition-colors">
                {product.store}
              </span>
            </button>
          </StoreHoverCard>
        </div>

        {/* Title */}
        <h3 className="text-sm font-medium mb-3 text-pretty leading-snug">
          {product.name}
        </h3>

        {/* Bottom */}
        <div className="mt-auto flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-display">${product.price}</span>
            {product.originalPrice && (
              <span className="text-xs text-muted-foreground line-through">
                ${product.originalPrice}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="w-3.5 h-3.5 fill-foreground/70 text-foreground/70" />
            {product.rating.toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
}
