"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { trackCategoryClick } from "@/lib/category-track";
import { cn } from "@/lib/utils";
import type { MarketplaceQuery } from "@/lib/marketplace-query";
import type { MarketplaceCategoryNavigation } from "@/lib/marketplace-types";
import { formatINR } from "@/lib/format";

export type MarketplaceFilterQuery = Omit<MarketplaceQuery, "sort">;

interface Props {
  query: MarketplaceFilterQuery;
  categories: { slug: string; name: string; count: number }[];
  categoryNavigation: MarketplaceCategoryNavigation | null;
  brands: { name: string; count: number }[];
  priceBounds: { min: number; max: number };
  onChange: (patch: Partial<MarketplaceFilterQuery>) => void;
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
        className={`transition-all duration-300 ${
          open
            ? "max-h-96 opacity-100 mt-4 overflow-visible"
            : "max-h-0 opacity-0 mt-0 overflow-hidden pointer-events-none"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function MarketplaceFilters({
  query,
  categories,
  categoryNavigation,
  brands,
  priceBounds,
  onChange,
}: Props) {
  const parents = categoryNavigation?.parents ?? [];
  const facetCounts = useMemo(
    () => new Map(categories.map((category) => [category.slug, category.count])),
    [categories],
  );
  const [expandedParents, setExpandedParents] = useState<Set<string>>(
    () => new Set(),
  );

  const selectedParentSlug = useMemo(() => {
    if (!query.category || parents.length === 0) return null;
    if (parents.some((parent) => parent.slug === query.category)) {
      return query.category;
    }
    return (
      parents.find((parent) =>
        parent.leaves.some((leaf) => leaf.slug === query.category),
      )?.slug ?? null
    );
  }, [parents, query.category]);

  useEffect(() => {
    if (!selectedParentSlug) return;
    setExpandedParents((current) => {
      if (current.has(selectedParentSlug)) return current;
      const next = new Set(current);
      next.add(selectedParentSlug);
      return next;
    });
  }, [selectedParentSlug]);

  const toggleParent = (slug: string) => {
    setExpandedParents((current) => {
      const next = new Set(current);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const categoryLabel = (slug: string): string => {
    const parent = parents.find((item) => item.slug === slug);
    if (parent) return parent.name;
    for (const item of parents) {
      const leaf = item.leaves.find((entry) => entry.slug === slug);
      if (leaf) return leaf.name;
    }
    return (
      categories.find((category) => category.slug === slug)?.name ?? slug
    );
  };

  const hasProducts = priceBounds.max > priceBounds.min;
  const hasActiveFilters = Boolean(
    query.category ||
      query.brands.length > 0 ||
      query.minPrice != null ||
      query.maxPrice != null ||
      query.rating != null ||
      query.sale ||
      query.verified,
  );

  const [price, setPrice] = useState<[number, number]>([
    query.minPrice ?? priceBounds.min,
    query.maxPrice ?? priceBounds.max,
  ]);

  useEffect(() => {
    const clampToBounds = (value: number) =>
      Math.max(priceBounds.min, Math.min(priceBounds.max, value));
    setPrice([
      clampToBounds(query.minPrice ?? priceBounds.min),
      clampToBounds(query.maxPrice ?? priceBounds.max),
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

  const clearAllFilters = () => {
    onChange({
      category: null,
      brands: [],
      minPrice: null,
      maxPrice: null,
      rating: null,
      sale: false,
      verified: false,
    });
  };

  const activeFilters: {
    key: string;
    label: string;
    onRemove: () => void;
  }[] = [];

  if (query.category) {
    activeFilters.push({
      key: `category:${query.category}`,
      label: categoryLabel(query.category),
      onRemove: () => onChange({ category: null }),
    });
  }

  for (const brand of query.brands) {
    activeFilters.push({
      key: `brand:${brand}`,
      label: brand,
      onRemove: () =>
        onChange({
          brands: query.brands.filter((item) => item !== brand),
        }),
    });
  }

  if (query.rating != null) {
    activeFilters.push({
      key: `rating:${query.rating}`,
      label: `${query.rating}+ Stars`,
      onRemove: () => onChange({ rating: null }),
    });
  }

  if (query.verified) {
    activeFilters.push({
      key: "verified",
      label: "Verified sellers",
      onRemove: () => onChange({ verified: false }),
    });
  }

  if (query.sale) {
    activeFilters.push({
      key: "sale",
      label: "On sale",
      onRemove: () => onChange({ sale: false }),
    });
  }

  return (
    <div>
      {hasActiveFilters && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {activeFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={filter.onRemove}
                aria-label={`Remove ${filter.label} filter`}
                title={`Remove ${filter.label} filter`}
                className="group relative inline-flex cursor-pointer items-center overflow-hidden rounded-md border border-white/50 bg-white/35 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-[0_2px_10px_rgba(0,0,0,0.06)] backdrop-blur-md transition-all hover:border-foreground/25 hover:bg-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/75 via-white/40 to-white/10 backdrop-blur-md"
                />
                <span className="relative">
                  {filter.label}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-foreground/55"
                  />
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={clearAllFilters}
            className="shrink-0 text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Category */}
      <FilterSection title="Category">
        {parents.length > 0 ? (
          <div
            data-lenis-prevent
            className="max-h-80 space-y-1 overflow-y-auto overscroll-contain pr-2"
          >
            {parents.map((parent) => {
              const isParentSelected = query.category === parent.slug;
              const isExpanded = expandedParents.has(parent.slug);
              const parentCount = parent.leaves.reduce(
                (sum, leaf) => sum + (facetCounts.get(leaf.slug) ?? 0),
                0,
              );
              return (
                <div key={parent.slug}>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          category: isParentSelected ? null : parent.slug,
                        })
                      }
                      aria-pressed={isParentSelected}
                      className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-1.5 text-left"
                    >
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-all",
                          isParentSelected
                            ? "border-foreground bg-foreground"
                            : "border-foreground/20 group-hover:border-foreground/40",
                        )}
                      >
                        {isParentSelected && (
                          <Check className="h-3 w-3 text-background" />
                        )}
                      </span>
                      <span className="min-w-0 truncate text-sm text-muted-foreground transition-colors group-hover:text-foreground">
                        {parent.name}
                        {parentCount > 0 && (
                          <span className="ml-1.5 text-xs text-foreground/30">
                            {parentCount}
                          </span>
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleParent(parent.slug)}
                      aria-expanded={isExpanded}
                      aria-label={`${isExpanded ? "Collapse" : "Expand"} ${parent.name} subcategories`}
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
                    >
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-200",
                          isExpanded && "rotate-180",
                        )}
                      />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mb-2 ml-[7px] space-y-1 border-l border-foreground/10 pl-4">
                      {parent.leaves.map((leaf) => {
                        const isSelected = query.category === leaf.slug;
                        const count = facetCounts.get(leaf.slug) ?? 0;
                        return (
                          <button
                            key={leaf.slug}
                            type="button"
                            onClick={() => {
                              trackCategoryClick(leaf.slug);
                              onChange({
                                category: isSelected ? null : leaf.slug,
                              });
                            }}
                            aria-pressed={isSelected}
                            className="group flex w-full cursor-pointer items-center gap-2.5 py-1 text-left"
                          >
                            <span
                              className={cn(
                                "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition-all",
                                isSelected
                                  ? "border-foreground bg-foreground"
                                  : "border-foreground/20 group-hover:border-foreground/40",
                              )}
                            >
                              {isSelected && (
                                <Check className="h-2.5 w-2.5 text-background" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground transition-colors group-hover:text-foreground">
                              {leaf.name}
                            </span>
                            {count > 0 && (
                              <span className="shrink-0 text-[11px] text-foreground/30">
                                {count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : categories.length > 0 ? (
          <div
            data-lenis-prevent
            className="space-y-2 max-h-56 overflow-y-auto overscroll-contain pr-2"
          >
            {categories.map((category) => {
              const isSelected = query.category === category.slug;
              return (
                <label
                  key={category.slug}
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() =>
                    onChange({
                      category: isSelected ? null : category.slug,
                    })
                  }
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                      isSelected
                        ? "bg-foreground border-foreground"
                        : "border-foreground/20 group-hover:border-foreground/40"
                    }`}
                  >
                    {isSelected && (
                      <Check className="w-3 h-3 text-background" />
                    )}
                  </div>
                  <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors truncate">
                    {category.name}
                    <span className="text-xs text-foreground/30 ml-1.5">
                      {category.count}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            No categories available.
          </p>
        )}
      </FilterSection>

      {/* Price Range */}
      <FilterSection title="Price Range">
        <div className="space-y-3">
          <div className="px-7 pt-7 pb-7">
            <Slider
              min={priceBounds.min}
              max={priceBounds.max}
              step={1}
              value={price}
              disabled={!hasProducts}
              thumbLabels={[formatINR(price[0]), formatINR(price[1])]}
              thumbLabelPlacement={["top", "bottom"]}
              onValueChange={(value) =>
                setPrice([
                  value[0] ?? priceBounds.min,
                  value[1] ?? priceBounds.max,
                ])
              }
              onValueCommit={(value) =>
                commitPrice([
                  value[0] ?? priceBounds.min,
                  value[1] ?? priceBounds.max,
                ])
              }
            />
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{formatINR(priceBounds.min)}</span>
            <span>{formatINR(priceBounds.max)}</span>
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
              onClick={() => toggleRating(rating)}
            >
              <div
                className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                  query.rating === rating
                    ? "bg-foreground border-foreground"
                    : "border-foreground/20 group-hover:border-foreground/40"
                }`}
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
          <div
            data-lenis-prevent
            className="space-y-2 max-h-56 overflow-y-auto overscroll-contain pr-2"
          >
            {brands.map((brand) => {
              const isSelected = query.brands.includes(brand.name);
              return (
                <label
                  key={brand.name}
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() => toggleBrand(brand.name)}
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                      isSelected
                        ? "bg-foreground border-foreground"
                        : "border-foreground/20 group-hover:border-foreground/40"
                    }`}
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
        <label
          className="flex items-center gap-3 cursor-pointer group"
          onClick={() => onChange({ verified: !query.verified })}
        >
          <div
            className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
              query.verified
                ? "bg-foreground border-foreground"
                : "border-foreground/20 group-hover:border-foreground/40"
            }`}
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
        <label
          className="flex items-center gap-3 cursor-pointer group"
          onClick={() => onChange({ sale: !query.sale })}
        >
          <div
            className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
              query.sale
                ? "bg-foreground border-foreground"
                : "border-foreground/20 group-hover:border-foreground/40"
            }`}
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