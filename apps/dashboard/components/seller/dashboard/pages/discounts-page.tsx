"use client";

import {
  useEffect,
  useMemo,
  useState,
  type KeyboardEvent,
} from "react";
import useSWR from "swr";
import axios from "axios";
import {
  Check,
  Loader2,
  Package,
  Percent,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { api } from "@/lib/api";
import {
  dashboardStoreKey,
  fetchDashboard,
} from "@/lib/dashboard-cache";
import {
  buildOptimisticDiscountVariant,
  discountListParams,
  discountVariantPatch,
} from "@/lib/discount-cache";
import { formatNumber } from "@/lib/format";
import { useOptimisticMutation } from "@/lib/optimistic";
import { useDashboard } from "@/stores/dashboard-store";
import type {
  DiscountCatalog,
  DiscountVariant,
} from "@/lib/dashboard-types";

interface DiscountEdit {
  actualPrice: string;
  sellingPrice: string;
  discountPercent: string;
}

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

const roundTwo = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const formatFieldValue = (value: number) => String(roundTwo(value));

const sanitizeDecimal = (value: string, maxWholeDigits: number) => {
  let cleaned = value.replace(/[^0-9.]/g, "");
  const dotIndex = cleaned.indexOf(".");
  if (dotIndex !== -1) {
    cleaned = `${cleaned.slice(0, dotIndex + 1)}${cleaned
      .slice(dotIndex + 1)
      .replace(/\./g, "")}`;
  }

  const [whole, fraction] = cleaned.split(".");
  const integerPart = whole.slice(0, maxWholeDigits);
  if (fraction === undefined) return integerPart;
  return `${integerPart}.${fraction.slice(0, 2)}`;
};

const parseValue = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed || trimmed === ".") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

const discountPercentBetween = (actualPrice: number, sellingPrice: number) => {
  if (actualPrice <= 0) return sellingPrice === 0 ? 0 : null;
  if (sellingPrice > actualPrice) return null;
  return roundTwo(((actualPrice - sellingPrice) / actualPrice) * 100);
};

const editFromVariant = (variant: DiscountVariant): DiscountEdit => ({
  actualPrice: formatFieldValue(variant.actualPrice),
  sellingPrice: formatFieldValue(variant.sellingPrice),
  discountPercent: formatFieldValue(variant.discountPercent),
});

interface NumericFieldProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  label: string;
  title: string;
  prefix?: string;
  suffix?: string;
  disabled?: boolean;
  widthClass?: string;
}

function NumericField({
  value,
  onChange,
  onKeyDown,
  label,
  title,
  prefix,
  suffix,
  disabled,
  widthClass = "w-28",
}: NumericFieldProps) {
  return (
    <div
      className={`flex ${widthClass} items-center rounded-lg border border-border bg-background pl-2 transition focus-within:border-ring focus-within:ring-1 focus-within:ring-ring/30`}
    >
      {prefix && (
        <span className="text-[11px] text-muted-foreground">{prefix}</span>
      )}
      <input
        type="text"
        inputMode="decimal"
        aria-label={label}
        title={title}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        className="w-full min-w-0 bg-transparent px-1.5 py-1.5 text-right text-xs text-foreground outline-none disabled:cursor-not-allowed disabled:opacity-60"
      />
      {suffix && (
        <span className="pr-2 text-[11px] text-muted-foreground">{suffix}</span>
      )}
    </div>
  );
}

function DiscountsSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 2 }).map((_, groupIndex) => (
        <Card
          key={groupIndex}
          className="overflow-hidden border-border shadow-sm"
        >
          <div className="flex items-center gap-3 border-b border-border bg-muted/30 px-4 py-3">
            <Skeleton className="h-11 w-11 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-48" />
              <Skeleton className="h-2.5 w-32" />
            </div>
          </div>
          <div className="divide-y divide-border/50">
            {Array.from({ length: 2 }).map((__, rowIndex) => (
              <div
                key={rowIndex}
                className="flex flex-wrap items-center gap-4 px-4 py-3"
              >
                <div className="flex min-w-[220px] flex-1 items-center gap-2.5">
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3 w-44" />
                    <Skeleton className="h-2.5 w-24" />
                  </div>
                </div>
                <Skeleton className="h-8 w-28 rounded-lg" />
                <Skeleton className="h-8 w-28 rounded-lg" />
                <Skeleton className="h-8 w-24 rounded-lg" />
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

export function DiscountsPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const runOptimisticMutation = useOptimisticMutation();
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [edits, setEdits] = useState<Record<string, DiscountEdit>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const search = useDebouncedValue(searchInput.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [activeStore, search]);

  useEffect(() => {
    setEdits({});
  }, [activeStore, page, limit, search]);

  const listParams = useMemo(
    () => discountListParams({ page, limit, search }),
    [page, limit, search],
  );
  const listKey = activeStore
    ? dashboardStoreKey(activeStore, "/dashboard/discounts", listParams)
    : null;
  const {
    data,
    error: listError,
    isLoading,
    mutate: mutateList,
  } = useSWR<DiscountCatalog>(listKey, () =>
    fetchDashboard<DiscountCatalog>("/dashboard/discounts", {
      storeId: activeStore,
      params: listParams,
    }),
  );
  const loading = Boolean(activeStore) && isLoading;
  const error = Boolean(listError) && !data;

  useEffect(() => {
    if (!data) return;
    const lastPage = Math.max(1, data.totalPages);
    if (page > lastPage) setPage(lastPage);
  }, [data, page]);

  const groups = data?.groups ?? [];

  const editFor = (variant: DiscountVariant): DiscountEdit =>
    edits[variant.id] ?? editFromVariant(variant);

  const isDirty = (variant: DiscountVariant) => {
    const edit = edits[variant.id];
    if (!edit) return false;
    const base = editFromVariant(variant);
    return (
      edit.actualPrice !== base.actualPrice ||
      edit.sellingPrice !== base.sellingPrice ||
      edit.discountPercent !== base.discountPercent
    );
  };

  const changeEdit = (
    variant: DiscountVariant,
    field: keyof DiscountEdit,
    rawValue: string,
  ) => {
    const base = editFor(variant);

    if (field === "actualPrice") {
      const actualPrice = sanitizeDecimal(rawValue, 8);
      const next = { ...base, actualPrice };
      const actual = parseValue(actualPrice);
      const selling = parseValue(base.sellingPrice);

      if (actual !== null && selling !== null) {
        const percent = discountPercentBetween(actual, selling);
        next.discountPercent =
          percent === null ? "" : formatFieldValue(percent);
      }

      setEdits((current) => ({ ...current, [variant.id]: next }));
      return;
    }

    if (field === "sellingPrice") {
      const sellingPrice = sanitizeDecimal(rawValue, 8);
      const next = { ...base, sellingPrice };
      const actual = parseValue(base.actualPrice);
      const selling = parseValue(sellingPrice);

      if (actual !== null && selling !== null) {
        const percent = discountPercentBetween(actual, selling);
        next.discountPercent =
          percent === null ? "" : formatFieldValue(percent);
      }

      setEdits((current) => ({ ...current, [variant.id]: next }));
      return;
    }

    const discountPercent = sanitizeDecimal(rawValue, 3);
    const next = { ...base, discountPercent };
    const actual = parseValue(base.actualPrice);
    const discount = parseValue(discountPercent);

    if (actual !== null && discount !== null && discount <= 100) {
      next.sellingPrice = formatFieldValue(
        roundTwo(actual * (1 - discount / 100)),
      );
    }

    setEdits((current) => ({ ...current, [variant.id]: next }));
  };

  const resetEdit = (variantId: string) => {
    setEdits((current) => {
      const next = { ...current };
      delete next[variantId];
      return next;
    });
  };

  const saveVariant = async (variant: DiscountVariant) => {
    if (savingId || !activeStore) return;

    const edit = editFor(variant);
    const actualPrice = parseValue(edit.actualPrice);
    const sellingPrice = parseValue(edit.sellingPrice);
    const discountPercent = parseValue(edit.discountPercent);

    if (
      actualPrice === null ||
      sellingPrice === null ||
      discountPercent === null
    ) {
      toast.error("Enter a valid MRP, selling price and discount percentage.");
      return;
    }

    if (sellingPrice > actualPrice) {
      toast.error("Selling price cannot be greater than MRP.");
      return;
    }

    if (discountPercent > 100) {
      toast.error("Discount must be between 0% and 100%.");
      return;
    }

    if (actualPrice === 0 && discountPercent !== 0) {
      toast.error("Set an MRP above zero to apply a percentage discount.");
      return;
    }

    const optimistic = buildOptimisticDiscountVariant(variant, {
      actualPrice,
      sellingPrice,
    });
    setSavingId(variant.id);

    try {
      await runOptimisticMutation<DiscountVariant, DiscountCatalog>({
        request: async () => {
          const response = await api.patch(
            `/dashboard/discounts/variants/${variant.id}`,
            { actualPrice, sellingPrice },
          );
          return response.data.data as DiscountVariant;
        },
        patches: [
          discountVariantPatch<DiscountVariant>(
            activeStore,
            optimistic,
            (result) => result,
          ),
        ],
      });
      resetEdit(variant.id);
      toast.success(`Discount updated for ${variant.sku}.`);
    } catch (saveError) {
      toast.error(
        getErrorMessage(
          saveError,
          "Could not update the discount. Try again.",
        ),
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    variant: DiscountVariant,
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void saveVariant(variant);
    } else if (event.key === "Escape") {
      event.preventDefault();
      resetEdit(variant.id);
    }
  };

  const hasSearch = search.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Discounts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Update MRP, selling price or discount % inline. Press Enter to save.
            {data
              ? ` ${formatNumber(data.totalGroups)} product${data.totalGroups === 1 ? "" : "s"} · ${formatNumber(data.totalVariants)} variant${data.totalVariants === 1 ? "" : "s"}.`
              : ""}
          </p>
        </div>

        <div className="relative w-full lg:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by product, variant, SKU, brand or category..."
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-9 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring [&::-webkit-search-cancel-button]:appearance-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
              title="Clear search"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <DiscountsSkeleton />
      ) : error ? (
        <Card className="border-border shadow-sm">
          <CardContent className="p-0">
            <WidgetError
              label="discounts"
              onRetry={() => {
                void mutateList();
              }}
            />
          </CardContent>
        </Card>
      ) : !data || data.totalGroups === 0 ? (
        <Card className="border-border shadow-sm">
          <CardContent className="p-0">
            <EmptyState
              icon={Percent}
              title="No products yet"
              description="Add products to start setting discounts for your variants."
            />
          </CardContent>
        </Card>
      ) : data.groups.length === 0 ? (
        <Card className="border-border shadow-sm">
          <CardContent className="p-0">
            <EmptyState
              icon={Search}
              title="No matching products"
              description="Try a different product name, variant, SKU, brand or category."
              action={
                hasSearch ? (
                  <button
                    type="button"
                    onClick={() => setSearchInput("")}
                    className="cursor-pointer text-xs font-medium text-accent hover:underline"
                  >
                    Clear search
                  </button>
                ) : undefined
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <Card
              key={group.id}
              className="overflow-hidden border-border shadow-sm"
            >
              <div className="flex items-center gap-3 border-b border-border bg-muted/30 px-4 py-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                  {group.image ? (
                    <img
                      src={group.image}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Package className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      title={group.title}
                      className="truncate text-sm font-semibold text-foreground"
                    >
                      {group.title}
                    </h2>
                    <Badge
                      variant="outline"
                      className="border-border bg-background text-[10px] font-medium text-muted-foreground"
                    >
                      {group.variants.length} variant
                      {group.variants.length === 1 ? "" : "s"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {group.brand}
                    {group.categoryName ? ` · ${group.categoryName}` : ""}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/20">
                      <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Variant
                      </th>
                      <th className="w-36 p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        MRP
                      </th>
                      <th className="w-36 p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Selling price
                      </th>
                      <th className="w-28 p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Discount
                      </th>
                      <th className="w-24 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.variants.map((variant) => {
                      const edit = editFor(variant);
                      const dirty = isDirty(variant);
                      const saving = savingId === variant.id;

                      return (
                        <tr
                          key={variant.id}
                          className={`border-b border-border/50 transition last:border-0 ${
                            dirty ? "bg-primary/5" : "hover:bg-muted/30"
                          }`}
                        >
                          <td className="p-3">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                                {variant.image ? (
                                  <img
                                    src={variant.image}
                                    alt=""
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                                )}
                              </div>
                              <div className="min-w-0 max-w-[320px]">
                                <p
                                  title={variant.name}
                                  className="truncate text-xs font-medium text-foreground"
                                >
                                  {variant.name}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                                  <span className="font-mono">
                                    {variant.sku}
                                  </span>
                                  {variant.variantValue && (
                                    <span className="rounded bg-muted px-1.5 py-0.5">
                                      {variant.variantValue}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <NumericField
                              value={edit.actualPrice}
                              onChange={(value) =>
                                changeEdit(variant, "actualPrice", value)
                              }
                              onKeyDown={(event) =>
                                handleKeyDown(event, variant)
                              }
                              label={`MRP for ${variant.sku}`}
                              title="MRP (actual price)"
                              prefix="₹"
                              disabled={saving}
                            />
                          </td>
                          <td className="p-3">
                            <NumericField
                              value={edit.sellingPrice}
                              onChange={(value) =>
                                changeEdit(variant, "sellingPrice", value)
                              }
                              onKeyDown={(event) =>
                                handleKeyDown(event, variant)
                              }
                              label={`Selling price for ${variant.sku}`}
                              title="Selling price after discount"
                              prefix="₹"
                              disabled={saving}
                            />
                          </td>
                          <td className="p-3">
                            <NumericField
                              value={edit.discountPercent}
                              onChange={(value) =>
                                changeEdit(variant, "discountPercent", value)
                              }
                              onKeyDown={(event) =>
                                handleKeyDown(event, variant)
                              }
                              label={`Discount percentage for ${variant.sku}`}
                              title="Discount percentage"
                              suffix="%"
                              widthClass="w-24"
                              disabled={saving}
                            />
                          </td>
                          <td className="p-3">
                            <div className="flex items-center justify-end gap-1">
                              {dirty && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => void saveVariant(variant)}
                                    disabled={savingId !== null}
                                    aria-label={`Save discount for ${variant.sku}`}
                                    title="Save (Enter)"
                                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-primary text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {saving ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Check className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => resetEdit(variant.id)}
                                    disabled={saving}
                                    aria-label={`Discard changes for ${variant.sku}`}
                                    title="Discard (Esc)"
                                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      )}

      {data && !loading && !error && (
        <Card className="overflow-hidden border-border shadow-sm">
          <CardContent className="p-0">
            <PaginationBar
              label="product groups"
              page={page}
              limit={limit}
              total={data.total}
              totalPages={data.totalPages}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
