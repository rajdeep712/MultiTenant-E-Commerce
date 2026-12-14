"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import {
  Star,
  ArrowRight,
  Zap,
  TrendingUp,
  Package,
  Store,
  Users,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BentoHeroSkeleton } from "./marketplace-skeleton";
import { StoreBanner, categoryIcon } from "./store-banner";
import { formatINR, prettifySlug } from "@/lib/format";
import type {
  MarketplaceCategory,
  MarketplaceHighlight,
  MarketplaceHome,
  MarketplaceStore,
} from "@/lib/marketplace-types";

// ─── Deal of the Day (large, with embla carousel) ────────────────────────────
function DealOfTheDay({ deals }: { deals: MarketplaceHighlight[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (!emblaApi || deals.length < 2) return;
    const id = setInterval(() => emblaApi.scrollNext(), 4500);
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    return () => {
      clearInterval(id);
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, deals.length]);

  if (deals.length === 0) {
    return (
      <div className="relative flex h-full items-center justify-center rounded-2xl border border-foreground/10 bg-card">
        <p className="text-sm text-muted-foreground">No deals right now</p>
      </div>
    );
  }

  return (
    <div className="relative h-full rounded-2xl border border-foreground/10 bg-card overflow-hidden group hover:border-foreground/20 transition-all duration-500">
      <div className="absolute top-5 left-5 z-20 flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-foreground text-background text-[11px] font-medium">
          <Zap className="w-3 h-3" />
          Deal of the Day
        </span>
      </div>

      {/* Carousel */}
      <div className="overflow-hidden h-full" ref={emblaRef}>
        <div className="flex h-full">
          {deals.map((deal) => (
            <div
              key={deal.variantId}
              className="relative flex-[0_0_100%] min-w-0 h-full"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 h-full">
                {/* Image */}
                <div className="relative overflow-hidden bg-foreground/[0.03] min-h-[180px]">
                  {deal.image ? (
                    <img
                      src={deal.image}
                      alt={deal.title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center font-display text-5xl text-foreground/15">
                      {deal.title.charAt(0)}
                    </div>
                  )}
                  {deal.discountPercent > 0 && (
                    <span className="absolute bottom-4 left-4 px-2.5 py-1 rounded-full bg-background/90 backdrop-blur-sm text-foreground text-[11px] font-semibold">
                      {deal.discountPercent}% OFF
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="flex flex-col justify-center p-6 lg:p-8">
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-wide">
                    {deal.store?.name}
                  </p>
                  <h3 className="text-xl lg:text-2xl font-display mt-1.5 line-clamp-2">
                    {deal.title}
                  </h3>
                  {deal.variantValue && (
                    <span className="mt-2 inline-flex w-fit items-center rounded-full border border-foreground/10 bg-foreground/[0.03] px-2.5 py-0.5 text-[11px] text-muted-foreground">
                      {deal.variantValue}
                    </span>
                  )}
                  {deal.totalReviews > 0 && (
                    <div className="flex items-center gap-1 mt-2">
                      <Star className="w-3.5 h-3.5 fill-foreground/70 text-foreground/70" />
                      <span className="text-xs text-muted-foreground">
                        {deal.rating.toFixed(1)} ({deal.totalReviews} reviews)
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline gap-2.5 mt-4">
                    <span className="text-3xl font-display">
                      {formatINR(deal.sellingPrice)}
                    </span>
                    {deal.actualPrice > deal.sellingPrice && (
                      <span className="text-base text-muted-foreground line-through">
                        {formatINR(deal.actualPrice)}
                      </span>
                    )}
                  </div>

                  <Button
                    size="sm"
                    className="mt-5 w-fit bg-foreground text-background rounded-full px-6 group/btn"
                  >
                    Grab Deal
                    <ArrowRight className="w-3.5 h-3.5 ml-1 transition-transform group-hover/btn:translate-x-0.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dots */}
      {deals.length > 1 && (
        <div className="absolute bottom-5 right-5 z-20 flex gap-1.5">
          {deals.map((deal, i) => (
            <button
              key={deal.variantId}
              onClick={() => emblaApi?.scrollTo(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === selected ? "w-5 bg-foreground" : "w-1.5 bg-foreground/25"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Fresh Stores (newest stores on the platform) ────────────────────────────
function FreshStores({ stores }: { stores: MarketplaceStore[] }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (stores.length < 2) return;
    const interval = setInterval(
      () => setCurrent((c) => (c + 1) % stores.length),
      2800,
    );
    return () => clearInterval(interval);
  }, [stores.length]);

  const visible = [0, 1, 2]
    .map((offset) => stores[(current + offset) % stores.length])
    .filter(Boolean);

  return (
    <div className="h-full rounded-2xl border border-foreground/10 bg-card overflow-hidden hover:border-foreground/20 transition-all duration-500">
      <div className="h-full flex flex-col p-6">
        <div className="flex items-center gap-2 mb-5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-foreground/40 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-foreground/70" />
          </span>
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            Fresh Stores
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-3">
          <AnimatePresence mode="popLayout">
            {visible.map((store, i) => (
              <motion.div
                key={`${store.storeId}-${current}-${i}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: i === 0 ? 1 : i === 1 ? 0.6 : 0.3, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4 }}
                className="flex items-center gap-3"
              >
                {store.logo ? (
                  <img
                    src={store.logo}
                    alt=""
                    className="w-9 h-9 rounded-lg object-cover border border-foreground/10 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-foreground/10 flex items-center justify-center font-display text-xs shrink-0">
                    {store.name.charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">{store.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {store.categories[0]
                      ? prettifySlug(store.categories[0])
                      : "Store"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {store.productCount} products
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ─── Store Spotlight (with banner) ───────────────────────────────────────────
function StoreSpotlight({ stores }: { stores: MarketplaceStore[] }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (stores.length < 2) return;
    const interval = setInterval(
      () => setIdx((i) => (i + 1) % stores.length),
      5000,
    );
    return () => clearInterval(interval);
  }, [stores.length]);

  if (stores.length === 0) {
    return (
      <div className="relative flex h-full items-center justify-center rounded-2xl border border-foreground/10 bg-card">
        <p className="text-sm text-muted-foreground">No stores yet</p>
      </div>
    );
  }

  const store = stores[idx % stores.length];
  const category = store.categories[0]
    ? prettifySlug(store.categories[0])
    : "Store";

  return (
    <div className="relative h-full rounded-2xl border border-foreground/10 bg-card overflow-hidden hover:border-foreground/20 transition-all duration-500">
      <AnimatePresence mode="wait">
        <motion.div
          key={store.storeId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="h-full flex flex-col"
        >
          {/* Banner */}
          <div className="relative h-20 overflow-hidden">
            <StoreBanner banner={store.banner} category={store.categories[0]} />
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
            <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-sm text-[10px] font-mono uppercase tracking-wider">
              <Store className="w-3 h-3" /> Spotlight
            </span>
          </div>

          <div className="flex-1 flex flex-col p-5 -mt-6 relative">
            <div className="w-12 h-12 rounded-xl bg-foreground text-background flex items-center justify-center font-display text-lg border-2 border-card overflow-hidden">
              {store.logo ? (
                <img src={store.logo} alt="" className="w-full h-full object-cover" />
              ) : (
                store.name.charAt(0)
              )}
            </div>
            <h4 className="text-base font-medium mt-2 truncate">{store.name}</h4>
            <p className="text-[11px] font-mono text-muted-foreground">
              {category}
            </p>

            <div className="grid grid-cols-2 gap-2 mt-3">
              {[
                { v: store.rating.toFixed(1), l: "Rating" },
                { v: store.productCount, l: "Products" },
              ].map((s) => (
                <div key={s.l}>
                  <p className="text-sm font-display">{s.v}</p>
                  <p className="text-[10px] text-muted-foreground">{s.l}</p>
                </div>
              ))}
            </div>

            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-full border-foreground/15 text-xs mt-auto group"
            >
              <Link href={`/store/${store.slug}?ref=marketly`}>
                Visit Store
                <ArrowRight className="w-3 h-3 ml-1 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ─── Trending Categories (full-width horizontal strip) ───────────────────────
function TrendingCategories({
  categories,
}: {
  categories: MarketplaceCategory[];
}) {
  if (categories.length === 0) return null;

  return (
    <div className="rounded-2xl border border-foreground/10 bg-card overflow-hidden hover:border-foreground/20 transition-all duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-5 lg:p-6">
        <div className="flex items-center gap-2 shrink-0 sm:w-44">
          <TrendingUp className="w-4 h-4 text-foreground/60" />
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider leading-tight">
            Shop by
            <br className="hidden sm:block" /> Category
          </span>
        </div>

        <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {categories.slice(0, 4).map((cat) => {
            const Icon = categoryIcon(cat.slug);
            return (
              <button
                key={cat.slug}
                className="group/cat relative h-24 rounded-xl overflow-hidden border border-foreground/10 hover:border-foreground/30 transition-all duration-300 bg-foreground/[0.02] flex flex-col justify-end p-4 text-left"
              >
                <Icon className="absolute top-3 right-3 w-5 h-5 text-foreground/20 group-hover/cat:text-foreground/40 transition-colors" />
                <span className="text-sm font-medium">{cat.name}</span>
                <span className="text-[11px] text-muted-foreground">
                  {cat.productCount} products
                </span>
                <ArrowRight className="absolute bottom-4 right-4 w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover/cat:opacity-100 group-hover/cat:translate-x-0 transition-all duration-300" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Marketplace Stats (inverted card) ───────────────────────────────────────
function MarketplaceStats({
  stats,
}: {
  stats: { products: number; stores: number; categories: number };
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const items = [
    { value: stats.products, label: "Products", icon: Package },
    { value: stats.stores, label: "Stores", icon: Store },
    { value: stats.categories, label: "Categories", icon: Users },
  ];

  return (
    <div className="relative h-full rounded-2xl border border-foreground/10 bg-foreground text-background overflow-hidden hover:border-foreground/20 transition-all duration-500">
      <div className="absolute -right-16 -top-16 w-48 h-48 rounded-full border border-background/[0.06]" />
      <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full border border-background/[0.05]" />

      <div className="relative h-full flex flex-col justify-center p-6">
        <span className="text-xs font-mono text-background/50 uppercase tracking-wider mb-5">
          By the numbers
        </span>
        <div className="space-y-4">
          {items.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, x: -10 }}
              animate={mounted ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: i * 0.12 }}
              className="flex items-center gap-3"
            >
              <stat.icon className="w-4 h-4 text-background/50" />
              <div>
                <p className="text-2xl font-display leading-none">
                  {stat.value.toLocaleString("en-IN")}
                </p>
                <p className="text-[10px] text-background/50 mt-1">
                  {stat.label}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── New Arrivals (embla carousel) ───────────────────────────────────────────
function NewArrivals({ items }: { items: MarketplaceHighlight[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: items.length > 1 });
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (!emblaApi || items.length < 2) return;
    const id = setInterval(() => emblaApi.scrollNext(), 3500);
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    return () => {
      clearInterval(id);
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, items.length]);

  if (items.length === 0) {
    return (
      <div className="relative flex h-full items-center justify-center rounded-2xl border border-foreground/10 bg-card">
        <p className="text-sm text-muted-foreground">No new arrivals</p>
      </div>
    );
  }

  return (
    <div className="h-full rounded-2xl border border-foreground/10 bg-card overflow-hidden hover:border-foreground/20 transition-all duration-500">
      <div className="h-full flex flex-col p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-sm">✨</span>
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            New Arrivals
          </span>
        </div>

        <div className="flex-1 overflow-hidden" ref={emblaRef}>
          <div className="flex h-full">
            {items.map((p) => (
              <div key={p.variantId} className="flex-[0_0_100%] min-w-0">
                <div className="flex flex-col h-full">
                  <div className="relative flex-1 rounded-xl overflow-hidden bg-foreground/[0.03] group/img">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.title}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center font-display text-3xl text-foreground/15">
                        {p.title.charAt(0)}
                      </div>
                    )}
                    <button className="absolute top-2 right-2 w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center">
                      <Heart className="w-3.5 h-3.5 text-foreground/60" />
                    </button>
                  </div>
                  <p className="text-[11px] font-mono text-muted-foreground mt-3">
                    {p.store?.name}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium truncate">{p.title}</p>
                    <p className="text-sm font-display shrink-0">
                      {formatINR(p.sellingPrice)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {items.length > 1 && (
          <div className="flex gap-1.5 mt-3">
            {items.map((p, i) => (
              <button
                key={p.variantId}
                onClick={() => emblaApi?.scrollTo(i)}
                className={`h-1 rounded-full transition-all duration-300 ${
                  i === selected ? "w-4 bg-foreground" : "w-1.5 bg-foreground/20"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Bento Grid ─────────────────────────────────────────────────────────
export function BentoGrid({
  data,
  loading,
}: {
  data: MarketplaceHome | null;
  loading: boolean;
}) {
  if (loading && !data) {
    return <BentoHeroSkeleton />;
  }

  const deals = data?.deals ?? [];
  const newArrivals = data?.newArrivals ?? [];
  const stores = data?.stores ?? [];
  const newStores = data?.newStores ?? [];
  const categories = data?.categories ?? [];
  const stats = data?.stats ?? { products: 0, stores: 0, categories: 0 };

  return (
    <section className="py-8 lg:py-12">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 lg:gap-5 lg:auto-rows-[248px]">
        {/* Deal of the Day — hero, fills left in a 2-row span */}
        <div className="md:col-span-2 lg:col-span-6 lg:row-span-2 min-h-[360px] lg:min-h-0">
          <DealOfTheDay deals={deals} />
        </div>

        {/* Top-right pair */}
        <div className="lg:col-span-3 min-h-[248px]">
          <StoreSpotlight stores={stores} />
        </div>
        <div className="lg:col-span-3 min-h-[248px]">
          <FreshStores stores={newStores.length > 0 ? newStores : stores} />
        </div>

        {/* Bottom-right pair */}
        <div className="lg:col-span-3 min-h-[248px]">
          <MarketplaceStats stats={stats} />
        </div>
        <div className="lg:col-span-3 min-h-[248px]">
          <NewArrivals items={newArrivals} />
        </div>
      </div>

      {/* Trending categories — full-width strip below for balance */}
      <div className="mt-4 lg:mt-5">
        <TrendingCategories categories={categories} />
      </div>
    </section>
  );
}
