"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import {
  Boxes,
  Check,
  Loader2,
  Package,
  PackageX,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import axios from "axios";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { useWidget } from "@/hooks/use-widget";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { api } from "@/lib/api";
import {
  dashboardStoreKey,
  fetchDashboard,
} from "@/lib/dashboard-cache";
import {
  buildInventoryRowFromResult,
  buildOptimisticInventoryRow,
  inventoryListParams,
  inventoryVariantPatch,
  type InventoryUpdateResult,
} from "@/lib/inventory-cache";
import { useOptimisticMutation } from "@/lib/optimistic";
import { useDashboard } from "@/stores/dashboard-store";
import {
  formatCurrency,
  formatNumber,
  formatRelativeTime,
} from "@/lib/format";
import type {
  InventoryPage as InventoryPageData,
  InventoryRow,
  InventorySort,
  InventoryStockFilter,
  ProductOptions,
} from "@/lib/dashboard-types";

const STOCK_FILTERS: { value: InventoryStockFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in", label: "In stock" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
];

interface SizeEditState {
  quantity: string;
  threshold: string;
}

interface EditState {
  quantity: string;
  threshold: string;
  sizes: Record<string, SizeEditState>;
}

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

function StockBadge({
  quantity,
  threshold,
}: {
  quantity: number;
  threshold: number;
}) {
  const meta =
    quantity <= 0
      ? {
          label: "Out of stock",
          className: "bg-red-500/15 text-red-700 dark:text-red-300",
        }
      : quantity <= threshold
        ? {
            label: "Low stock",
            className: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
          }
        : {
            label: "In stock",
            className:
              "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
          };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

function RowEditActions({
  saving,
  onSave,
  onDiscard,
}: {
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        aria-label="Save stock"
        title="Save (Enter)"
        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-primary text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Check className="h-3 w-3" />
        )}
      </button>
      <button
        type="button"
        onClick={onDiscard}
        disabled={saving}
        aria-label="Discard stock change"
        title="Discard (Esc)"
        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
      >
        <X className="h-3 w-3" />
      </button>
    </>
  );
}

function TableSkeletonRows({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, row) => (
        <tr key={row} className="border-b border-border/50 last:border-0">
          <td className="p-3">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-36" />
                <Skeleton className="h-2.5 w-24" />
              </div>
            </div>
          </td>
          <td className="hidden p-3 md:table-cell">
            <Skeleton className="h-3 w-20" />
          </td>
          <td className="p-3">
            <Skeleton className="h-7 w-32" />
          </td>
          <td className="p-3">
            <Skeleton className="h-5 w-16 rounded-full" />
          </td>
          <td className="hidden p-3 lg:table-cell">
            <Skeleton className="h-3 w-12" />
          </td>
        </tr>
      ))}
    </>
  );
}

