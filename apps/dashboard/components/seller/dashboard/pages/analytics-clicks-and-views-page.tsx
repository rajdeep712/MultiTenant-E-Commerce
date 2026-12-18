"use client";

import { useEffect, useMemo, useState } from "react";
import { PackageSearch, Search, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import {
  buildRangeQuery,
  type AnalyticsDateRange,
} from "@/lib/analytics-range";
import { formatNumber } from "@/lib/format";
import type { AnalyticsProductClicksViews } from "@/lib/analytics-types";

function ClicksViewsTableSkeleton({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, row) => (
        <tr key={row} className="border-b border-border/50 last:border-0">
          <td className="p-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-2.5 w-28" />
                <Skeleton className="h-2.5 w-20" />
              </div>
            </div>
          </td>
          <td className="border-l border-border/50 p-3">
            <Skeleton className="ml-auto h-3.5 w-10" />
          </td>
          <td className="p-3">
            <Skeleton className="ml-auto h-3.5 w-10" />
          </td>
          <td className="border-l border-border/50 p-3">
            <Skeleton className="ml-auto h-3.5 w-10" />
          </td>
          <td className="p-3">
            <Skeleton className="ml-auto h-3.5 w-10" />
          </td>
        </tr>
      ))}
    </>
  );
}

export function ClicksAndViewsAnalyticsPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const rangeQuery = useMemo(() => buildRangeQuery(range), [range]);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [data, setData] = useState<AnalyticsProductClicksViews | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const search = useDebouncedValue(searchInput.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [search, rangeQuery]);

  useEffect(() => {
    if (!activeStore) {
      setData(null);
      setLoading(false);
      setError(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(false);

    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (search) params.set("search", search);
    const endpoint = `/dashboard/analytics/clicks-and-views?${params.toString()}${
      rangeQuery ? `&${rangeQuery.slice(1)}` : ""
    }`;

    api
      .get(endpoint)
      .then((res) => {
        if (!active) return;
        const next = res.data.data as AnalyticsProductClicksViews;
        if (next.total > 0 && page > next.totalPages) {
          setPage(next.totalPages);
          return;
        }
        setData(next);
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
  }, [activeStore, page, limit, search, rangeQuery, refreshKey]);

  const products = data?.products ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const hasSearch = search.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Clicks and views
          </h1>
          <p className="text-sm text-muted-foreground">
            {loading && !data
              ? "Loading product engagement..."
              : `${formatNumber(total)} product${
                  total === 1 ? "" : "s"
                } in this store`}
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by product name, SKU, brand or category..."
            aria-label="Search products by name, SKU, brand or category"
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

      <Card className="overflow-hidden border-border shadow-sm">
        <CardHeader className="border-b border-border/70 pb-3">
          <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            Product engagement
            <InfoTooltip label="About clicks and views">
              Marketly shows product views and clicks on the Marketly
              marketplace. Direct shows product views and clicks on your own
              storefront. Views count product detail views and clicks count
              product link clicks in the selected period.
            </InfoTooltip>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {error ? (
            <WidgetError
              label="clicks and views"
              onRetry={() => setRefreshKey((key) => key + 1)}
            />
          ) : !loading && products.length === 0 ? (
            <EmptyState
              icon={hasSearch ? Search : PackageSearch}
              title={hasSearch ? "No matching products" : "No products yet"}
              description={
                hasSearch
                  ? "Try a different product name, SKU, brand or category."
                  : "Products will appear here once they are added to this store."
              }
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
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th
                        rowSpan={2}
                        scope="col"
                        className="p-3 text-left align-bottom text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                      >
                        Product
                      </th>
                      <th
                        colSpan={2}
                        scope="colgroup"
                        className="border-l border-border/70 px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-foreground"
                      >
                        Marketly
                      </th>
                      <th
                        colSpan={2}
                        scope="colgroup"
                        className="border-l border-border/70 px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-foreground"
                      >
                        Direct
                      </th>
                    </tr>
                    <tr className="border-b border-border bg-muted/30">
                      <th
                        scope="col"
                        className="border-l border-border/70 p-2.5 text-right text-[10px] font-medium uppercase tracking-wider text-muted-foreground"
                      >
                        Views
                      </th>
                      <th
                        scope="col"
                        className="p-2.5 text-right text-[10px] font-medium uppercase tracking-wider text-muted-foreground"
                      >
                        Clicks
                      </th>
                      <th
                        scope="col"
                        className="border-l border-border/70 p-2.5 text-right text-[10px] font-medium uppercase tracking-wider text-muted-foreground"
                      >
                        Views
                      </th>
                      <th
                        scope="col"
                        className="p-2.5 text-right text-[10px] font-medium uppercase tracking-wider text-muted-foreground"
                      >
                        Clicks
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <ClicksViewsTableSkeleton rows={limit} />
                    ) : (
                      products.map((product) => (
                        <tr
                          key={product.productGroupId}
                          className="border-b border-border/50 transition last:border-0 hover:bg-muted/30"
                        >
                          <td className="p-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted">
                                {product.image ? (
                                  <img
                                    src={product.image}
                                    alt=""
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <PackageSearch className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p
                                  title={product.title}
                                  className="max-w-md truncate font-medium text-foreground"
                                >
                                  {product.title}
                                </p>
                                <p className="mt-0.5 max-w-md truncate text-[11px] text-muted-foreground">
                                  {product.brand || "Product"}
                                  {product.category
                                    ? ` \u00b7 ${product.category}`
                                    : ""}
                                </p>
                                {product.skus.length > 0 && (
                                  <p
                                    title={product.skus.join(", ")}
                                    className="mt-0.5 max-w-md truncate font-mono text-[10px] text-muted-foreground"
                                  >
                                    {product.skus.slice(0, 2).join(", ")}
                                    {product.variantCount > 2
                                      ? ` +${product.variantCount - 2} more`
                                      : ""}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="border-l border-border/50 p-3 text-right tabular-nums text-muted-foreground">
                            {formatNumber(product.marketly.views)}
                          </td>
                          <td className="p-3 text-right tabular-nums text-muted-foreground">
                            {formatNumber(product.marketly.clicks)}
                          </td>
                          <td className="border-l border-border/50 p-3 text-right tabular-nums text-muted-foreground">
                            {formatNumber(product.direct.views)}
                          </td>
                          <td className="p-3 text-right tabular-nums text-muted-foreground">
                            {formatNumber(product.direct.clicks)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {data && (
                <PaginationBar
                  label="products"
                  page={page}
                  limit={limit}
                  total={total}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  onLimitChange={(next) => {
                    setLimit(next);
                    setPage(1);
                  }}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
