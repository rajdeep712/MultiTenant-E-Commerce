"use client";

import { useState } from "react";
import { ChevronDown, Check } from "lucide-react";

interface Filters {
  priceRange: [number, number];
  rating: number;
  discount: boolean;
  verified: boolean;
  brands: string[];
}

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

const brands = [
  "Aurora Goods",
  "Webb & Co.",
  "Nova Threads",
  "Beacon Ceramics",
  "Atlas Supply",
  "Vertex Vintage",
];

const ratingOptions = [4, 3, 2, 1];

function FilterSection({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-foreground/10 pb-5 mb-5 last:border-0 last:mb-0 last:pb-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full text-left"
      >
        <span className="text-sm font-medium">{title}</span>
        <ChevronDown
          className={`w-4 h-4 text-muted-foreground transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ${
          open ? "max-h-96 opacity-100 mt-4" : "max-h-0 opacity-0 mt-0"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function MarketplaceFilters({ filters, onChange }: Props) {
  const updateFilters = (patch: Partial<Filters>) => {
    onChange({ ...filters, ...patch });
  };

  return (
    <div>
      {/* Price Range */}
      <FilterSection title="Price Range">
        <div className="space-y-3">
          <input
            type="range"
            min={0}
            max={500}
            value={filters.priceRange[1]}
            onChange={(e) =>
              updateFilters({ priceRange: [0, Number(e.target.value)] })
            }
            className="w-full accent-foreground h-1 bg-foreground/10 rounded-full appearance-none cursor-pointer"
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>${filters.priceRange[0]}</span>
            <span>${filters.priceRange[1]}</span>
          </div>
        </div>
      </FilterSection>

      {/* Rating */}
      <FilterSection title="Rating">
        <div className="space-y-2">
          {ratingOptions.map((r) => (
            <label
              key={r}
              className="flex items-center gap-3 cursor-pointer group"
            >
              <div
                className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                  filters.rating === r
                    ? "bg-foreground border-foreground"
                    : "border-foreground/20 group-hover:border-foreground/40"
                }`}
              >
                {filters.rating === r && (
                  <Check className="w-3 h-3 text-background" />
                )}
              </div>
              <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                {r}+ Stars
              </span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Brands */}
      <FilterSection title="Brand">
        <div className="space-y-2">
          {brands.map((brand) => {
            const isSelected = filters.brands.includes(brand);
            return (
              <label
                key={brand}
                className="flex items-center gap-3 cursor-pointer group"
              >
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                    isSelected
                      ? "bg-foreground border-foreground"
                      : "border-foreground/20 group-hover:border-foreground/40"
                  }`}
                  onClick={() => {
                    const next = isSelected
                      ? filters.brands.filter((b) => b !== brand)
                      : [...filters.brands, brand];
                    updateFilters({ brands: next });
                  }}
                >
                  {isSelected && <Check className="w-3 h-3 text-background" />}
                </div>
                <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                  {brand}
                </span>
              </label>
            );
          })}
        </div>
      </FilterSection>

      {/* Verified Sellers */}
      <FilterSection title="Verified Sellers" defaultOpen={false}>
        <label className="flex items-center gap-3 cursor-pointer group">
          <div
            className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
              filters.verified
                ? "bg-foreground border-foreground"
                : "border-foreground/20 group-hover:border-foreground/40"
            }`}
            onClick={() => updateFilters({ verified: !filters.verified })}
          >
            {filters.verified && <Check className="w-3 h-3 text-background" />}
          </div>
          <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
            Only verified sellers
          </span>
        </label>
      </FilterSection>

      {/* Discount */}
      <FilterSection title="Discount" defaultOpen={false}>
        <label className="flex items-center gap-3 cursor-pointer group">
          <div
            className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
              filters.discount
                ? "bg-foreground border-foreground"
                : "border-foreground/20 group-hover:border-foreground/40"
            }`}
            onClick={() => updateFilters({ discount: !filters.discount })}
          >
            {filters.discount && <Check className="w-3 h-3 text-background" />}
          </div>
          <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
            On sale only
          </span>
        </label>
      </FilterSection>
    </div>
  );
}
