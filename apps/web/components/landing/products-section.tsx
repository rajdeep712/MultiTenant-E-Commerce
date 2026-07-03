"use client";


import { useState } from "react";
import { ArrowRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInView } from "@/hooks/use-in-view";

const categories = ["All", "Home", "Fashion", "Tech", "Lifestyle"];

const products = [
  {
    name: "Handmade Ceramic Mug",
    store: "Aurora Goods",
    price: 24,
    rating: 4.9,
    image: "/products/ceramic-mug.png",
    category: "Home",
  },
  {
    name: "Tan Leather Crossbody",
    store: "Webb & Co.",
    price: 128,
    rating: 4.8,
    image: "/products/leather-bag.png",
    category: "Fashion",
  },
  {
    name: "Minimalist Sneakers",
    store: "Nova Threads",
    price: 89,
    rating: 4.7,
    image: "/products/sneakers.png",
    category: "Fashion",
  },
  {
    name: "Wireless Headphones",
    store: "Atlas Supply",
    price: 199,
    rating: 4.9,
    image: "/products/headphones.png",
    category: "Tech",
  },
  {
    name: "Soy Scented Candle",
    store: "Beacon Ceramics",
    price: 32,
    rating: 5.0,
    image: "/products/candle.png",
    category: "Lifestyle",
  },
  {
    name: "Tortoiseshell Sunglasses",
    store: "Vertex Vintage",
    price: 76,
    rating: 4.6,
    image: "/products/sunglasses.png",
    category: "Fashion",
  },
];

export function ProductsSection() {
  const { ref: sectionRef, isInView: isVisible } = useInView<HTMLElement>({
    threshold: 0.1,
  });
  const [activeCategory, setActiveCategory] = useState("All");

  const filtered =
    activeCategory === "All"
      ? products
      : products.filter((p) => p.category === activeCategory);

  return (
    <section
      id="products"
      ref={sectionRef}
      className="relative py-24 lg:py-32 overflow-hidden"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Header */}
        <div
          className={`flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 mb-12 lg:mb-16 transition-all duration-700 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">
              <span className="w-8 h-px bg-foreground/30" />
              Shop the marketplace
            </span>
            <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-6 text-balance">
              Discover products from
              <br />
              <span className="text-muted-foreground">
                independent sellers.
              </span>
            </h2>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Thousands of stores, one trusted checkout. Find something you love
              and support a small business.
            </p>
          </div>

          <Button
            size="lg"
            variant="outline"
            className="h-12 px-6 rounded-full border-foreground/20 hover:bg-foreground/5 group shrink-0 self-start"
          >
            Browse all products
            <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>

        {/* Category filters */}
        <div
          className={`flex flex-wrap gap-3 mb-10 transition-all duration-700 delay-100 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-5 py-2 rounded-full text-sm font-medium border transition-all duration-300 ${
                activeCategory === category
                  ? "bg-foreground text-background border-foreground"
                  : "border-foreground/15 text-muted-foreground hover:border-foreground/40 hover:text-foreground"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Product grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product, index) => (
            <div
              key={product.name}
              className={`group flex flex-col border border-foreground/10 rounded-2xl overflow-hidden hover:border-foreground/30 transition-all duration-500 ${
                isVisible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-8"
              }`}
              style={{ transitionDelay: `${index * 80}ms` }}
            >
              <div className="relative aspect-square overflow-hidden bg-foreground/[0.03]">
                <img
                  src={product.image || "/placeholder.svg"}
                  alt={product.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>

              <div className="flex flex-col flex-1 p-6">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="text-xs font-mono text-muted-foreground uppercase tracking-wide">
                    {product.store}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Star className="w-3.5 h-3.5 fill-foreground/70 text-foreground/70" />
                    {product.rating.toFixed(1)}
                  </span>
                </div>

                <h3 className="text-lg font-medium mb-4 text-pretty">
                  {product.name}
                </h3>

                <div className="mt-auto flex items-center justify-between gap-4">
                  <span className="text-xl font-display">${product.price}</span>
                  <Button
                    size="sm"
                    className="bg-foreground hover:bg-foreground/90 text-background rounded-full px-5"
                  >
                    Add to cart
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
