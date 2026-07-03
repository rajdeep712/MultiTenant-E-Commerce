"use client";

import { useState, useRef } from "react";
import { Star, Users, Package, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const storeData: Record<
  string,
  { rating: number; followers: number; products: number; category: string }
> = {
  "Aurora Goods": {
    rating: 4.9,
    followers: 12400,
    products: 156,
    category: "Home & Lifestyle",
  },
  "Webb & Co.": {
    rating: 4.8,
    followers: 8900,
    products: 89,
    category: "Fashion",
  },
  "Nova Threads": {
    rating: 4.7,
    followers: 21000,
    products: 210,
    category: "Streetwear",
  },
  "Atlas Supply": {
    rating: 4.9,
    followers: 34000,
    products: 324,
    category: "Electronics",
  },
  "Beacon Ceramics": {
    rating: 5.0,
    followers: 5600,
    products: 42,
    category: "Handmade",
  },
  "Vertex Vintage": {
    rating: 4.6,
    followers: 7200,
    products: 67,
    category: "Vintage",
  },
};

interface Props {
  storeName: string;
  children: React.ReactNode;
}

export function StoreHoverCard({ storeName, children }: Props) {
  const [show, setShow] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const store = storeData[storeName];

  const handleEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setShow(true), 300);
  };

  const handleLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setShow(false), 200);
  };

  if (!store) return <>{children}</>;

  return (
    <div
      className="relative"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {children}

      {/* Floating Card */}
      <div
        className={`absolute left-0 top-full mt-2 z-50 w-64 transition-all duration-300 ${
          show
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-95 -translate-y-1 pointer-events-none"
        }`}
      >
        <div className="bg-card border border-foreground/10 rounded-xl shadow-lg overflow-hidden">
          {/* Banner */}
          <div className="h-16 bg-foreground/[0.04] relative">
            <div className="absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent" />
          </div>

          <div className="p-4 -mt-5 relative">
            {/* Logo */}
            <div className="w-10 h-10 rounded-lg bg-foreground text-background flex items-center justify-center font-display text-sm border-2 border-card mb-2">
              {storeName.charAt(0)}
            </div>

            <h4 className="text-sm font-medium">{storeName}</h4>
            <p className="text-[11px] font-mono text-muted-foreground">
              {store.category}
            </p>

            <div className="flex items-center gap-4 mt-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Star className="w-3 h-3 fill-foreground/70 text-foreground/70" />
                {store.rating}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3" />
                {(store.followers / 1000).toFixed(1)}K
              </span>
              <span className="inline-flex items-center gap-1">
                <Package className="w-3 h-3" />
                {store.products}
              </span>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-full rounded-full text-xs border-foreground/15 h-8"
            >
              Visit Store
              <ArrowRight className="w-3 h-3 ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
