"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import type { MarketplaceQuery } from "@/lib/marketplace-query";
import { formatINR } from "@/lib/format";

interface Props {
  query: MarketplaceQuery;
  brands: { name: string; count: number }[];
  priceBounds: { min: number; max: number };
  onChange: (patch: Partial<MarketplaceQuery>) => void;
}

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

export function MarketplaceFilters({
  query,
  brands,
  priceBounds,
  onChange,
}: Props) {
  const hasProducts = priceBounds.max > priceBounds.min;

  const [price, setPrice] = useState<[number, number]>([
    query.minPrice ?? priceBounds.min,
    query.maxPrice ?? priceBounds.max,
  ]);

  useEffect(() => {
    setPrice([
      query.minPrice ?? priceBounds.min,
      query.maxPrice ?? priceBounds.max,
    ]);
  }, [
    query.minPrice,
    query.maxPrice,
    priceBounds.min,
    priceBounds.max,
  ]);

  const clamp = (value: number) =>
    Math.max(priceBounds.min, Math.min(priceBounds.max, value));

  const commitPrice = (value: [number, number]) => {
    const [low, high] = value;
    onChange({
      minPrice: low > priceBounds.min ? clamp(low) : null,
      maxPrice: high < priceBounds.max ? clamp(high) : null,
    });
  };

  const toggleRating = (rating: number) => {
    onChange({ rating: query.rating === rating ? null : rating });
  };

  const toggleBrand = (brand: string) => {
    const selected = query.brands.includes(brand);
    onChange({
      brands: selected
        ? query.brands.filter((b) => b !== brand)
        : [...query.brands, brand],
    });
  };

  return (
    <div>
      {/* Price Range */}
      <FilterSection title="Price Range">
        <div className="space-y-3">
          <Slider
            min={priceBounds.min}
            max={priceBounds.max}
            step={500}
            value={price}
            disabled={!hasProducts}
            onValueChange={(value) =>
              setPrice([value[0] ?? priceBounds.min, value[1] ?? priceBounds.max])
            }
            onValueCommit={(value) => commitPrice([value[0], value[1]])}
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{formatINR(price[0] ?? priceBounds.min)}</span>
            <span>{formatINR(price[1] ?? priceBounds.max)}</span>
          </div>
        </div>
      </FilterSection>

      {/* Rating */}
      <FilterSection title="Rating">
        <div className="space-y-2">
          {ratingOptions.map((rating) => (
            <label
              key={rating}
              className="flex items-center gap-3 cursor-pointer group"
            >
              <div
                className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                  query.rating === rating
                    ? "bg-foreground border-foreground"
                    : "border-foreground/20 group-hover:border-foreground/40"
                }`}
                onClick={() => toggleRating(rating)}
              >
                {query.rating === rating && (
                  <Check className="w-3 h-3 text-background" />
                )}
              </div>
              <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                {rating}+ Stars
              </span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Brands */}
      <FilterSection title="Brand">
        {brands.length === 0 ? (
          <p className="text-xs text-muted-foreground">No brands available.</p>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {brands.map((brand) => {
              const isSelected = query.brands.includes(brand.name);
              return (
                <label
                  key={brand.name}
                  className="flex items-center gap-3 cursor-pointer group"
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                      isSelected
                        ? "bg-foreground border-foreground"
                        : "border-foreground/20 group-hover:border-foreground/40"
                    }`}
                    onClick={() => toggleBrand(brand.name)}
                  >
                    {isSelected && (
                      <Check className="w-3 h-3 text-background" />
                    )}
                  </div>
                  <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors truncate">
                    {brand.name}
                    <span className="text-xs text-foreground/30 ml-1.5">
                      {brand.count}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </FilterSection>

      {/* Verified Sellers */}
      <FilterSection title="Verified Sellers" defaultOpen={false}>
        <label className="flex items-center gap-3 cursor-pointer group">
          <div
            className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
              query.verified
                ? "bg-foreground border-foreground"
                : "border-foreground/20 group-hover:border-foreground/40"
            }`}
            onClick={() => onChange({ verified: !query.verified })}
          >
            {query.verified && <Check className="w-3 h-3 text-background" />}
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
              query.sale
                ? "bg-foreground border-foreground"
                : "border-foreground/20 group-hover:border-foreground/40"
            }`}
            onClick={() => onChange({ sale: !query.sale })}
          >
            {query.sale && <Check className="w-3 h-3 text-background" />}
          </div>
          <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
            On sale only
          </span>
        </label>
      </FilterSection>
    </div>
  );
}