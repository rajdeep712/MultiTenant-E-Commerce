"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Star, Package, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreBanner } from "./store-banner";
import { toHttps } from "@/lib/format";

export interface StoreHoverInfo {
  name: string;
  slug?: string;
  logo?: string | null;
  banner?: string | null;
  rating?: number | null;
  ratingStatus?: "NEW" | "RATED";
  reviewCount?: number;
  category?: string;
  categorySlug?: string;
  productCount?: number;
}

interface Props {
  store: StoreHoverInfo;
  children: React.ReactNode;
}

export function StoreHoverCard({ store, children }: Props) {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setShow(true), 300);
  };

  const handleLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setShow(false), 200);
  };

  if (!store?.name) return <>{children}</>;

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
          <div className="h-16 relative overflow-hidden">
            <StoreBanner
              banner={store.banner}
              category={store.categorySlug ?? store.category}
            />
            <div className="absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent" />
          </div>

          <div className="p-4 -mt-5 relative">
            {/* Logo */}
            {store.logo ? (
              <img
                src={toHttps(store.logo)}
                alt={store.name}
                className="w-10 h-10 rounded-lg object-cover border-2 border-card mb-2"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-foreground text-background flex items-center justify-center font-display text-sm border-2 border-card mb-2">
                {store.name.charAt(0)}
              </div>
            )}

            <h4 className="text-sm font-medium">{store.name}</h4>
            {store.category && (
              <p className="text-[11px] font-mono text-muted-foreground">
                {store.category}
              </p>
            )}

            <div className="flex items-center gap-4 mt-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Star className="w-3 h-3 fill-foreground/70 text-foreground/70" />
                {typeof store.rating === "number"
                  ? store.rating.toFixed(1)
                  : "New"}
              </span>
              {typeof store.productCount === "number" && (
                <span className="inline-flex items-center gap-1">
                  <Package className="w-3 h-3" />
                  {store.productCount}
                </span>
              )}
            </div>

            {store.slug ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 w-full rounded-full text-xs border-foreground/15 h-8"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  router.push(`/store/${store.slug}?ref=marketly`);
                }}
              >
                Visit Store
                <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-full rounded-full text-xs border-foreground/15 h-8"
              >
                Visit Store
                <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
