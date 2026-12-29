"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Heart,
  Loader2,
  Minus,
  PackageOpen,
  Plus,
  RefreshCw,
  RotateCcw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import { MarketplaceNavigation } from "./marketplace-navigation";
import { ProductDetailSkeleton } from "./marketplace-skeleton";
import { StoreBanner } from "./store-banner";
import { Button } from "@/components/ui/button";
import {
  useMarketplaceProduct,
  useProductSizeGuide,
} from "@/hooks/use-marketplace";
import { useProductReviews } from "@/hooks/use-product-reviews";
import { useWishlistToggle } from "@/hooks/use-wishlist-toggle";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import { trackEvent } from "@/lib/analytics";
import { trackCategoryClick } from "@/lib/category-track";
import { ReviewDialog } from "./review-dialog";
import { ReviewsSection } from "./reviews-section";
import {
  SizeGuideDialog,
  useSizeGuideSelection,
} from "./size-guide-dialog";
import { cn } from "@/lib/utils";
import { formatINR, toHttps } from "@/lib/format";
import { effectiveSizePrices } from "@/lib/size-price";
import type { ProductReviewsPage } from "@/lib/review-types";
import type {
  MarketplaceProductDetail,
  MarketplaceProductVariant,
} from "@/lib/marketplace-types";

const renderValue = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(renderValue).join(", ");
  return JSON.stringify(value);
};

const groupVariantsByType = (variants: MarketplaceProductVariant[]) => {
  const groups: Array<{
    type: string;
    options: Array<{ option: MarketplaceProductVariant; index: number }>;
  }> = [];
  const groupIndexByType = new Map<string, number>();

  variants.forEach((option, index) => {
    const type = option.variantType?.trim() || "Option";
    const groupIndex = groupIndexByType.get(type);
    if (groupIndex === undefined) {
      groupIndexByType.set(type, groups.length);
      groups.push({ type, options: [{ option, index }] });
      return;
    }
    groups[groupIndex].options.push({ option, index });
  });

  return groups;
};

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          style={{ width: size, height: size }}
          className={cn(
            i <= Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "text-foreground/20",
          )}
        />
      ))}
    </span>
  );
}

export function ProductDetailPage({
  slug,
  initialProduct = null,
  initialReviews = null,
}: {
  slug: string;
  initialProduct?: MarketplaceProductDetail | null;
  initialReviews?: ProductReviewsPage | null;
}) {
  const { data, loading, notFound, error, reload } = useMarketplaceProduct(
    slug,
    initialProduct,
  );

  return (
    <main className="relative min-h-screen noise-overlay">
      <MarketplaceNavigation />
      <div className="h-24" />

      {loading && <ProductDetailSkeleton />}

      {!loading && notFound && (
        <StateMessage
          title="Product not found"
          message="This product may have been removed or is no longer available."
        />
      )}

      {!loading && !notFound && error && (
        <StateMessage title="Something went wrong" message={error} onRetry={reload} />
      )}

      {!loading && !notFound && !error && data && (
        <ProductView detail={data} initialReviews={initialReviews} />
      )}

      <Footer />
    </main>
  );
}

