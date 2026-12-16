"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  FolderTree,
  Loader2,
  Package,
  Search,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import { formatCurrency, formatNumber } from "@/lib/format";
import type {
  CouponTargetCategory,
  CouponTargetVariant,
} from "@/lib/dashboard-types";

const TARGET_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_RENDERED_TARGETS = 100;
const targetCache = new Map<
  string,
  { data: unknown[]; expiresAt: number }
>();

const targetCacheKey = (
  kind: "categories" | "variants",
  storeId: string,
) => `${kind}:${storeId}`;

const readTargetCache = <T,>(
  kind: "categories" | "variants",
  storeId: string,
): T[] | null => {
  const key = targetCacheKey(kind, storeId);
  const entry = targetCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    targetCache.delete(key);
    return null;
  }
  return entry.data as T[];
};

const writeTargetCache = (
  kind: "categories" | "variants",
  storeId: string,
  data: unknown[],
) => {
  targetCache.set(targetCacheKey(kind, storeId), {
    data,
    expiresAt: Date.now() + TARGET_CACHE_TTL_MS,
  });
  if (targetCache.size > 100) {
    const now = Date.now();
    for (const [key, entry] of targetCache) {
      if (entry.expiresAt <= now) targetCache.delete(key);
    }
  }
};

const categoryLabel = (category: CouponTargetCategory) =>
  category.parentName
    ? `${category.parentName} / ${category.name}`
    : category.name;

interface CategoryPickerProps {
  selected: CouponTargetCategory[];
  onChange: (selected: CouponTargetCategory[]) => void;
}

