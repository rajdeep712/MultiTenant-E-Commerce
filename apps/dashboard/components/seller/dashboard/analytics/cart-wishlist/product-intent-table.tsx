"use client";

import { useEffect, useState } from "react";
import { PackageSearch, Search, SlidersHorizontal, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import { formatCurrency, formatNumber } from "@/lib/format";
import type {
  CartWishlistProductsResponse,
  EngagementChannelFilter,
  EngagementProductSort,
  EngagementStat,
  ProductEngagementRow,
} from "@/lib/cart-wishlist-analytics-types";

const selectClass =
  "h-8 rounded-lg border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring";

function ProductTableSkeleton({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, row) => (
        <tr key={row} className="border-b border-border/50 last:border-0">
          <td className="p-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-11 w-11 shrink-0 rounded-lg" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-44" />
                <Skeleton className="h-2.5 w-28" />
              </div>
            </div>
          </td>
          {Array.from({ length: 4 }).map((__, index) => (
            <td key={index} className="p-3">
              <div className="ml-auto space-y-1.5">
                <Skeleton className="ml-auto h-3.5 w-24" />
                <Skeleton className="ml-auto h-2.5 w-28" />
                <Skeleton className="ml-auto h-2.5 w-20" />
              </div>
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function ChannelCell({
  stat,
  isWishlist = false,
}: {
  stat: EngagementStat;
  isWishlist?: boolean;
}) {
  if (stat.entries === 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  return (
    <div className="space-y-0.5 text-right text-xs tabular-nums">
      <p className="font-medium text-foreground">
        {formatNumber(stat.customers)}{" "}
        {stat.customers === 1 ? "shopper" : "shoppers"}
      </p>
      <p className="text-[11px] text-muted-foreground">
        {formatNumber(stat.units)}{" "}
        {isWishlist
          ? stat.units === 1
            ? "save"
            : "saves"
          : stat.units === 1
            ? "unit"
            : "units"}{" "}
        · {formatCurrency(stat.value)}
      </p>
      <p className="text-[10px] text-muted-foreground">
        Avg {stat.avgDays}d · max {stat.maxDays}d
      </p>
    </div>
  );
}

function ProductRow({ product }: { product: ProductEngagementRow }) {
  return (
    <tr className="border-b border-border/50 align-top transition last:border-0 hover:bg-muted/30">
      <td className="p-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted">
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
              className="max-w-[260px] truncate font-medium text-foreground"
            >
              {product.title}
            </p>
            <p className="mt-0.5 max-w-[260px] truncate text-[11px] text-muted-foreground">
              {product.brand || "Product"}
              {product.category ? ` · ${product.category}` : ""}
            </p>
          </div>
        </div>
      </td>
      <td className="border-l border-border/50 p-3 text-right">
        <ChannelCell stat={product.marketplace} />
      </td>
      <td className="border-l border-border/50 p-3 text-right">
        <ChannelCell stat={product.storefront} />
      </td>
      <td className="border-l border-border/50 p-3 text-right">
        <ChannelCell stat={product.wishlist} isWishlist />
      </td>
      <td className="border-l border-border/50 bg-muted/20 p-3 text-right">
        <ChannelCell stat={product.combined} />
      </td>
    </tr>
  );
}

export function ProductIntentTable({ query }: { query: string }) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [channel, setChannel] = useState<EngagementChannelFilter>("ALL");
  const [sort, setSort] = useState<EngagementProductSort>("interest");
  const [data, setData] = useState<CartWishlistProductsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const search = useDebouncedValue(searchInput.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [search, query, channel, sort]);

  useEffect(() => {
    setPage(1);
  }, [activeStore]);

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
      channel,
      sort,
    });
    if (search) params.set("search", search);
    const endpoint = `/dashboard/analytics/cart-wishlist/products?${params.toString()}${
      query ? `&${query.slice(1)}` : ""
    }`;

    api
      .get(endpoint)
      .then((res) => {
        if (!active) return;
        const next = res.data.data as CartWishlistProductsResponse;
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
  }, [activeStore, page, limit, search, channel, sort, query, refreshKey]);

  const products = data?.products ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const hasFilters =
    search.length > 0 || channel !== "ALL" || sort !== "interest";

  const clearFilters = () => {
    setSearchInput("");
    setChannel("ALL");
    setSort("interest");
  };

  return (
    <Card className="overflow-hidden border-border shadow-sm">
      <CardHeader className="border-b border-border/70 pb-3">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Product-level cart and wishlist intent
          <InfoTooltip label="About product-level intent">
            Each product is broken down by Marketplace cart, Storefront cart and
            the shared wishlist. “Avg” and “max” days show how long entries have
            been held since they were added. Wishlist values use each product’s
            current starting price.
          </InfoTooltip>
        </CardTitle>
      </CardHeader>

      <div className="flex flex-col gap-2 border-b border-border/70 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by product name, brand, category or SKU..."
            aria-label="Search products in carts and wishlists"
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

        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
          <select
            value={channel}
            onChange={(event) =>
              setChannel(event.target.value as EngagementChannelFilter)
            }
            aria-label="Filter products by channel"
            className={selectClass}
          >
            <option value="ALL">All channels</option>
            <option value="MARKETPLACE">Marketplace cart</option>
            <option value="STOREFRONT">Storefront cart</option>
            <option value="WISHLIST">Wishlist</option>
          </select>
          <select
            value={sort}
            onChange={(event) =>
              setSort(event.target.value as EngagementProductSort)
            }
            aria-label="Sort products"
            className={selectClass}
          >
            <option value="interest">Most shoppers</option>
            <option value="value">Highest value</option>
            <option value="age">Longest held</option>
            <option value="recent">Recently active</option>
          </select>
        </div>
      </div>

      <CardContent className="p-0">
        {error ? (
          <WidgetError
            label="product cart and wishlist data"
            onRetry={() => setRefreshKey((key) => key + 1)}
          />
        ) : !loading && products.length === 0 ? (
          <EmptyState
            icon={hasFilters ? Search : PackageSearch}
            title={
              hasFilters
                ? "No matching products"
                : "No products in carts or wishlists"
            }
            description={
              hasFilters
                ? "Try a different search, channel or sort, or clear the filters."
                : "Products added to Marketplace carts, Storefront carts or wishlists will appear here."
            }
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="cursor-pointer text-xs font-medium text-accent hover:underline"
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th
                      scope="col"
                      className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Product
                    </th>
                    <th
                      scope="col"
                      className="border-l border-border/70 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Marketplace cart
                    </th>
                    <th
                      scope="col"
                      className="border-l border-border/70 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Storefront cart
                    </th>
                    <th
                      scope="col"
                      className="border-l border-border/70 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Wishlist
                    </th>
                    <th
                      scope="col"
                      className="border-l border-border/70 bg-muted/30 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Combined
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <ProductTableSkeleton rows={Math.min(limit, 10)} />
                  ) : (
                    products.map((product) => (
                      <ProductRow
                        key={product.productGroupId}
                        product={product}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!loading && (
              <PaginationBar
                label="products"
                page={page}
                limit={limit}
                total={total}
                totalPages={totalPages}
                onPageChange={setPage}
                onLimitChange={(nextLimit) => {
                  setLimit(nextLimit);
                  setPage(1);
                }}
              />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