function StateMessage({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
      <div className="flex flex-col items-center justify-center gap-4 py-32 text-center">
        <PackageOpen className="w-9 h-9 text-muted-foreground" />
        <h1 className="text-2xl font-display">{title}</h1>
        <p className="text-sm text-muted-foreground max-w-md">{message}</p>
        <div className="flex items-center gap-3 mt-2">
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full border-foreground/15 gap-2"
              onClick={onRetry}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </Button>
          )}
          <Button asChild size="sm" className="rounded-full">
            <Link href="/marketplace">Back to marketplace</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function ProductView({
  detail,
  initialReviews,
}: {
  detail: MarketplaceProductDetail;
  initialReviews: ProductReviewsPage | null;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [reviewOpen, setReviewOpen] = useState(false);
  const variant = detail.variants[selectedIndex] ?? detail.variants[0];
  const hasChoices = detail.variants.length > 1;
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const reviews = useProductReviews(
    detail.slug,
    {
      rating: detail.rating,
      totalReviews: detail.totalReviews,
      breakdown: detail.ratingBreakdown,
    },
    initialReviews,
  );

  useEffect(() => {
    trackEvent({
      storeId: detail.store.id,
      type: "PRODUCT_VIEW",
      channel: "MARKETPLACE",
      productGroupId: detail.groupId,
      path: window.location.pathname,
    });
  }, [detail.groupId, detail.store.id]);

  // The "Rate this" buttons on an order open this page with ?review=1.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("review") !== "1") return;

    setReviewOpen(true);
    params.delete("review");
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}`,
    );
  }, []);

  return (
    <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
      <Breadcrumb detail={detail} />

      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 pb-6">
        <Gallery variant={variant} />
        <PurchasePanel
          detail={detail}
          variant={variant}
          hasChoices={hasChoices}
          selectedIndex={selectedIndex}
          onSelect={setSelectedIndex}
          rating={reviews.summary.rating}
          totalReviews={reviews.summary.totalReviews}
        />
      </div>

      <DetailsTabs detail={detail} variant={variant} />
      <ReviewsSection
        reviews={reviews.reviews}
        summary={reviews.summary}
        loading={reviews.loading}
        error={reviews.error}
        hasMore={reviews.hasMore}
        loadingMore={reviews.loadingMore}
        onLoadMore={() => void reviews.loadMore()}
        onReload={() => void reviews.reload()}
        onOpenReview={() => setReviewOpen(true)}
        onHelpful={reviews.markHelpful}
        isLoggedIn={isAuthenticated}
      />

      {detail.related.length > 0 && (
        <RelatedSection detail={detail} />
      )}

      <ReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        slug={detail.slug}
        productTitle={detail.title}
        onSaved={reviews.addReview}
      />
    </div>
  );
}

function Breadcrumb({ detail }: { detail: MarketplaceProductDetail }) {
  return (
    <nav className="flex items-center flex-wrap gap-1.5 text-xs text-muted-foreground py-8">
      <Link
        href="/marketplace"
        className="hover:text-foreground transition-colors"
      >
        Marketplace
      </Link>
      <ChevronRight className="w-3.5 h-3.5" />
      <Link
        href={`/search?category=${encodeURIComponent(detail.category.slug)}`}
        onClick={() => trackCategoryClick(detail.category.slug)}
        className="font-mono uppercase tracking-wide transition-colors hover:text-foreground"
      >
        {detail.category.name}
      </Link>
      <ChevronRight className="w-3.5 h-3.5" />
      <span className="text-foreground/80 line-clamp-1">{detail.title}</span>
    </nav>
  );
}

function Gallery({ variant }: { variant?: MarketplaceProductVariant }) {
  const images = variant?.images ?? [];
  const [active, setActive] = useState(0);

  useEffect(() => {
    setActive(0);
  }, [variant?.variantId]);

  const current = images[active] ?? images[0];

  if (!current) {
    return (
      <div className="flex flex-col gap-4">
        <div className="aspect-square rounded-2xl border border-foreground/10 bg-foreground/[0.03] flex items-center justify-center font-display text-6xl text-foreground/15">
          ?
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/[0.03]">
        {variant && variant.discountPercent > 0 && (
          <span className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-foreground text-background text-[11px] font-medium">
            {variant.discountPercent}% OFF
          </span>
        )}
        <img
          src={toHttps(current.url) ?? current.url}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-3">
          {images.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`View image ${index + 1}`}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl border bg-foreground/[0.03] transition-colors",
                index === active
                  ? "border-foreground"
                  : "border-foreground/10 hover:border-foreground/40",
              )}
            >
              <img
                src={toHttps(image.url) ?? image.url}
                alt=""
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PurchasePanel({
  detail,
  variant,
  hasChoices,
  selectedIndex,
  onSelect,
  rating,
  totalReviews,
}: {
  detail: MarketplaceProductDetail;
  variant?: MarketplaceProductVariant;
  hasChoices: boolean;
  selectedIndex: number;
  onSelect: (index: number) => void;
  rating: number;
  totalReviews: number;
}) {
  const [quantity, setQuantity] = useState(1);
  const { isWishlisted, isBusy, toggleWishlist } = useWishlistToggle(
    detail.groupId,
  );
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [titleExpanded, setTitleExpanded] = useState(false);
  const [titleOverflowing, setTitleOverflowing] = useState(false);
  const [titleEl, setTitleEl] = useState<HTMLElement | null>(null);
  const addItem = useCartStore((s) => s.addItem);
  const sizeGuide = useProductSizeGuide(detail.slug);
  const guideSelection = useSizeGuideSelection(
    sizeGuide.data,
    variant?.variantId,
  );
  const selectedSize = guideSelection.nestedEnabled
    ? guideSelection.selectedSize
    : null;
  const activeSku = guideSelection.nestedEnabled
    ? guideSelection.selectedStock?.sku ?? variant?.sku
    : variant?.sku;
  const activePrices = effectiveSizePrices(variant, selectedSize);

  const parentInStock =
    variant != null &&
    variant.variantStatus !== "OUT_OF_STOCK" &&
    variant.quantity > 0;
  const nestedStockMissing =
    guideSelection.nestedEnabled && !guideSelection.selectedStock?.available;
  const inStock = parentInStock && !nestedStockMissing;
  const maxQuantity = guideSelection.nestedEnabled
    ? Math.min(
        guideSelection.selectedStock?.quantity ?? 0,
        variant?.quantity ?? 0,
      )
    : (variant?.quantity ?? 0);
  const showSizeGuideTrigger =
    Boolean(sizeGuide.data) ||
    sizeGuide.loading ||
    Boolean(sizeGuide.error);
  const guidePending =
    !sizeGuide.data && !sizeGuide.notFound && !sizeGuide.error;
  const variantGroups = hasChoices ? groupVariantsByType(detail.variants) : [];

  useEffect(() => {
    setQuantity(1);
    setAdding(false);
    setAdded(false);
  }, [variant?.variantId]);

  useEffect(() => {
    setQuantity((current) =>
      Math.min(current, Math.max(1, maxQuantity)),
    );
  }, [maxQuantity]);

  useEffect(() => {
    if (!titleEl || titleExpanded) return;
    const measure = () => {
      setTitleOverflowing(titleEl.scrollHeight > titleEl.clientHeight + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(titleEl);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [titleEl, titleExpanded, detail.title]);

  const handleAdd = async () => {
    if (!variant || !inStock || adding || guidePending) return;

    setAdding(true);

    try {
      await addItem({
        variantId: variant.variantId,
        sizeLabel: selectedSize,
        quantity,
        maxQuantity: guideSelection.nestedEnabled
          ? maxQuantity
          : variant.quantity,
        variantStatus: variant.variantStatus,
        returnPeriodDays: variant.returnPeriodDays,
        variant: {
          name: variant.name,
          variantValue: variant.variantValue,
          sellingPrice: activePrices.sellingPrice,
          actualPrice: activePrices.actualPrice,
          image: variant.images[0] ? toHttps(variant.images[0].url) : null,
        },
        group: {
          slug: detail.slug,
          title: detail.title,
          brand: detail.brand,
          storeId: detail.store.id,
          storeSlug: detail.store.slug,
          storeName: detail.store.name,
        },
      });
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    } catch {
      setAdded(false);
    } finally {
      setAdding(false);
    }
  };

  const warrantySummary =
    detail.warranty && typeof detail.warranty === "object"
      ? renderValue((detail.warranty as Record<string, unknown>)["Warranty Summary"])
      : "—";

  const selectNestedSize = (label: string) => {
    guideSelection.selectSize(label);
    setQuantity(1);
  };

  let stockLabel = "Out of stock";
  let stockLow = false;
  if (inStock && variant) {
    if (guideSelection.nestedEnabled && guideSelection.selectedStock) {
      stockLow = guideSelection.selectedStock.lowStock;
      stockLabel = stockLow
        ? `${guideSelection.selectedStock.label}: Only ${guideSelection.selectedStock.quantity} left`
        : `${guideSelection.selectedStock.label}: In stock`;
    } else {
      stockLow = variant.quantity <= 10;
      stockLabel = stockLow
        ? `Only ${variant.quantity} left in stock`
        : "In stock";
    }
  } else if (guideSelection.nestedEnabled) {
    stockLabel =
      guideSelection.sizes.length > 0 &&
      !guideSelection.sizes.some((size) => size.available)
        ? "Out of stock in all sizes"
        : "Select an available size";
  }

  return (
    <>
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
          {detail.brand}
        </p>
        <h1 className="text-2xl lg:text-3xl font-display text-pretty leading-tight">
          {titleOverflowing ? (
            <button
              ref={setTitleEl}
              type="button"
              onClick={() => setTitleExpanded((expanded) => !expanded)}
              aria-expanded={titleExpanded}
              title={titleExpanded ? "Show less" : "Show full name"}
              className={cn(
                "w-full cursor-pointer appearance-none rounded-sm border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                titleExpanded ? "block" : "line-clamp-3",
              )}
            >
              {detail.title}
            </button>
          ) : (
            <span
              ref={setTitleEl}
              className={titleExpanded ? "block" : "line-clamp-3"}
            >
              {detail.title}
            </span>
          )}
        </h1>
      </div>

      <a
        href="#reviews"
        className="flex items-center gap-2 text-sm w-fit hover:opacity-80 transition-opacity"
      >
        <Stars value={rating} />
        <span className="font-medium">
          {totalReviews > 0 ? rating.toFixed(1) : "New"}
        </span>
        <span className="text-muted-foreground">
          {totalReviews > 0
            ? `(${totalReviews} review${totalReviews > 1 ? "s" : ""})`
            : "No reviews yet"}
        </span>
      </a>

      {/* Price */}
      <div className="flex flex-wrap items-end gap-3">
        <span className="text-3xl font-display">
          {formatINR(activePrices.sellingPrice)}
        </span>
        {variant && activePrices.actualPrice > activePrices.sellingPrice && (
          <>
            <span className="text-base text-muted-foreground line-through mb-1">
              {formatINR(activePrices.actualPrice)}
            </span>
            <span className="text-sm font-medium text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full mb-1">
              Save {formatINR(activePrices.actualPrice - activePrices.sellingPrice)}
            </span>
          </>
        )}
      </div>
      <p className="text-xs text-muted-foreground -mt-3">
        Inclusive of all taxes
      </p>

      {hasChoices && (
        <div className="flex flex-col gap-4">
          {variantGroups.map((group) => (
            <div key={group.type}>
              <p className="text-xs font-mono uppercase tracking-[0.15em] text-muted-foreground mb-2">
                {group.type}
              </p>
              <div className="flex flex-wrap gap-2">
                {group.options.map(({ option, index }) => (
                  <button
                    key={option.variantId}
                    type="button"
                    onClick={() => onSelect(index)}
                    aria-pressed={index === selectedIndex}
                    className={cn(
                      "max-w-full whitespace-normal break-words rounded-full border px-3.5 py-1.5 text-left text-sm leading-snug transition-colors",
                      index === selectedIndex
                        ? "border-foreground bg-foreground text-background"
                        : "border-foreground/15 text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                    )}
                  >
                    {option.variantValue ?? `Option ${index + 1}`}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {guideSelection.nestedEnabled && (
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-mono uppercase tracking-[0.15em] text-muted-foreground">
              {guideSelection.variant?.name || "Size"}
            </p>
            <button
              type="button"
              onClick={() => setSizeGuideOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-foreground underline underline-offset-4 transition hover:opacity-75"
            >
              <Ruler className="h-3.5 w-3.5" />
              Size guide
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {guideSelection.sizes.map((size) => {
              const selected = guideSelection.selectedSize === size.label;
              return (
                <button
                  key={size.label}
                  type="button"
                  onClick={() => selectNestedSize(size.label)}
                  disabled={!size.available}
                  aria-pressed={selected}
                  title={
                    size.available
                      ? `${size.label}${size.lowStock ? ` · Only ${size.quantity} left` : ""}`
                      : `${size.label} · Out of stock`
                  }
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm leading-snug transition-colors disabled:cursor-not-allowed",
                    selected
                      ? "border-foreground bg-foreground text-background"
                      : size.available
                        ? "border-foreground/15 text-foreground hover:border-foreground/40"
                        : "border-foreground/10 text-muted-foreground/45 line-through",
                  )}
                >
                  {size.label}
                  {size.available && size.lowStock && (
                    <span
                      className={cn(
                        "text-[10px] font-normal",
                        selected
                          ? "text-background/70"
                          : "text-amber-600 dark:text-amber-400",
                      )}
                    >
                      {size.quantity} left
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {guideSelection.sizes.length > 0 &&
            !guideSelection.sizes.some((size) => size.available) && (
              <p className="mt-2 text-xs font-medium text-red-600">
                This option is out of stock in every size.
              </p>
            )}
        </div>
      )}

      {/* Stock */}
      <div className="flex items-center gap-2 text-sm">
        <span
          className={cn(
            "w-2 h-2 rounded-full",
            !inStock
              ? "bg-red-500"
              : stockLow
                ? "bg-amber-500"
                : "bg-emerald-500",
          )}
        />
        <span
          className={cn(
            !inStock
              ? "text-red-600"
              : stockLow
                ? "text-amber-600"
                : "text-emerald-600",
          )}
        >
          {stockLabel}
        </span>
        {activeSku && (
          <span className="text-xs text-muted-foreground ml-auto font-mono">
            SKU: {activeSku}
          </span>
        )}
      </div>

      {showSizeGuideTrigger && !guideSelection.nestedEnabled && (
        <button
          type="button"
          onClick={() => setSizeGuideOpen(true)}
          className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-xs font-medium text-foreground underline underline-offset-4 transition hover:opacity-75"
        >
          <Ruler className="h-3.5 w-3.5" />
          Size guide
        </button>
      )}

      {/* Quantity + actions */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center border border-foreground/15 rounded-full">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={!inStock || quantity <= 1}
            className="w-10 h-10 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
            aria-label="Decrease quantity"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="w-8 text-center text-sm">{quantity}</span>
          <button
            type="button"
            onClick={() =>
              setQuantity((q) =>
                Math.min(Math.max(1, maxQuantity), q + 1),
              )
            }
            disabled={!inStock || quantity >= maxQuantity}
            className="w-10 h-10 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
            aria-label="Increase quantity"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <Button
          onClick={handleAdd}
          disabled={!inStock || adding || guidePending}
          className="flex-1 min-w-[180px] h-11 rounded-full gap-2"
        >
          {adding ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Adding…
            </>
          ) : added ? (
            <>
              <Check className="w-4 h-4" />
              Added
            </>
          ) : (
            <>
              <ShoppingBag className="w-4 h-4" />
              Add to Cart
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={(event) => void toggleWishlist(event)}
          disabled={isBusy}
          className="h-11 w-11 rounded-full border-foreground/15 shrink-0"
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isWishlisted}
        >
          <Heart
            className={cn(
              "w-4 h-4",
              isWishlisted && "fill-red-500 text-red-500",
            )}
          />
        </Button>
      </div>

      {/* Highlights */}
      <div className="grid gap-3 pt-2">
        <Highlight
          icon={<ShieldCheck className="w-4 h-4" />}
          label="Warranty"
          value={warrantySummary}
        />
        <Highlight
          icon={<Truck className="w-4 h-4" />}
          label="Delivery"
          value="Free delivery on orders over ₹499"
        />
        <Highlight
          icon={<RotateCcw className="w-4 h-4" />}
          label="Returns"
          value={
            variant && variant.returnPeriodDays > 0
              ? `${variant.returnPeriodDays}-day easy return & exchange`
              : "No returns on this item"
          }
        />
      </div>

      {/* Store card */}
      <div className="border border-foreground/10 rounded-2xl overflow-hidden bg-card">
        <div className="h-20">
          <StoreBanner banner={detail.store.banner} category={detail.category.slug} />
        </div>
        <div className="flex items-center gap-3 p-4 -mt-7 relative">
          <div className="w-12 h-12 rounded-xl border-4 border-card bg-foreground/10 overflow-hidden flex items-center justify-center shrink-0">
            {detail.store.logo ? (
              <img
                src={toHttps(detail.store.logo) ?? detail.store.logo}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-bold text-foreground/70">
                {detail.store.name.charAt(0)}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 mt-6">
            <p className="text-sm font-medium truncate">{detail.store.name}</p>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Stars value={detail.store.rating ?? 0} size={12} />
                {detail.store.rating !== null
                  ? detail.store.rating.toFixed(1)
                  : "New"}
            </span>
          </div>
          <span className="mt-6 inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wide text-muted-foreground">
            <BadgeCheck className="w-4 h-4" />
            Verified
          </span>
        </div>
      </div>
    </div>
    <SizeGuideDialog
      open={sizeGuideOpen}
      onOpenChange={setSizeGuideOpen}
      guide={sizeGuide.data}
      loading={sizeGuide.loading}
      error={sizeGuide.error}
      notFound={sizeGuide.notFound}
      onRetry={() => void sizeGuide.reload()}
      activeVariantId={variant?.variantId}
      selectedSize={guideSelection.selectedSize}
      onSelectSize={selectNestedSize}
    />
    </>
  );
}

function Highlight({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <span className="text-muted-foreground w-20 shrink-0">{label}</span>
      <span className="text-foreground/90">{value}</span>
    </div>
  );
}

const TABS = ["Description", "Specifications", "Warranty & Manufacturer"] as const;
type Tab = (typeof TABS)[number];

function DetailsTabs({
  detail,
  variant,
}: {
  detail: MarketplaceProductDetail;
  variant?: MarketplaceProductVariant;
}) {
  const [tab, setTab] = useState<Tab>("Description");

  const specSections = useMemo(
    () => Object.entries(variant?.specifications ?? {}),
    [variant?.specifications],
  );

  const detailTags = useMemo(
    () =>
      Array.from(
        new Set(
          detail.tags.map((tag) => tag.trim()).filter(Boolean),
        ),
      ),
    [detail.tags],
  );

  const warrantyEntries = useMemo(
    () => Object.entries(detail.warranty ?? {}),
    [detail.warranty],
  );

  const manufacturerEntries = useMemo(() => {
    const entries: { label: string; value: string }[] = [];
    const source = detail.manufacturer ?? {};
    for (const value of Object.values(source)) {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
          entries.push({ label: key, value: renderValue(val) });
        }
      }
    }
    return entries;
  }, [detail.manufacturer]);

  return (
    <section className="mt-10 border-t border-foreground/10 pt-8">
      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              "px-4 py-2 rounded-full text-sm transition-colors",
              tab === item
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground border border-foreground/10",
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === "Description" && (
        <div className="max-w-3xl space-y-5">
          <p className="text-sm leading-relaxed text-foreground/80 whitespace-pre-line">
            {detail.description?.trim() || "No description available."}
          </p>
          {detailTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {detailTags.map((tag, index) => (
                <span
                  key={`${tag}-${index}`}
                  className="px-3 py-1 rounded-full border border-foreground/10 bg-foreground/[0.03] text-xs text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "Specifications" && (
        <div className="space-y-8">
          {specSections.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No specifications available.
            </p>
          ) : (
            specSections.map(([section, values]) => (
              <div key={section}>
                <h3 className="text-sm font-mono uppercase tracking-wide text-muted-foreground mb-3">
                  {section}
                </h3>
                <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-0 border border-foreground/10 rounded-xl overflow-hidden">
                  {Object.entries(values as Record<string, unknown>).map(
                    ([key, value]) => (
                      <div
                        key={key}
                        className="flex gap-4 px-4 py-3 border-b border-foreground/5 last:border-b-0 sm:border-r sm:[&:nth-child(2n)]:border-r-0 bg-card"
                      >
                        <dt className="text-xs text-muted-foreground w-32 shrink-0">
                          {key}
                        </dt>
                        <dd className="text-sm text-foreground/90 flex-1">
                          {renderValue(value)}
                        </dd>
                      </div>
                    ),
                  )}
                </dl>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "Warranty & Manufacturer" && (
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-sm font-mono uppercase tracking-wide text-muted-foreground mb-3">
              Warranty
            </h3>
            {warrantyEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No warranty information.</p>
            ) : (
              <dl className="border border-foreground/10 rounded-xl overflow-hidden bg-card">
                {warrantyEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex gap-4 px-4 py-3 border-b border-foreground/5 last:border-b-0"
                  >
                    <dt className="text-xs text-muted-foreground w-36 shrink-0">
                      {key}
                    </dt>
                    <dd className="text-sm text-foreground/90 flex-1">
                      {renderValue(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div>
            <h3 className="text-sm font-mono uppercase tracking-wide text-muted-foreground mb-3">
              Manufacturer
            </h3>
            {manufacturerEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No manufacturer information.
              </p>
            ) : (
              <dl className="border border-foreground/10 rounded-xl overflow-hidden bg-card">
                {manufacturerEntries.map((entry, index) => (
                  <div
                    key={`${entry.label}-${index}`}
                    className="flex gap-4 px-4 py-3 border-b border-foreground/5 last:border-b-0"
                  >
                    <dt className="text-xs text-muted-foreground w-36 shrink-0">
                      {entry.label}
                    </dt>
                    <dd className="text-sm text-foreground/90 flex-1">
                      {entry.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function RelatedSection({ detail }: { detail: MarketplaceProductDetail }) {
  return (
    <section className="mt-14 border-t border-foreground/10 pt-10">
      <h2 className="text-xl font-display mb-6">You may also like</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {detail.related.map((item) => (
          <Link
            key={item.slug}
            href={`/products/${item.slug}`}
            onClick={() =>
              trackEvent({
                storeId: detail.store.id,
                type: "PRODUCT_CLICK",
                channel: "MARKETPLACE",
                productGroupId: item.groupId,
                path: `/products/${item.slug}`,
              })
            }
            className="group flex flex-col border border-foreground/10 rounded-2xl overflow-hidden bg-card hover:border-foreground/25 hover:-translate-y-1 transition-all duration-500"
          >
            <div className="relative aspect-square overflow-hidden bg-foreground/[0.03]">
              {item.image ? (
                <img
                  src={toHttps(item.image) ?? item.image}
                  alt={item.title}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center font-display text-4xl text-foreground/15">
                  {item.title.charAt(0)}
                </div>
              )}
            </div>
            <div className="flex flex-col flex-1 p-4">
              <h3 className="text-sm font-medium leading-snug line-clamp-2">
                {item.title}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {item.store.name}
                {item.variantCount > 1 ? ` · ${item.variantCount} options` : ""}
              </p>
              <div className="mt-auto flex items-center justify-between pt-3">
                <span className="text-base font-display">
                  {formatINR(item.sellingPrice)}
                </span>
                {item.totalReviews > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {item.rating.toFixed(1)}
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-foreground/10 py-12 mt-16">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display text-xl tracking-tight">Marketly</span>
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
  );
}
