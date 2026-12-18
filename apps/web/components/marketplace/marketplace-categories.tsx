"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { categoryIcon } from "./store-banner";
import type { MarketplaceCategory } from "@/lib/marketplace-types";

interface Props {
  categories: MarketplaceCategory[];
}

export function MarketplaceCategories({ categories }: Props) {
  return (
    <section className="py-4 border-b border-foreground/10">
      <div
        className="flex gap-3 overflow-x-auto scrollbar-none pb-2 -mx-2 px-2"
        style={{ scrollBehavior: "smooth" }}
      >
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border whitespace-nowrap shrink-0 transition-all duration-300 bg-foreground text-background border-foreground"
        >
          <Sparkles className="w-4 h-4" />
          All
        </Link>

        {categories.map((category) => {
          const Icon = categoryIcon(category.slug);
          return (
            <Link
              key={category.slug}
              href={`/search?category=${encodeURIComponent(category.slug)}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border whitespace-nowrap shrink-0 transition-all duration-300 border-foreground/10 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
            >
              <Icon className="w-4 h-4" />
              {category.name}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
