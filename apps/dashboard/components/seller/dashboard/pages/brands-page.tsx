"use client";

import { useEffect, useState } from "react";
import {
  Boxes,
  Package,
  Search,
  Tag,
  TriangleAlert,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatCurrency, formatNumber, getInitials } from "@/lib/format";
import type {
  BrandOverview,
  BrandOverviewRow,
  BrandOverviewSort,
} from "@/lib/dashboard-types";

function TableSkeletonRows({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, row) => (
        <tr key={row} className="border-b border-border/50 last:border-0">
          <td className="p-3">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-2.5 w-20" />
              </div>
            </div>
          </td>
          <td className="p-3">
            <Skeleton className="h-3 w-16" />
          </td>
          <td className="hidden p-3 sm:table-cell">
            <Skeleton className="h-3 w-20" />
          </td>
          <td className="hidden p-3 lg:table-cell">
            <Skeleton className="h-3 w-24" />
          </td>
          <td className="hidden p-3 md:table-cell">
            <Skeleton className="h-3 w-28" />
          </td>
        </tr>
      ))}
    </>
  );
}

const priceRange = (row: BrandOverviewRow) => {
  if (row.minPrice === null || row.maxPrice === null) return "—";
  if (row.minPrice === row.maxPrice) return formatCurrency(row.minPrice);
  return `${formatCurrency(row.minPrice)} – ${formatCurrency(row.maxPrice)}`;
};

export function BrandsPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const [searchInput, setSearchInput] = useState("");
  const [sort, setSort] = useState<BrandOverviewSort>("products");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [data, setData] = useState<BrandOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const search = useDebouncedValue(searchInput.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [search, sort]);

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

    api
      .get("/dashboard/brands", {
        params: {
          page,
          limit,
          sort,
          ...(search ? { search } : {}),
        },
      })
      .then((res) => {
        if (!active) return;
        const next = res.data.data as BrandOverview;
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
  }, [activeStore, page, limit, search, sort, refreshKey]);

  const summary = data?.summary;
  const brands = data?.brands ?? [];
  const totalProducts = summary?.products ?? 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-foreground">Brands</h1>
        <p className="text-sm text-muted-foreground">
          {loading && !data
            ? "Loading brands..."
            : `${formatNumber(summary?.brands ?? 0)} brand${
                (summary?.brands ?? 0) === 1 ? "" : "s"
              } with ${formatNumber(totalProducts)} product${
                totalProducts === 1 ? "" : "s"
              } in this store`}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          label="Brands"
          value={formatNumber(summary?.brands ?? 0)}
          icon={Tag}
        />
        <StatsCard
          label="Products"
          value={formatNumber(totalProducts)}
          icon={Package}
        />
        <StatsCard
          label="Units in stock"
          value={formatNumber(summary?.units ?? 0)}
          icon={Boxes}
        />
        <StatsCard
          label="Low or out of stock"
          value={formatNumber(
            (summary?.lowStock ?? 0) + (summary?.outOfStock ?? 0),
          )}
          icon={TriangleAlert}
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search brands..."
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Sort by</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as BrandOverviewSort)}
            className="cursor-pointer rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="products">Most products</option>
            <option value="sales">Most sales</option>
            <option value="stock">Most stock</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          {error && brands.length === 0 ? (
            <WidgetError
              label="brands"
              onRetry={() => setRefreshKey((key) => key + 1)}
            />
          ) : !loading && brands.length === 0 ? (
            <EmptyState
              icon={Tag}
              title={search ? "No matching brands" : "No brands yet"}
              description={
                search
                  ? "Try a different brand name."
                  : "Brands appear here when your products use them."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Brand
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Products
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
                      Variants
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                      Stock
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:table-cell">
                      Sales
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground xl:table-cell">
                      Price range
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <TableSkeletonRows rows={limit} />
                  ) : (
                    brands.map((row) => {
                      const share =
                        totalProducts > 0
                          ? Math.round((row.productCount / totalProducts) * 100)
                          : 0;

                      return (
                        <tr
                          key={row.name}
                          className="border-b border-border/50 transition last:border-0 hover:bg-muted/30"
                        >
                          <td className="p-3">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-border bg-muted text-[11px] font-semibold text-foreground">
                                {getInitials(row.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-foreground">
                                  {row.name}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {formatNumber(row.categoryCount)} categor
                                  {row.categoryCount === 1 ? "y" : "ies"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <p className="text-xs font-semibold text-foreground">
                              {formatNumber(row.productCount)}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-primary"
                                  style={{ width: `${share}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-muted-foreground">
                                {share}%
                              </span>
                            </div>
                          </td>
                          <td className="hidden p-3 text-xs text-foreground sm:table-cell">
                            {formatNumber(row.variantCount)}
                          </td>
                          <td className="hidden p-3 lg:table-cell">
                            <p className="text-xs font-semibold text-foreground">
                              {formatNumber(row.totalStock)} units
                            </p>
                            <p className="text-[10px]">
                              {row.outOfStockCount > 0 && (
                                <span className="text-red-600 dark:text-red-400">
                                  {row.outOfStockCount} out
                                </span>
                              )}
                              {row.outOfStockCount > 0 &&
                                row.lowStockCount > 0 &&
                                " · "}
                              {row.lowStockCount > 0 && (
                                <span className="text-amber-600 dark:text-amber-400">
                                  {row.lowStockCount} low
                                </span>
                              )}
                              {row.outOfStockCount === 0 &&
                                row.lowStockCount === 0 &&
                                "All healthy"}
                            </p>
                          </td>
                          <td className="hidden p-3 text-xs text-foreground md:table-cell">
                            {formatNumber(row.sales)}
                          </td>
                          <td className="hidden p-3 text-xs text-muted-foreground xl:table-cell">
                            {priceRange(row)}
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
              label="brands"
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
