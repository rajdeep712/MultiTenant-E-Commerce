"use client";

import { useRef } from "react";
import {
  Monitor,
  Shirt,
  Home,
  BookOpen,
  Dumbbell,
  Sparkles,
  Gamepad2,
  Watch,
} from "lucide-react";

const categories = [
  { name: "All", icon: Sparkles },
  { name: "Electronics", icon: Monitor },
  { name: "Fashion", icon: Shirt },
  { name: "Home", icon: Home },
  { name: "Books", icon: BookOpen },
  { name: "Sports", icon: Dumbbell },
  { name: "Beauty", icon: Sparkles },
  { name: "Gaming", icon: Gamepad2 },
  { name: "Accessories", icon: Watch },
];

interface Props {
  active: string;
  onChange: (category: string) => void;
}

export function MarketplaceCategories({ active, onChange }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <section className="py-4 border-b border-foreground/10">
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scrollbar-none pb-2 -mx-2 px-2"
        style={{ scrollBehavior: "smooth" }}
      >
        {categories.map((cat) => {
          const isActive = active === cat.name;
          const Icon = cat.icon;
          return (
            <button
              key={cat.name}
              onClick={() => onChange(cat.name)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border whitespace-nowrap shrink-0 transition-all duration-300 ${
                isActive
                  ? "bg-foreground text-background border-foreground"
                  : "border-foreground/10 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              {cat.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