export function CouponCategoryPicker({
  selected,
  onChange,
}: CategoryPickerProps) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [search, setSearch] = useState("");
  const cachedOptions = activeStore
    ? readTargetCache<CouponTargetCategory>("categories", activeStore)
    : null;
  const [options, setOptions] = useState<CouponTargetCategory[]>(
    cachedOptions ?? [],
  );
  const [loading, setLoading] = useState(!cachedOptions);
  const [error, setError] = useState(false);
  const selectedIds = new Set(selected.map((category) => category.id));
  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return options;
    return options.filter(
      (category) =>
        category.name.toLowerCase().includes(query) ||
        (category.parentName ?? "").toLowerCase().includes(query),
    );
  }, [options, search]);
  const visibleOptions = filteredOptions.slice(0, MAX_RENDERED_TARGETS);

  useEffect(() => {
    if (!activeStore) return;

    const cached = readTargetCache<CouponTargetCategory>(
      "categories",
      activeStore,
    );
    if (cached) {
      setOptions(cached);
      setLoading(false);
      setError(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(false);

    api
      .get("/dashboard/coupons/targets/categories")
      .then((res) => {
        if (!active) return;
        const next = res.data.data as CouponTargetCategory[];
        writeTargetCache("categories", activeStore, next);
        setOptions(next);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeStore]);

  const toggle = (category: CouponTargetCategory) => {
    if (selectedIds.has(category.id)) {
      onChange(selected.filter((item) => item.id !== category.id));
      return;
    }
    if (selected.length >= 50) return;
    onChange([...selected, category]);
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search categories..."
          className="pl-8 text-xs"
        />
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((category) => (
            <span
              key={category.id}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-1 text-[11px] text-foreground"
            >
              {categoryLabel(category)}
              <button
                type="button"
                onClick={() => toggle(category)}
                className="text-muted-foreground hover:text-foreground"
                aria-label={`Remove ${categoryLabel(category)}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="max-h-56 overflow-y-auto rounded-lg border border-border">
        {loading ? (
          <div className="flex items-center gap-2 p-3 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading categories...
          </div>
        ) : error ? (
          <p className="p-3 text-xs text-muted-foreground">
            Could not load categories.
          </p>
        ) : filteredOptions.length === 0 ? (
          <p className="p-3 text-xs text-muted-foreground">
            {search.trim()
              ? "No categories match this search."
              : "No categories found for this store."}
          </p>
        ) : (
          <>
            {visibleOptions.map((category) => {
              const isSelected = selectedIds.has(category.id);
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => toggle(category)}
                  className="flex w-full items-center gap-2.5 border-b border-border/50 px-3 py-2 text-left last:border-0 hover:bg-muted/40"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-muted">
                    <FolderTree className="h-3.5 w-3.5 text-muted-foreground" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-foreground">
                      {category.name}
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
                      {category.parentName
                        ? `Under ${category.parentName}`
                        : category.type === "GROUP"
                          ? "Category group"
                          : "Category"}
                    </span>
                  </span>
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
            {filteredOptions.length > visibleOptions.length && (
              <p className="border-t border-border px-3 py-2 text-[10px] text-muted-foreground">
                Showing the first {MAX_RENDERED_TARGETS} matches. Refine your
                search to see more.
              </p>
            )}
          </>
        )}
      </div>
      <p className="text-[10px] text-muted-foreground">
        Selecting a category applies the coupon to every product in it.
      </p>
    </div>
  );
}

interface VariantPickerProps {
  selected: CouponTargetVariant[];
  onChange: (selected: CouponTargetVariant[]) => void;
}

export function CouponVariantPicker({
  selected,
  onChange,
}: VariantPickerProps) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [search, setSearch] = useState("");
  const cachedOptions = activeStore
    ? readTargetCache<CouponTargetVariant>("variants", activeStore)
    : null;
  const [options, setOptions] = useState<CouponTargetVariant[]>(
    cachedOptions ?? [],
  );
  const [loading, setLoading] = useState(!cachedOptions);
  const [error, setError] = useState(false);
  const selectedIds = new Set(selected.map((variant) => variant.id));
  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return options;
    return options.filter(
      (variant) =>
        variant.productTitle.toLowerCase().includes(query) ||
        variant.name.toLowerCase().includes(query) ||
        variant.sku.toLowerCase().includes(query),
    );
  }, [options, search]);
  const visibleOptions = filteredOptions.slice(0, MAX_RENDERED_TARGETS);

  useEffect(() => {
    if (!activeStore) return;

    const cached = readTargetCache<CouponTargetVariant>("variants", activeStore);
    if (cached) {
      setOptions(cached);
      setLoading(false);
      setError(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(false);

    api
      .get("/dashboard/coupons/targets/variants")
      .then((res) => {
        if (!active) return;
        const next = res.data.data as CouponTargetVariant[];
        writeTargetCache("variants", activeStore, next);
        setOptions(next);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeStore]);

  const toggle = (variant: CouponTargetVariant) => {
    if (selectedIds.has(variant.id)) {
      onChange(selected.filter((item) => item.id !== variant.id));
      return;
    }
    if (selected.length >= 100) return;
    onChange([...selected, variant]);
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by product name or SKU..."
          className="pl-8 text-xs"
        />
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((variant) => (
            <span
              key={variant.id}
              className="inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-muted px-2 py-1 text-[11px] text-foreground"
            >
              <span className="truncate">
                {variant.productTitle} - {variant.sku}
              </span>
              <button
                type="button"
                onClick={() => toggle(variant)}
                className="text-muted-foreground hover:text-foreground"
                aria-label={`Remove ${variant.productTitle} ${variant.sku}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="max-h-64 overflow-y-auto rounded-lg border border-border">
        {loading ? (
          <div className="flex items-center gap-2 p-3 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading products...
          </div>
        ) : error ? (
          <p className="p-3 text-xs text-muted-foreground">
            Could not load product variants.
          </p>
        ) : filteredOptions.length === 0 ? (
          <p className="p-3 text-xs text-muted-foreground">
            {search.trim()
              ? "No products match this search."
              : "No product variants found for this store."}
          </p>
        ) : (
          <>
            {visibleOptions.map((variant) => {
              const isSelected = selectedIds.has(variant.id);
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => toggle(variant)}
                  className="flex w-full items-center gap-2.5 border-b border-border/50 px-3 py-2 text-left last:border-0 hover:bg-muted/40"
                >
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                    {variant.image ? (
                      <img
                        src={variant.image}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-4 w-4 text-muted-foreground" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-foreground">
                      {variant.productTitle}
                    </span>
                    <span className="block truncate text-[10px] text-muted-foreground">
                      {variant.name} - {variant.sku}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-xs font-semibold text-foreground">
                      {formatCurrency(variant.price)}
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
                      {formatNumber(variant.stock)} in stock
                    </span>
                  </span>
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
            {filteredOptions.length > visibleOptions.length && (
              <p className="border-t border-border px-3 py-2 text-[10px] text-muted-foreground">
                Showing the first {MAX_RENDERED_TARGETS} matches. Refine your
                search to see more.
              </p>
            )}
          </>
        )}
      </div>
      <p className="text-[10px] text-muted-foreground">
        Search by product name, variant name, or SKU.
      </p>
    </div>
  );
}
