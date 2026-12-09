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
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import { MarketplaceNavigation } from "./marketplace-navigation";
import { ProductDetailSkeleton } from "./marketplace-skeleton";
import { StoreBanner } from "./store-banner";
import { Button } from "@/components/ui/button";
import { useMarketplaceProduct } from "@/hooks/use-marketplace";
import { useCartStore } from "@/stores/cart-store";
import { cn } from "@/lib/utils";
import { formatINR, toHttps } from "@/lib/format";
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

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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

export function ProductDetailPage({ slug }: { slug: string }) {
  const { data, loading, notFound, error, reload } = useMarketplaceProduct(slug);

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

      {!loading && !notFound && !error && data && <ProductView detail={data} />}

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

function ProductView({ detail }: { detail: MarketplaceProductDetail }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const variant = detail.variants[selectedIndex] ?? detail.variants[0];
  const hasChoices = detail.variants.length > 1;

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
        />
      </div>

      <DetailsTabs detail={detail} variant={variant} />
      <ReviewsSection detail={detail} />

      {detail.related.length > 0 && <RelatedSection detail={detail} />}
    </div>
  );
}

function Breadcrumb({ detail }: { detail: MarketplaceProductDetail }) {
  return (
    <nav className="flex items-center flex-wrap gap-1.5 text-xs text-muted-foreground py-8">
      <Link href="/marketplace" className="hover:text-foreground transition-colors">
        Marketplace
      </Link>
      <ChevronRight className="w-3.5 h-3.5" />
      <span className="font-mono uppercase tracking-wide">{detail.category.name}</span>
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
}: {
  detail: MarketplaceProductDetail;
  variant?: MarketplaceProductVariant;
  hasChoices: boolean;
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);

  const inStock =
    variant != null &&
    variant.variantStatus !== "OUT_OF_STOCK" &&
    variant.quantity > 0;

  useEffect(() => {
    setQuantity(1);
    setAdding(false);
    setAdded(false);
  }, [variant?.variantId]);

  const handleAdd = async () => {
    if (!variant || !inStock || adding) return;

    setAdding(true);

    try {
      await addItem({
        variantId: variant.variantId,
        quantity,
        maxQuantity: variant.quantity,
        variantStatus: variant.variantStatus,
        returnPeriodDays: variant.returnPeriodDays,
        variant: {
          name: variant.name,
          variantValue: variant.variantValue,
          sellingPrice: variant.sellingPrice,
          actualPrice: variant.actualPrice,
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

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
          {detail.brand}
        </p>
        <h1 className="text-2xl lg:text-3xl font-display text-pretty leading-tight">
          {detail.title}
        </h1>
      </div>

      <a
        href="#reviews"
        className="flex items-center gap-2 text-sm w-fit hover:opacity-80 transition-opacity"
      >
        <Stars value={detail.rating} />
        <span className="font-medium">
          {detail.totalReviews > 0 ? detail.rating.toFixed(1) : "New"}
        </span>
        <span className="text-muted-foreground">
          {detail.totalReviews > 0
            ? `(${detail.totalReviews} review${detail.totalReviews > 1 ? "s" : ""})`
            : "No reviews yet"}
        </span>
      </a>

      {/* Price */}
      <div className="flex flex-wrap items-end gap-3">
        <span className="text-3xl font-display">
          {formatINR(variant?.sellingPrice ?? 0)}
        </span>
        {variant && variant.actualPrice > variant.sellingPrice && (
          <>
            <span className="text-base text-muted-foreground line-through mb-1">
              {formatINR(variant.actualPrice)}
            </span>
            <span className="text-sm font-medium text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full mb-1">
              Save {formatINR(variant.actualPrice - variant.sellingPrice)}
            </span>
          </>
        )}
      </div>
      <p className="text-xs text-muted-foreground -mt-3">
        Inclusive of all taxes
      </p>

      {/* Variants — value chips only */}
      {hasChoices && (
        <div className="flex flex-wrap gap-2">
          {detail.variants.map((option, index) => (
            <button
              key={option.variantId}
              type="button"
              onClick={() => onSelect(index)}
              aria-pressed={index === selectedIndex}
              className={cn(
                "px-3.5 py-1.5 rounded-full border text-sm transition-colors",
                index === selectedIndex
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/15 text-muted-foreground hover:border-foreground/40 hover:text-foreground",
              )}
            >
              {option.variantValue ?? `Option ${index + 1}`}
            </button>
          ))}
        </div>
      )}

      {/* Stock */}
      <div className="flex items-center gap-2 text-sm">
        <span
          className={cn(
            "w-2 h-2 rounded-full",
            inStock ? "bg-emerald-500" : "bg-red-500",
          )}
        />
        <span className={inStock ? "text-emerald-600" : "text-red-600"}>
          {inStock
            ? variant && variant.quantity <= 10
              ? `Only ${variant.quantity} left in stock`
              : "In stock"
            : "Out of stock"}
        </span>
        {variant?.sku && (
          <span className="text-xs text-muted-foreground ml-auto font-mono">
            SKU: {variant.sku}
          </span>
        )}
      </div>

      {/* Quantity + actions */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center border border-foreground/15 rounded-full">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={!inStock}
            className="w-10 h-10 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
            aria-label="Decrease quantity"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="w-8 text-center text-sm">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(99, q + 1))}
            disabled={!inStock}
            className="w-10 h-10 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
            aria-label="Increase quantity"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <Button
          onClick={handleAdd}
          disabled={!inStock || adding}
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
          onClick={() => setWishlisted((w) => !w)}
          className="h-11 w-11 rounded-full border-foreground/15 shrink-0"
          aria-label="Add to wishlist"
        >
          <Heart
            className={cn(
              "w-4 h-4",
              wishlisted && "fill-red-500 text-red-500",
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
              <Stars value={detail.store.rating} size={12} />
              {detail.store.rating > 0 ? detail.store.rating.toFixed(1) : "New"}
            </span>
          </div>
          <span className="mt-6 inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wide text-muted-foreground">
            <BadgeCheck className="w-4 h-4" />
            Verified
          </span>
        </div>
      </div>
    </div>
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
          {detail.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {detail.tags.map((tag) => (
                <span
                  key={tag}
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

function ReviewsSection({ detail }: { detail: MarketplaceProductDetail }) {
  const max = Math.max(
    1,
    ...Object.values(detail.ratingBreakdown).map((count) => count),
  );

  return (
    <section id="reviews" className="mt-14 border-t border-foreground/10 pt-10">
      <h2 className="text-xl font-display mb-6">Customer Reviews</h2>

      {detail.reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No reviews yet. Be the first to review this product.
        </p>
      ) : (
        <div className="grid lg:grid-cols-[280px_1fr] gap-10">
          <div className="lg:sticky lg:top-24 h-fit">
            <div className="flex items-end gap-3">
              <span className="text-5xl font-display leading-none">
                {detail.rating.toFixed(1)}
              </span>
              <div className="mb-1">
                <Stars value={detail.rating} />
                <p className="text-xs text-muted-foreground mt-1">
                  {detail.totalReviews} review{detail.totalReviews > 1 ? "s" : ""}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = detail.ratingBreakdown[String(star)] ?? 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-8 text-muted-foreground">{star} star</span>
                    <div className="flex-1 h-1.5 rounded-full bg-foreground/10 overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${(count / max) * 100}%` }}
                      />
                    </div>
                    <span className="w-6 text-right text-muted-foreground">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-5">
            {detail.reviews.map((review) => (
              <article
                key={review.id}
                className="border border-foreground/10 rounded-2xl p-5 bg-card"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-foreground/10 flex items-center justify-center text-sm font-medium shrink-0">
                      {review.userName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {review.userName}
                      </p>
                      {review.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600">
                          <BadgeCheck className="w-3.5 h-3.5" />
                          Verified Purchase
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {formatDate(review.createdAt)}
                  </span>
                </div>

                <div className="mt-3">
                  <Stars value={review.rating} />
                  {review.title && (
                    <h4 className="text-sm font-medium mt-2">{review.title}</h4>
                  )}
                  {review.comment && (
                    <p className="text-sm text-foreground/80 leading-relaxed mt-1.5">
                      {review.comment}
                    </p>
                  )}
                </div>

                {review.helpfulCount > 0 && (
                  <p className="text-xs text-muted-foreground mt-3">
                    {review.helpfulCount} people found this helpful
                  </p>
                )}
              </article>
            ))}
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
