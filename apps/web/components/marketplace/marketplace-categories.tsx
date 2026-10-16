"use client";

import { useRef } from "react";
import { Sparkles } from "lucide-react";
import { categoryIcon } from "./store-banner";
import type { MarketplaceCategory } from "@/lib/marketplace-types";

interface Props {
  categories: MarketplaceCategory[];
  active: string | null;
  onChange: (slug: string | null) => void;
}

export function MarketplaceCategories({ categories, active, onChange }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <section className="py-4 border-b border-foreground/10">
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scrollbar-none pb-2 -mx-2 px-2"
        style={{ scrollBehavior: "smooth" }}
      >
        <button
          onClick={() => onChange(null)}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border whitespace-nowrap shrink-0 transition-all duration-300 ${
            active === null
              ? "bg-foreground text-background border-foreground"
              : "border-foreground/10 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          All
        </button>

        {categories.map((category) => {
          const isActive = active === category.slug;
          const Icon = categoryIcon(category.slug);
          return (
            <button
              key={category.slug}
              onClick={() => onChange(category.slug)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border whitespace-nowrap shrink-0 transition-all duration-300 ${
                isActive
                  ? "bg-foreground text-background border-foreground"
                  : "border-foreground/10 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              {category.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}