"use client";

import { useRef } from "react";
import { Star, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const img = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=80`;

const stores = [
  {
    name: "Aurora Goods",
    banner: img("1556228453-efd6c1ff04f6"),
    logo: "A",
    rating: 4.9,
    products: 156,
    category: "Home & Lifestyle",
  },
  {
    name: "Webb & Co.",
    banner: img("1441984904996-e0b6ba687e04"),
    logo: "W",
    rating: 4.8,
    products: 89,
    category: "Fashion",
  },
  {
    name: "Beacon Ceramics",
    banner: img("1565193566173-7a0ee3dbe261"),
    logo: "B",
    rating: 5.0,
    products: 42,
    category: "Handmade",
  },
  {
    name: "Nova Threads",
    banner: img("1441986300917-64674bd600d8"),
    logo: "N",
    rating: 4.7,
    products: 210,
    category: "Streetwear",
  },
  {
    name: "Atlas Supply",
    banner: img("1498049794561-7780e7231661"),
    logo: "AT",
    rating: 4.9,
    products: 324,
    category: "Electronics",
  },
  {
    name: "Vertex Vintage",
    banner: img("1525507119028-ed4c629a60a3"),
    logo: "V",
    rating: 4.6,
    products: 67,
    category: "Vintage",
  },
];

export function FeaturedStores() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const amount = direction === "left" ? -340 : 340;
      scrollRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

  return (
    <section className="py-12 lg:py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-3">
            <span className="w-8 h-px bg-foreground/30" />
            Featured stores
          </span>
          <h2 className="text-2xl lg:text-3xl font-display tracking-tight">
            Top Sellers
          </h2>
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <button
            onClick={() => scroll("left")}
            className="w-9 h-9 rounded-full border border-foreground/15 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="w-9 h-9 rounded-full border border-foreground/15 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-5 overflow-x-auto scrollbar-none pb-4 -mx-2 px-2"
        style={{ scrollBehavior: "smooth" }}
      >
        {stores.map((store) => (
          <div
            key={store.name}
            className="group w-[300px] shrink-0 border border-foreground/10 rounded-2xl overflow-hidden hover:border-foreground/25 hover:-translate-y-1 transition-all duration-500 bg-card"
          >
            {/* Banner */}
            <div className="h-28 relative overflow-hidden">
              <img
                src={store.banner}
                alt=""
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
            </div>

            {/* Content */}
            <div className="p-5 -mt-8 relative">
              {/* Logo */}
              <div className="w-14 h-14 rounded-xl bg-foreground text-background flex items-center justify-center font-display text-lg border-4 border-card mb-3">
                {store.logo}
              </div>

              <h3 className="text-base font-medium">{store.name}</h3>
              <p className="text-xs font-mono text-muted-foreground mt-0.5">
                {store.category}
              </p>

              <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-foreground/70 text-foreground/70" />
                  {store.rating}
                </span>
                <span>{store.products} products</span>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="mt-4 w-full rounded-full border-foreground/15 hover:bg-foreground hover:text-background transition-all duration-300 group/btn"
              >
                Visit Store
                <ArrowRight className="w-3.5 h-3.5 ml-1 transition-transform group-hover/btn:translate-x-0.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
