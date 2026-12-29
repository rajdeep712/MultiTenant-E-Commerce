"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Star, Heart, ShoppingBag, PackageOpen, RefreshCw, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreHoverCard } from "./store-hover-card";
import {
  ProductCardSkeleton,
  ProductGridSkeleton,
} from "./marketplace-skeleton";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { useWishlistToggle } from "@/hooks/use-wishlist-toggle";
import { fetchProductSizeGuide } from "@/hooks/use-marketplace";
import { useCartStore } from "@/stores/cart-store";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { formatINR, truncateVariantLabel } from "@/lib/format";
import type {
  MarketplaceGroup,
  MarketplaceProductsState,
} from "@/lib/marketplace-types";

export function ProductGrid({
  groups,
  loading,
  refreshing,
  loadingMore,
  hasMore,
  error,
  loadMore,
  retry,
  emptyMessage,
  onProductNavigate,
}: MarketplaceProductsState & {
  emptyMessage?: string;
  onProductNavigate?: () => void;
}) {
  const sentinelRef = useInfiniteScroll<HTMLDivElement>(loadMore, {
    enabled: hasMore && !loading && !loadingMore && !refreshing && !error,
  });

  if (loading || (refreshing && groups.length === 0)) {
    return <ProductGridSkeleton count={12} />;
  }

  if (error && groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
        <PackageOpen className="w-8 h-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground max-w-sm">{error}</p>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full border-foreground/15 gap-2"
          onClick={retry}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </Button>
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
        <PackageOpen className="w-8 h-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground max-w-md">
          {emptyMessage ?? "No products are available yet. Check back soon."}
        </p>
      </div>
    );
  }

  return (
    <div aria-busy={refreshing || loadingMore}>
      <div
        className={cn(
          "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 transition-opacity duration-200",
          refreshing && "opacity-60",
        )}
      >
        {groups.map((group, index) => (
          <ProductCard
            key={group.groupId}
            group={group}
            index={index}
            onNavigate={onProductNavigate}
          />
        ))}
        {loadingMore &&
          Array.from({ length: 4 }).map((_, index) => (
            <ProductCardSkeleton key={`skeleton-${index}`} />
          ))}
      </div>

      {error && groups.length > 0 && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full border-foreground/15 gap-2"
            onClick={retry}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </div>
      )}

      {hasMore && !error && (
        <div className="flex justify-center pt-10">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full border-foreground/15 gap-2"
            onClick={loadMore}
            disabled={loadingMore || refreshing}
          >
            {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {loadingMore ? "Loading more..." : "Load more"}
          </Button>
        </div>
      )}

      <div ref={sentinelRef} className="h-px w-full" aria-hidden />

      {!hasMore && !loadingMore && !refreshing && !error && (
        <p className="text-center text-xs text-muted-foreground pt-10">
          You&apos;ve reached the end.
        </p>
      )}
    </div>
  );
}

