import {
  Monitor,
  Smartphone,
  Laptop,
  Tv,
  Tablet,
  Wind,
  Speaker,
  Headphones,
  Camera,
  Watch,
  Shirt,
  Gem,
  Backpack,
  Dumbbell,
  BookOpen,
  Apple,
  Heart,
  Car,
  Briefcase,
  Dog,
  Baby,
  Music,
  Palette,
  Flower2,
  Code,
  Pencil,
  Wrench,
  Sofa,
  Gamepad2,
  Trophy,
  Plug,
  Sparkles,
  House,
  Package,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { prettifySlug, toHttps } from "@/lib/format";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  electronics: Monitor,
  appliances: Plug,
  "mens-fashion": Shirt,
  "womens-fashion": Shirt,
  beauty: Gem,
  home: House,
  "toys-baby-care": Gamepad2,
  "auto-accessories": Car,
  "sports-fitness": Dumbbell,
  furniture: Sofa,
  books: BookOpen,
  computers: Laptop,
  laptops: Laptop,
  "phones-accessories": Smartphone,
  mobiles: Smartphone,
  "mobile-phones": Smartphone,
  "mobile-accessories": Smartphone,
  cameras: Camera,
  fashion: Shirt,
  "mens-clothing": Shirt,
  "womens-clothing": Shirt,
  "bags-luggage": Backpack,
  "bags-and-luggage": Backpack,
  food: Apple,
  health: Heart,
  sports: Dumbbell,
  "books-and-stationery": BookOpen,
  stationery: Pencil,
  office: Briefcase,
  jewelry: Gem,
  jewellery: Gem,
  "home-kitchen": Sofa,
  toys: Gamepad2,
  automotive: Car,
  "pet-supplies": Dog,
  baby: Baby,
  music: Music,
  "arts-crafts": Palette,
  garden: Flower2,
  software: Code,
  "tools-hardware": Wrench,
  televisions: Tv,
  "air-conditioners": Wind,
  audio: Speaker,
  speakers: Speaker,
  "audio-devices": Headphones,
  "home-audio": Speaker,
  "headphones-and-earphones": Headphones,
  watches: Watch,
  wearables: Watch,
  "smart-watches": Watch,
  tablets: Tablet,
  gaming: Gamepad2,
  "smart-home": House,
  "computer-accessories": Laptop,
  "computer-components": Laptop,
  "storage-devices": Laptop,
  networking: Monitor,
  "beauty-tools": Sparkles,
};

export function categoryIcon(slug?: string | null): LucideIcon {
  if (slug && CATEGORY_ICONS[slug]) return CATEGORY_ICONS[slug];
  return Package;
}

// A distinct gradient per store category so a missing banner still looks
// intentional and unique to the store's category.
const THEMES: Record<string, { from: string; to: string }> = {
  electronics: { from: "#1e3a8a", to: "#38bdf8" },
  appliances: { from: "#164e63", to: "#67e8f9" },
  "mens-fashion": { from: "#1e3a8a", to: "#60a5fa" },
  "womens-fashion": { from: "#9d174d", to: "#fb7185" },
  beauty: { from: "#86198f", to: "#e879f9" },
  home: { from: "#78350f", to: "#f59e0b" },
  "toys-baby-care": { from: "#a16207", to: "#facc15" },
  "auto-accessories": { from: "#18181b", to: "#52525b" },
  "sports-fitness": { from: "#9a3412", to: "#fb923c" },
  furniture: { from: "#44403c", to: "#a8a29e" },
  books: { from: "#4c1d95", to: "#a78bfa" },
  computers: { from: "#0f172a", to: "#64748b" },
  "phones-accessories": { from: "#0e7490", to: "#22d3ee" },
  cameras: { from: "#1f2937", to: "#9ca3af" },
  fashion: { from: "#9d174d", to: "#fb7185" },
  "bags-luggage": { from: "#92400e", to: "#fbbf24" },
  food: { from: "#065f46", to: "#34d399" },
  health: { from: "#0f766e", to: "#2dd4bf" },
  sports: { from: "#9a3412", to: "#fb923c" },
  stationery: { from: "#075985", to: "#7dd3fc" },
  office: { from: "#334155", to: "#94a3b8" },
  "home-kitchen": { from: "#78350f", to: "#f59e0b" },
  jewelry: { from: "#831843", to: "#f472b6" },
  toys: { from: "#a16207", to: "#facc15" },
  automotive: { from: "#18181b", to: "#52525b" },
  "pet-supplies": { from: "#3f6212", to: "#a3e635" },
  baby: { from: "#be185d", to: "#f9a8d4" },
  music: { from: "#581c87", to: "#c084fc" },
  "arts-crafts": { from: "#c2410c", to: "#fdba74" },
  garden: { from: "#14532d", to: "#4ade80" },
  software: { from: "#1e40af", to: "#60a5fa" },
  "tools-hardware": { from: "#7c2d12", to: "#fb923c" },
  televisions: { from: "#312e81", to: "#818cf8" },
};

const FALLBACK: [string, string][] = [
  ["#1e293b", "#475569"],
  ["#312e81", "#4f46e5"],
  ["#701a75", "#c026d3"],
  ["#7c2d12", "#ea580c"],
  ["#064e3b", "#059669"],
  ["#0c4a6e", "#0284c7"],
  ["#422006", "#ca8a04"],
  ["#3f3f46", "#71717a"],
];

const hashString = (value: string): number => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
};

export function getCategoryTheme(slug?: string | null) {
  const key = (slug ?? "").trim();
  const theme = THEMES[key];
  const fallback = FALLBACK[hashString(key) % FALLBACK.length];
  return {
    from: theme?.from ?? fallback[0],
    to: theme?.to ?? fallback[1],
    icon: categoryIcon(key),
    label: key ? prettifySlug(key) : "Marketly Store",
  };
}

interface StoreBannerProps {
  banner?: string | null;
  category?: string | null;
  className?: string;
}

/**
 * Renders a store's banner image, or a unique category-themed placeholder
 * banner when the store has none.
 */
export function StoreBanner({ banner, category, className }: StoreBannerProps) {
  const src = toHttps(banner);

  if (src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        className={cn("w-full h-full object-cover", className)}
      />
    );
  }

  const theme = getCategoryTheme(category);
  const Icon = theme.icon;

  return (
    <div
      aria-hidden
      className={cn("relative w-full h-full overflow-hidden", className)}
      style={{
        backgroundImage: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
      }}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.6) 1px, transparent 0)",
          backgroundSize: "14px 14px",
        }}
      />
      <div className="absolute -right-6 -top-8 w-32 h-32 rounded-full bg-white/15 blur-2xl" />
      <Icon
        className="absolute right-3 bottom-3 w-9 h-9 text-white/30"
        strokeWidth={1.5}
      />
      <span className="absolute left-3 bottom-3 text-[10px] font-mono uppercase tracking-[0.2em] text-white/70">
        {theme.label}
      </span>
    </div>
  );
}
