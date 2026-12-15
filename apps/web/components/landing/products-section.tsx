"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/marketplace/product-grid";
import { useInView } from "@/hooks/use-in-view";
import type { MarketplaceTopProducts } from "@/lib/marketplace-types";

const ALL_CATEGORY = "__all";

export function ProductsSection({
  data,
}: {
  data: MarketplaceTopProducts | null;
}) {
  const { ref: sectionRef, isInView: isVisible } = useInView<HTMLElement>({
    threshold: 0.1,
  });
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORY);

  const categories = data?.categories ?? [];
  const groups =
    activeCategory === ALL_CATEGORY
      ? (data?.groups ?? [])
      : (data?.byCategory[activeCategory] ?? []);
  const visibleGroups =
    groups.length >= 6
      ? groups
      : groups.length >= 3
        ? groups.slice(0, 3)
        : groups;

  return (
    <section
      id="products"
      ref={sectionRef}
      className="relative py-24 lg:py-32 overflow-hidden"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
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
              What shoppers are
              <br />
              <span className="text-muted-foreground">loving right now.</span>
            </h2>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Ranked by recent paid orders across independent Marketly stores.
              No sponsorships, just products people keep coming back for.
            </p>
          </div>

          <Button
            size="lg"
            variant="outline"
            className="h-12 px-6 rounded-full border-foreground/20 hover:bg-foreground/5 group shrink-0 self-start"
            asChild
          >
            <Link href="/marketplace">
              Shop all products
              <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>

        {categories.length > 0 && (
          <div
            className={`flex flex-wrap gap-3 mb-10 transition-all duration-700 delay-100 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
          >
            {[{ name: "All", slug: ALL_CATEGORY }, ...categories].map(
              (category) => (
                <button
                  key={category.slug}
                  onClick={() => setActiveCategory(category.slug)}
                  className={`px-5 py-2 rounded-full text-sm font-medium border transition-all duration-300 ${
                    activeCategory === category.slug
                      ? "bg-foreground text-background border-foreground"
                      : "border-foreground/15 text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                  }`}
                >
                  {category.name}
                </button>
              ),
            )}
          </div>
        )}

        {visibleGroups.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {visibleGroups.map((group, index) => (
              <div
                key={group.groupId}
                className={`grid transition-all duration-700 ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-8"
                }`}
                style={{ transitionDelay: `${index * 60}ms` }}
              >
                <ProductCard group={group} index={index} />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-5 py-20 text-center border border-dashed border-foreground/15 rounded-2xl">
            <PackageOpen className="w-8 h-8 text-muted-foreground" />
            <div>
              <p className="text-lg font-medium mb-1">
                Fresh finds are on the way.
              </p>
              <p className="text-sm text-muted-foreground max-w-md">
                Our sellers are stocking their shelves. Browse the full
                marketplace to see everything available now.
              </p>
            </div>
            <Button variant="outline" className="rounded-full" asChild>
              <Link href="/marketplace">
                Browse the marketplace
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
