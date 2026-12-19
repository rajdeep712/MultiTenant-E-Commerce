"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Heart, Loader2, RefreshCw } from "lucide-react";

import { api } from "@/lib/api";
import type { WishlistResponse } from "@/lib/wishlist-types";
import { useAuthStore } from "@/stores/auth-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import { ProductCard } from "@/components/marketplace/product-grid";
import { ProductGridSkeleton } from "@/components/marketplace/marketplace-skeleton";
import { Button } from "@/components/ui/button";

const loginHref = `/login?redirect_url=${encodeURIComponent("/account/wishlist")}`;

export function AccountWishlistPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const authLoading = useAuthStore((state) => state.isLoading);
  const wishlistIds = useWishlistStore((state) => state.ids);
  const wishlistStatus = useWishlistStore((state) => state.status);

  const [data, setData] = useState<WishlistResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;

    setLoading(true);
    setError(null);

    try {
      const res = await api.get<{ success: boolean; data: WishlistResponse }>(
        "/wishlist",
      );
      setData(res.data.data);
    } catch {
      setError("Couldn't load your wishlist. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (authLoading) return;

    if (isAuthenticated) {
      void load();
    } else {
      setData(null);
      setLoading(false);
      setError(null);
    }
  }, [authLoading, isAuthenticated, load]);

  const visibleItems = useMemo(() => {
    const items = data?.items ?? [];
    if (wishlistStatus !== "ready") return items;

    const savedIds = new Set(wishlistIds);
    return items.filter((item) => savedIds.has(item.productGroupId));
  }, [data, wishlistIds, wishlistStatus]);

  return (
    <div className="min-h-screen bg-background">
      <MarketplaceNavigation />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
              My wishlist
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Everything you saved across Marketly stores, in one place.
            </p>
          </div>
          {isAuthenticated && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void load()}
              disabled={loading}
              className="cursor-pointer rounded-full"
            >
              {loading ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              )}
              Refresh
            </Button>
          )}
        </div>

        {authLoading ? (
          <div className="mt-10 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : !isAuthenticated ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-10 text-center">
            <Heart className="mx-auto h-7 w-7 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-medium">
              Sign in to see your wishlist
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
              Save products from any store and pick up where you left off.
            </p>
            <Button asChild className="mt-5 cursor-pointer rounded-full">
              <Link href={loginHref}>Sign in</Link>
            </Button>
          </div>
        ) : loading && !data ? (
          <div className="mt-8">
            <ProductGridSkeleton count={8} />
          </div>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void load()}
              className="mt-4 cursor-pointer rounded-full"
            >
              Try again
            </Button>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-10 text-center">
            <Heart className="mx-auto h-7 w-7 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-medium">Your wishlist is empty</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
              Tap the heart on any product to save it here for later.
            </p>
            <Button asChild className="mt-5 cursor-pointer rounded-full">
              <Link href="/marketplace">Explore products</Link>
            </Button>
          </div>
        ) : (
          <>
            {data && data.total > data.items.length && (
              <p className="mt-5 text-xs text-muted-foreground">
                Showing your {data.items.length} most recent saved items out of{" "}
                {data.total}.
              </p>
            )}
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleItems.map((item, index) => (
                <ProductCard
                  key={item.productGroupId}
                  group={item.group}
                  index={index}
                />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
