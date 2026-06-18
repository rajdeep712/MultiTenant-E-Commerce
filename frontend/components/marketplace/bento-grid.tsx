"use client";

import { useEffect, useState, useRef } from "react";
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
  ShoppingBag,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  dealProducts,
  arrivalProducts,
  categoryTiles,
  spotlightStores,
  activityFeed,
} from "./marketplace-data";

// ─── Deal of the Day (large, with embla carousel) ────────────────────────────
function DealOfTheDay() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const [timeLeft, setTimeLeft] = useState({ h: 5, m: 42, s: 18 });

  // Autoplay
  useEffect(() => {
    if (!emblaApi) return;
    const id = setInterval(() => emblaApi.scrollNext(), 4500);
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    return () => {
      clearInterval(id);
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  // Countdown
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        let { h, m, s } = t;
        s--;
        if (s < 0) {
          s = 59;
          m--;
        }
        if (m < 0) {
          m = 59;
          h--;
        }
        if (h < 0) {
          h = 0;
          m = 0;
          s = 0;
        }
        return { h, m, s };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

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
          {dealProducts.map((p) => (
            <div
              key={p.name}
              className="relative flex-[0_0_100%] min-w-0 h-full"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 h-full">
                {/* Image */}
                <div className="relative overflow-hidden bg-foreground/[0.03] min-h-[180px]">
                  <img
                    src={p.image}
                    alt={p.name}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute bottom-4 left-4 px-2.5 py-1 rounded-full bg-background/90 backdrop-blur-sm text-foreground text-[11px] font-semibold">
                    {Math.round(
                      ((p.originalPrice - p.price) / p.originalPrice) * 100,
                    )}
                    % OFF
                  </span>
                </div>

                {/* Details */}
                <div className="flex flex-col justify-center p-6 lg:p-8">
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-wide">
                    {p.store}
                  </p>
                  <h3 className="text-xl lg:text-2xl font-display mt-1.5">
                    {p.name}
                  </h3>
                  <div className="flex items-center gap-1 mt-2">
                    <Star className="w-3.5 h-3.5 fill-foreground/70 text-foreground/70" />
                    <span className="text-xs text-muted-foreground">
                      {p.rating} ({p.reviews.toLocaleString()} reviews)
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5 mt-4">
                    <span className="text-3xl font-display">${p.price}</span>
                    <span className="text-base text-muted-foreground line-through">
                      ${p.originalPrice}
                    </span>
                  </div>

                  {/* Timer */}
                  <div className="flex items-center gap-2 mt-5">
                    <span className="text-[11px] text-muted-foreground">
                      Ends in
                    </span>
                    {[
                      { v: timeLeft.h, l: "h" },
                      { v: timeLeft.m, l: "m" },
                      { v: timeLeft.s, l: "s" },
                    ].map((t) => (
                      <span
                        key={t.l}
                        className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-foreground/[0.06] text-xs font-mono tabular-nums"
                      >
                        {String(t.v).padStart(2, "0")}
                        <span className="text-muted-foreground">{t.l}</span>
                      </span>
                    ))}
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
      <div className="absolute bottom-5 right-5 z-20 flex gap-1.5">
        {dealProducts.map((_, i) => (
          <button
            key={i}
            onClick={() => emblaApi?.scrollTo(i)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === selected ? "w-5 bg-foreground" : "w-1.5 bg-foreground/25"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Live Activity Feed ──────────────────────────────────────────────────────
function LiveActivity() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const interval = setInterval(
      () => setCurrent((c) => (c + 1) % activityFeed.length),
      2800,
    );
    return () => clearInterval(interval);
  }, []);

  const visible = [0, 1, 2].map(
    (offset) => activityFeed[(current + offset) % activityFeed.length],
  );

  return (
    <div className="h-full rounded-2xl border border-foreground/10 bg-card overflow-hidden hover:border-foreground/20 transition-all duration-500">
      <div className="h-full flex flex-col p-6">
        <div className="flex items-center gap-2 mb-5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-foreground/40 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-foreground/70" />
          </span>
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            Live Activity
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-3">
          <AnimatePresence mode="popLayout">
            {visible.map((a, i) => (
              <motion.div
                key={`${a.buyer}-${current}-${i}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: i === 0 ? 1 : i === 1 ? 0.6 : 0.3, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4 }}
                className="flex items-center gap-3"
              >
                <img
                  src={a.image}
                  alt=""
                  className="w-9 h-9 rounded-lg object-cover border border-foreground/10 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs truncate">
                    <span className="font-medium">{a.buyer}</span>{" "}
                    <span className="text-muted-foreground">bought</span>
                  </p>
                  <p className="text-[11px] font-medium truncate">
                    {a.product}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{a.time}</p>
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
function StoreSpotlight() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(
      () => setIdx((i) => (i + 1) % spotlightStores.length),
      5000,
    );
    return () => clearInterval(interval);
  }, []);

  const store = spotlightStores[idx];

  return (
    <div className="relative h-full rounded-2xl border border-foreground/10 bg-card overflow-hidden hover:border-foreground/20 transition-all duration-500">
      <AnimatePresence mode="wait">
        <motion.div
          key={store.name}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="h-full flex flex-col"
        >
          {/* Banner */}
          <div className="relative h-20 overflow-hidden">
            <img
              src={store.banner}
              alt=""
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
            <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-sm text-[10px] font-mono uppercase tracking-wider">
              <Store className="w-3 h-3" /> Spotlight
            </span>
          </div>

          <div className="flex-1 flex flex-col p-5 -mt-6 relative">
            <div className="w-12 h-12 rounded-xl bg-foreground text-background flex items-center justify-center font-display text-lg border-2 border-card">
              {store.name.charAt(0)}
            </div>
            <h4 className="text-base font-medium mt-2">{store.name}</h4>
            <p className="text-[11px] font-mono text-muted-foreground">
              {store.category}
            </p>

            <div className="grid grid-cols-3 gap-2 mt-3">
              {[
                { v: store.rating, l: "Rating" },
                { v: store.products, l: "Products" },
                { v: store.followers, l: "Followers" },
              ].map((s) => (
                <div key={s.l}>
                  <p className="text-sm font-display">{s.v}</p>
                  <p className="text-[10px] text-muted-foreground">{s.l}</p>
                </div>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="rounded-full border-foreground/15 text-xs mt-auto group"
            >
              Visit Store
              <ArrowRight className="w-3 h-3 ml-1 transition-transform group-hover:translate-x-0.5" />
            </Button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ─── Trending Categories (full-width horizontal strip) ───────────────────────
function TrendingCategories() {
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
          {categoryTiles.map((cat) => (
            <button
              key={cat.name}
              className="group/cat relative h-24 rounded-xl overflow-hidden border border-foreground/10 hover:border-foreground/30 transition-all duration-300"
            >
              <img
                src={cat.image}
                alt={cat.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover/cat:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/75 via-foreground/20 to-transparent" />
              <span className="absolute bottom-2.5 left-3 text-sm font-medium text-background">
                {cat.name}
              </span>
              <ArrowRight className="absolute bottom-3 right-3 w-3.5 h-3.5 text-background opacity-0 -translate-x-1 group-hover/cat:opacity-100 group-hover/cat:translate-x-0 transition-all duration-300" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Marketplace Stats (inverted card) ───────────────────────────────────────
function MarketplaceStats() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const stats = [
    { value: "48K+", label: "Products", icon: Package },
    { value: "2.4K", label: "Stores", icon: Store },
    { value: "190+", label: "Countries", icon: Users },
  ];

  return (
    <div className="relative h-full rounded-2xl border border-foreground/10 bg-foreground text-background overflow-hidden hover:border-foreground/20 transition-all duration-500">
      {/* Decorative rings */}
      <div className="absolute -right-16 -top-16 w-48 h-48 rounded-full border border-background/[0.06]" />
      <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full border border-background/[0.05]" />

      <div className="relative h-full flex flex-col justify-center p-6">
        <span className="text-xs font-mono text-background/50 uppercase tracking-wider mb-5">
          By the numbers
        </span>
        <div className="space-y-4">
          {stats.map((stat, i) => (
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
                  {stat.value}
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
function NewArrivals() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (!emblaApi) return;
    const id = setInterval(() => emblaApi.scrollNext(), 3500);
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    return () => {
      clearInterval(id);
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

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
            {arrivalProducts.map((p) => (
              <div key={p.name} className="flex-[0_0_100%] min-w-0">
                <div className="flex flex-col h-full">
                  <div className="relative flex-1 rounded-xl overflow-hidden bg-foreground/[0.03] group/img">
                    <img
                      src={p.image}
                      alt={p.name}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                    />
                    <button className="absolute top-2 right-2 w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center">
                      <Heart className="w-3.5 h-3.5 text-foreground/60" />
                    </button>
                  </div>
                  <p className="text-[11px] font-mono text-muted-foreground mt-3">
                    {p.store}
                  </p>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-sm font-display shrink-0">${p.price}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-1.5 mt-3">
          {arrivalProducts.map((_, i) => (
            <button
              key={i}
              onClick={() => emblaApi?.scrollTo(i)}
              className={`h-1 rounded-full transition-all duration-300 ${
                i === selected ? "w-4 bg-foreground" : "w-1.5 bg-foreground/20"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Bento Grid ─────────────────────────────────────────────────────────
export function BentoGrid() {
  return (
    <section className="py-8 lg:py-12">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 lg:gap-5 lg:auto-rows-[248px]">
        {/* Deal of the Day — hero, fills left in a 2-row span */}
        <div className="md:col-span-2 lg:col-span-6 lg:row-span-2 min-h-[360px] lg:min-h-0">
          <DealOfTheDay />
        </div>

        {/* Top-right pair */}
        <div className="lg:col-span-3 min-h-[248px]">
          <StoreSpotlight />
        </div>
        <div className="lg:col-span-3 min-h-[248px]">
          <LiveActivity />
        </div>

        {/* Bottom-right pair */}
        <div className="lg:col-span-3 min-h-[248px]">
          <MarketplaceStats />
        </div>
        <div className="lg:col-span-3 min-h-[248px]">
          <NewArrivals />
        </div>
      </div>

      {/* Trending categories — full-width strip below for balance */}
      <div className="mt-4 lg:mt-5">
        <TrendingCategories />
      </div>
    </section>
  );
}