export function ProductCard({
  group,
  index,
  onNavigate,
}: {
  group: MarketplaceGroup;
  index: number;
  onNavigate?: () => void;
}) {
  const [selected, setSelected] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const { isWishlisted, isBusy, toggleWishlist } = useWishlistToggle(
    group.groupId,
  );
  const variant = group.variants[selected] ?? group.variants[0];
  const hasChoices = group.variants.length > 1;
  const outOfStock =
    variant?.variantStatus === "OUT_OF_STOCK" || (variant?.quantity ?? 0) <= 0;

  const handleQuickAdd = async (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (!variant || outOfStock || adding) return;

    setAdding(true);
    try {
      const guide = await fetchProductSizeGuide(group.slug);
      const nestedVariant =
        guide?.variants.find((entry) => entry.id === variant.variantId) ??
        (guide?.variants.length === 1 ? guide.variants[0] : null);
      if (nestedVariant?.nestedSizeEnabled) {
        toast.info("Select a size to add this item.");
        onNavigate?.();
        router.push(`/products/${group.slug}`);
        return;
      }

      await addItem({
        variantId: variant.variantId,
        quantity: 1,
        maxQuantity: variant.quantity,
        variantStatus: variant.variantStatus,
        returnPeriodDays: variant.returnPeriodDays,
        variant: {
          name: variant.name,
          variantValue: variant.variantValue,
          sellingPrice: variant.sellingPrice,
          actualPrice: variant.actualPrice,
          image: variant.image,
        },
        group: {
          slug: group.slug,
          title: group.title,
          brand: group.brand,
          storeId: group.store.id,
          storeSlug: group.store.slug,
          storeName: group.store.name,
        },
      });
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1600);
    } catch {
      setAdded(false);
      toast.error("Couldn't add this item to your cart.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <Link
      href={`/products/${group.slug}`}
      onClick={() => {
        onNavigate?.();
        trackEvent({
          storeId: group.store.id,
          type: "PRODUCT_CLICK",
          channel: "MARKETPLACE",
          productGroupId: group.groupId,
          path: `/products/${group.slug}`,
        });
      }}
      className="group flex flex-col border border-foreground/10 rounded-2xl overflow-hidden hover:border-foreground/25 hover:-translate-y-1 transition-all duration-500 bg-card"
      style={{ animationDelay: `${(index % 9) * 40}ms` }}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-foreground/[0.03]">
        {variant?.image ? (
          <img
            src={variant.image}
            alt={group.title}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center font-display text-4xl text-foreground/15">
            {group.title.charAt(0)}
          </div>
        )}

        {/* Wishlist */}
        <button
          type="button"
          onClick={(event) => void toggleWishlist(event)}
          disabled={isBusy}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isWishlisted}
          className={cn(
            "absolute top-3 right-3 w-8 h-8 rounded-full bg-card/80 backdrop-blur-sm border border-foreground/10 flex items-center justify-center transition-all duration-300 hover:bg-card disabled:cursor-wait",
            isWishlisted || isBusy
              ? "opacity-100"
              : "opacity-100 md:opacity-0 md:group-hover:opacity-100",
          )}
        >
          <Heart
            className={cn(
              "w-4 h-4",
              isWishlisted
                ? "fill-red-500 text-red-500"
                : "text-muted-foreground",
            )}
          />
        </button>

        {/* Quick Add */}
        <div className="absolute bottom-3 left-3 right-3 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
          <Button
            size="sm"
            onClick={handleQuickAdd}
            disabled={outOfStock || adding}
            className="w-full bg-foreground/90 backdrop-blur-sm hover:bg-foreground text-background rounded-full text-xs"
          >
            {adding ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Adding…
              </>
            ) : added ? (
              <>
                <Check className="w-3.5 h-3.5 mr-1.5" />
                Added
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5 mr-1.5" />
                {outOfStock ? "Out of stock" : "Quick Add"}
              </>
            )}
          </Button>
        </div>

        {/* Discount badge */}
        {variant && variant.discountPercent > 0 && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-foreground text-background text-[10px] font-medium">
            {variant.discountPercent}% OFF
          </span>
        )}

        {/* Stock badge */}
        {outOfStock && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-background/90 text-foreground text-[10px] font-medium">
            Out of stock
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5">
        {/* Store */}
        <div className="flex items-center gap-2 mb-2">
          <StoreHoverCard
            store={{
              name: group.store.name,
              slug: group.store.slug,
              logo: group.store.logo,
              banner: group.store.banner,
              rating: group.store.rating,
              ratingStatus: group.store.ratingStatus,
              reviewCount: group.store.reviewCount,
              category: group.category.name,
              categorySlug: group.category.slug,
            }}
          >
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
              }}
              className="flex items-center gap-2 group/store"
            >
              <div className="w-5 h-5 rounded-md bg-foreground/10 flex items-center justify-center overflow-hidden">
                {group.store.logo ? (
                  <img
                    src={group.store.logo}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[9px] font-bold text-foreground/70">
                    {group.store.name.charAt(0)}
                  </span>
                )}
              </div>
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-wide group-hover/store:text-foreground transition-colors">
                {group.store.name}
              </span>
            </button>
          </StoreHoverCard>
        </div>

        {/* Title */}
        <h3 className="text-sm font-medium text-pretty leading-snug line-clamp-2">
          {group.title}
        </h3>

        {/* Variant selector */}
        {hasChoices ? (
          <div className="mt-3">
            <div className="mb-1.5 flex items-start justify-between gap-2">
              <span
                className="min-w-0 truncate text-left text-[10px] font-mono uppercase leading-snug tracking-wide text-muted-foreground"
                title={variant?.variantValue ?? "Options"}
              >
                {truncateVariantLabel(variant?.variantValue ?? "Options")}
              </span>
              <span className="shrink-0 text-[10px] text-muted-foreground">
                {group.variants.length} options
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {group.variants.map((option, i) => {
                const label = option.variantValue ?? `Option ${i + 1}`;
                return (
                  <button
                    type="button"
                    key={option.variantId}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setSelected(i);
                    }}
                    aria-pressed={i === selected}
                    title={label}
                    className={cn(
                      "max-w-full rounded-full border px-2.5 py-1 text-left text-[11px] transition-colors",
                      i === selected
                        ? "border-foreground bg-foreground text-background"
                        : "border-foreground/15 text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                    )}
                  >
                    <span className="block truncate leading-snug">
                      {truncateVariantLabel(label)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          variant?.variantValue && (
            <span className="mt-2 inline-flex max-w-full items-center rounded-full border border-foreground/10 bg-foreground/[0.03] px-2.5 py-0.5 text-[11px] text-muted-foreground">
              <span
                className="truncate text-left leading-snug"
                title={variant.variantValue}
              >
                {truncateVariantLabel(variant.variantValue)}
              </span>
            </span>
          )
        )}

        {/* Bottom */}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-display">
              {formatINR(variant?.sellingPrice ?? 0)}
            </span>
            {variant && variant.actualPrice > variant.sellingPrice && (
              <span className="text-xs text-muted-foreground line-through">
                {formatINR(variant.actualPrice)}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="w-3.5 h-3.5 fill-foreground/70 text-foreground/70" />
            {group.totalReviews > 0 ? group.rating.toFixed(1) : "New"}
          </span>
        </div>
      </div>
    </Link>
  );
}