export function InventoryPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const options = useWidget<ProductOptions>("/dashboard/products/options");

  const [searchInput, setSearchInput] = useState("");
  const [stock, setStock] = useState<InventoryStockFilter>("all");
  const [categoryId, setCategoryId] = useState("All");
  const [brand, setBrand] = useState("All");
  const [sort, setSort] = useState<InventorySort>("updated");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [edits, setEdits] = useState<Record<string, EditState>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const search = useDebouncedValue(searchInput.trim(), 300);
  const runOptimisticMutation = useOptimisticMutation();

  useEffect(() => {
    setPage(1);
  }, [search, stock, categoryId, brand, sort]);

  const listParams = useMemo(
    () =>
      inventoryListParams({
        page,
        limit,
        stock,
        sort,
        search,
        categoryId,
        brand,
      }),
    [page, limit, stock, sort, search, categoryId, brand],
  );
  const listKey = activeStore
    ? dashboardStoreKey(activeStore, "/dashboard/inventory", listParams)
    : null;
  const {
    data,
    error: listError,
    isLoading,
    mutate: mutateList,
  } = useSWR<InventoryPageData>(listKey, () =>
    fetchDashboard<InventoryPageData>("/dashboard/inventory", {
      storeId: activeStore,
      params: listParams,
    }),
  );
  const loading = Boolean(activeStore) && isLoading;
  const error = Boolean(listError) && !data;

  useEffect(() => {
    if (!data || data.total <= 0) return;
    if (page > data.totalPages) setPage(data.totalPages);
  }, [data, page]);

  const summary = data?.summary;
  const rows = data?.variants ?? [];
  const categories = options.data?.categories ?? [];
  const brands = options.data?.brands ?? [];

  const editFor = (row: InventoryRow): EditState =>
    edits[row.id] ?? {
      quantity: String(row.quantity),
      threshold: String(row.lowStockThreshold),
      sizes: Object.fromEntries(
        row.sizes.map((size) => [
          size.sizeLabel,
          {
            quantity: String(size.quantity),
            threshold: String(size.lowStockThreshold),
          },
        ]),
      ),
    };

  const isDirty = (row: InventoryRow) => {
    const edit = editFor(row);
    if (edit.threshold !== String(row.lowStockThreshold)) return true;

    if (row.sizes.length > 0) {
      return row.sizes.some((size) => {
        const current = edit.sizes[size.sizeLabel];
        return (
          !current ||
          current.quantity !== String(size.quantity) ||
          current.threshold !== String(size.lowStockThreshold)
        );
      });
    }

    return edit.quantity !== String(row.quantity);
  };

  const changeEdit = (
    row: InventoryRow,
    field: "quantity" | "threshold",
    value: string,
  ) => {
    const nextValue = value.replace(/[^0-9]/g, "").slice(0, 9);
    setEdits((current) => ({
      ...current,
      [row.id]: { ...editFor(row), [field]: nextValue },
    }));
  };

  const changeSizeEdit = (
    row: InventoryRow,
    sizeLabel: string,
    field: "quantity" | "threshold",
    value: string,
  ) => {
    const nextValue = value.replace(/[^0-9]/g, "").slice(0, 9);
    setEdits((current) => {
      const rowEdit = editFor(row);
      const sizeEdit = rowEdit.sizes[sizeLabel] ?? {
        quantity: "0",
        threshold: "0",
      };
      return {
        ...current,
        [row.id]: {
          ...rowEdit,
          sizes: {
            ...rowEdit.sizes,
            [sizeLabel]: { ...sizeEdit, [field]: nextValue },
          },
        },
      };
    });
  };

  const resetEdit = (row: InventoryRow) => {
    setEdits((current) => {
      const next = { ...current };
      delete next[row.id];
      return next;
    });
  };

  const saveRow = async (row: InventoryRow) => {
    if (savingId || !activeStore) return;

    const edit = editFor(row);
    const lowStockThreshold = Number(edit.threshold);
    const nested = row.sizes.length > 0;
    const invalidMessage =
      "Enter a whole number of 0 or more for each value.";

    if (
      edit.threshold === "" ||
      !Number.isInteger(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      toast.error(invalidMessage);
      return;
    }

    let quantity = 0;
    let sizes:
      | Array<{
          sizeLabel: string;
          quantity: number;
          lowStockThreshold: number;
        }>
      | undefined;

    if (nested) {
      sizes = [];
      for (const size of row.sizes) {
        const sizeEdit = edit.sizes[size.sizeLabel] ?? {
          quantity: String(size.quantity),
          threshold: String(size.lowStockThreshold),
        };
        const sizeQuantity = Number(sizeEdit.quantity);
        const sizeThreshold = Number(sizeEdit.threshold);
        if (
          sizeEdit.quantity === "" ||
          sizeEdit.threshold === "" ||
          !Number.isInteger(sizeQuantity) ||
          sizeQuantity < 0 ||
          !Number.isInteger(sizeThreshold) ||
          sizeThreshold < 0
        ) {
          toast.error(invalidMessage);
          return;
        }
        sizes.push({
          sizeLabel: size.sizeLabel,
          quantity: sizeQuantity,
          lowStockThreshold: sizeThreshold,
        });
        quantity += sizeQuantity;
      }
    } else {
      quantity = Number(edit.quantity);
      if (
        edit.quantity === "" ||
        !Number.isInteger(quantity) ||
        quantity < 0
      ) {
        toast.error(invalidMessage);
        return;
      }
    }

    const optimistic = buildOptimisticInventoryRow(row, {
      quantity,
      lowStockThreshold,
      sizes,
    });
    setSavingId(row.id);

    try {
      await runOptimisticMutation<InventoryUpdateResult, InventoryPageData>({
        request: async () => {
          const response = await api.patch(
            `/dashboard/inventory/${row.id}`,
            {
              quantity,
              lowStockThreshold,
              ...(sizes ? { sizes } : {}),
            },
          );
          return response.data.data as InventoryUpdateResult;
        },
        patches: [
          inventoryVariantPatch<InventoryUpdateResult>(
            activeStore,
            row,
            optimistic,
            (result) => buildInventoryRowFromResult(row, result),
          ),
        ],
      });
      resetEdit(row);
      toast.success(`Stock updated for ${row.title}.`);
    } catch (saveError) {
      toast.error(
        getErrorMessage(saveError, "Could not update the stock. Try again."),
      );
    } finally {
      setSavingId(null);
    }
  };

  const resetFilters = () => {
    setSearchInput("");
    setStock("all");
    setCategoryId("All");
    setBrand("All");
    setSort("updated");
  };

  const hasFilters =
    Boolean(search) ||
    stock !== "all" ||
    categoryId !== "All" ||
    brand !== "All";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-foreground">Inventory</h1>
        <p className="text-sm text-muted-foreground">
          Change stock and the low stock alert level on each row. Press Enter to
          save.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          label="Variants"
          value={formatNumber(summary?.variants ?? 0)}
          icon={Package}
        />
        <StatsCard
          label="Units in stock"
          value={formatNumber(summary?.units ?? 0)}
          icon={Boxes}
        />
        <StatsCard
          label="Low stock"
          value={formatNumber(summary?.lowStock ?? 0)}
          icon={TriangleAlert}
        />
        <StatsCard
          label="Out of stock"
          value={formatNumber(summary?.outOfStock ?? 0)}
          icon={PackageX}
        />
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by SKU, product name or brand..."
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            value={stock}
            onValueChange={(value) =>
              setStock(value as InventoryStockFilter)
            }
          >
            <TabsList className="h-auto flex-wrap bg-muted p-0.5">
              {STOCK_FILTERS.map((filter) => (
                <TabsTrigger
                  key={filter.value}
                  value={filter.value}
                  className="text-[11px]"
                >
                  {filter.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className="cursor-pointer rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="All">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.parentName
                  ? `${category.parentName} / ${category.name}`
                  : category.name}
              </option>
            ))}
          </select>

          <select
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
            className="cursor-pointer rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="All">All brands</option>
            {brands.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as InventorySort)}
            className="cursor-pointer rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="updated">Recently updated</option>
            <option value="stock">Lowest stock first</option>
            <option value="stock_desc">Highest stock first</option>
            <option value="sales">Best selling</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>

      {data && (
        <p className="text-xs text-muted-foreground">
          Stock value: {formatCurrency(summary?.stockValue ?? 0)} at selling
          price
        </p>
      )}

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          {error && rows.length === 0 ? (
            <WidgetError
              label="inventory"
              onRetry={() => {
                void mutateList();
              }}
            />
          ) : !loading && rows.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title={hasFilters ? "No matching products" : "No inventory yet"}
              description={
                hasFilters
                  ? "Try a different SKU, product name or filter."
                  : "Add products to start tracking their stock."
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="cursor-pointer text-xs font-medium text-accent hover:underline"
                  >
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Product
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:table-cell">
                      SKU
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground xl:table-cell">
                      Category
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                      Price
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Stock / Low at
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Status
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                      Sales
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground xl:table-cell">
                      Updated
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <TableSkeletonRows rows={limit} />
                  ) : (
                    rows.map((row) => {
                      const edit = editFor(row);
                      const dirty = isDirty(row);
                      const saving = savingId === row.id;
                      const nested = row.sizes.length > 0;
                      const previewQuantity = nested
                        ? row.sizes.reduce((sum, size) => {
                            const sizeEdit = edit.sizes[size.sizeLabel];
                            const sizeQuantity = sizeEdit
                              ? Number(sizeEdit.quantity || 0)
                              : size.quantity;
                            return sum + sizeQuantity;
                          }, 0)
                        : Number(edit.quantity || 0);
                      const previewThreshold = Number(edit.threshold || 0);

                      return (
                        <tr
                          key={row.id}
                          className={`border-b border-border/50 transition last:border-0 ${
                            dirty ? "bg-primary/5" : "hover:bg-muted/30"
                          }`}
                        >
                          <td className="p-3">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                                {row.image ? (
                                  <img
                                    src={row.image}
                                    alt=""
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Package className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p
                                  title={row.title}
                                  className="max-w-[220px] truncate text-xs font-medium text-foreground"
                                >
                                  {row.title}
                                </p>
                                <p className="truncate text-[10px] text-muted-foreground">
                                  {row.brand}
                                  {row.variantValue
                                    ? ` · ${row.variantValue}`
                                    : ""}
                                  {row.sizes.length > 0
                                    ? ` · ${row.sizes.length} sizes`
                                    : ""}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="hidden p-3 font-mono text-xs text-muted-foreground md:table-cell">
                            {row.sku}
                          </td>
                          <td className="hidden p-3 text-xs text-foreground xl:table-cell">
                            {row.categoryName}
                          </td>
                          <td className="hidden p-3 text-xs text-foreground lg:table-cell">
                            {formatCurrency(row.price)}
                          </td>
                          <td className="p-3 align-top">
                            {nested ? (
                              <div className="space-y-1.5">
                                {row.sizes.map((size) => {
                                  const sizeEdit = edit.sizes[size.sizeLabel] ?? {
                                    quantity: String(size.quantity),
                                    threshold: String(size.lowStockThreshold),
                                  };
                                  return (
                                    <div
                                      key={size.sizeLabel}
                                      className="flex items-center gap-1.5"
                                    >
                                      <div className="w-28 min-w-0">
                                        <p
                                          title={size.sizeLabel}
                                          className="truncate text-[10px] font-medium text-foreground"
                                        >
                                          {size.sizeLabel}
                                        </p>
                                        <p
                                          title={size.sku}
                                          className="truncate font-mono text-[9px] text-muted-foreground"
                                        >
                                          {size.sku}
                                        </p>
                                      </div>
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        aria-label={`Stock quantity for ${row.title} ${size.sizeLabel}`}
                                        title={`Stock quantity · ${size.sizeLabel}`}
                                        value={sizeEdit.quantity}
                                        onChange={(event) =>
                                          changeSizeEdit(
                                            row,
                                            size.sizeLabel,
                                            "quantity",
                                            event.target.value,
                                          )
                                        }
                                        onKeyDown={(event) => {
                                          if (event.key === "Enter") {
                                            event.preventDefault();
                                            void saveRow(row);
                                          } else if (event.key === "Escape") {
                                            resetEdit(row);
                                          }
                                        }}
                                        className="w-14 rounded-lg border border-border bg-background px-2 py-1 text-right text-xs text-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                                      />
                                      <span className="text-[10px] text-muted-foreground">
                                        /
                                      </span>
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        aria-label={`Low stock alert level for ${row.title} ${size.sizeLabel}`}
                                        title={`Low stock alert at · ${size.sizeLabel}`}
                                        value={sizeEdit.threshold}
                                        onChange={(event) =>
                                          changeSizeEdit(
                                            row,
                                            size.sizeLabel,
                                            "threshold",
                                            event.target.value,
                                          )
                                        }
                                        onKeyDown={(event) => {
                                          if (event.key === "Enter") {
                                            event.preventDefault();
                                            void saveRow(row);
                                          } else if (event.key === "Escape") {
                                            resetEdit(row);
                                          }
                                        }}
                                        className="w-14 rounded-lg border border-border bg-background px-2 py-1 text-right text-xs text-muted-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                                      />
                                    </div>
                                  );
                                })}
                                <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-1.5 text-[10px] text-muted-foreground">
                                  <span>
                                    Total {previewQuantity} · alert at
                                  </span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    aria-label={`Overall low stock alert level for ${row.title}`}
                                    title="Overall low stock alert at"
                                    value={edit.threshold}
                                    onChange={(event) =>
                                      changeEdit(
                                        row,
                                        "threshold",
                                        event.target.value,
                                      )
                                    }
                                    onKeyDown={(event) => {
                                      if (event.key === "Enter") {
                                        event.preventDefault();
                                        void saveRow(row);
                                      } else if (event.key === "Escape") {
                                        resetEdit(row);
                                      }
                                    }}
                                    className="w-12 rounded-lg border border-border bg-background px-2 py-1 text-right text-xs text-muted-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                                  />
                                  {dirty && (
                                    <RowEditActions
                                      saving={saving}
                                      onSave={() => void saveRow(row)}
                                      onDiscard={() => resetEdit(row)}
                                    />
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  aria-label={`Stock quantity for ${row.title}`}
                                  title="Stock quantity"
                                  value={edit.quantity}
                                  onChange={(event) =>
                                    changeEdit(
                                      row,
                                      "quantity",
                                      event.target.value,
                                    )
                                  }
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                      event.preventDefault();
                                      void saveRow(row);
                                    } else if (event.key === "Escape") {
                                      resetEdit(row);
                                    }
                                  }}
                                  className="w-14 rounded-lg border border-border bg-background px-2 py-1 text-right text-xs text-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                  /
                                </span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  aria-label={`Low stock alert level for ${row.title}`}
                                  title="Low stock alert at"
                                  value={edit.threshold}
                                  onChange={(event) =>
                                    changeEdit(
                                      row,
                                      "threshold",
                                      event.target.value,
                                    )
                                  }
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                      event.preventDefault();
                                      void saveRow(row);
                                    } else if (event.key === "Escape") {
                                      resetEdit(row);
                                    }
                                  }}
                                  className="w-14 rounded-lg border border-border bg-background px-2 py-1 text-right text-xs text-muted-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                                />
                                {dirty && (
                                  <RowEditActions
                                    saving={saving}
                                    onSave={() => void saveRow(row)}
                                    onDiscard={() => resetEdit(row)}
                                  />
                                )}
                              </div>
                            )}
                          </td>
                          <td className="p-3">
                            <StockBadge
                              quantity={previewQuantity}
                              threshold={previewThreshold}
                            />
                          </td>
                          <td className="hidden p-3 text-xs text-foreground lg:table-cell">
                            {formatNumber(row.sales)}
                          </td>
                          <td className="hidden p-3 text-xs text-muted-foreground xl:table-cell">
                            {formatRelativeTime(row.stockUpdatedAt)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {data && (
            <PaginationBar
              label="variants"
              page={page}
              limit={limit}
              total={data.total}
              totalPages={data.totalPages}
              onPageChange={setPage}
              onLimitChange={(next) => {
                setLimit(next);
                setPage(1);
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
