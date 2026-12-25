"use client";

import { useEffect, useState } from "react";
import {
  ChevronRight,
  Search,
  SlidersHorizontal,
  UserRoundSearch,
  Users,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  getInitials,
} from "@/lib/format";
import type {
  CartWishlistCustomersResponse,
  CustomerChannelStat,
  CustomerEngagementRow,
  EngagementChannelFilter,
  EngagementCustomerSort,
} from "@/lib/cart-wishlist-analytics-types";
import { CustomerItemsSheet } from "./customer-items-sheet";

const selectClass =
  "h-8 rounded-lg border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring";

function CustomerChannelCell({
  stat,
  isWishlist = false,
}: {
  stat: CustomerChannelStat;
  isWishlist?: boolean;
}) {
  if (stat.entries === 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  const entryLabel = isWishlist
    ? stat.entries === 1
      ? "save"
      : "saves"
    : stat.entries === 1
      ? "line"
      : "lines";
  const unitLabel = isWishlist
    ? stat.units === 1
      ? "save"
      : "saves"
    : stat.units === 1
      ? "unit"
      : "units";

  return (
    <div className="space-y-0.5 text-right text-xs tabular-nums">
      <p className="font-medium text-foreground">
        {formatNumber(stat.entries)} {entryLabel} · {formatNumber(stat.products)}{" "}
        {stat.products === 1 ? "product" : "products"}
      </p>
      <p className="text-[11px] text-muted-foreground">
        {formatNumber(stat.units)} {unitLabel} · {formatCurrency(stat.value)}
      </p>
      <p className="text-[10px] text-muted-foreground">
        Avg {stat.avgDays}d · max {stat.maxDays}d
      </p>
    </div>
  );
}

function CustomersTableSkeleton({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, row) => (
        <tr key={row} className="border-b border-border/50 last:border-0">
          <td className="p-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-2.5 w-40" />
              </div>
            </div>
          </td>
          {Array.from({ length: 4 }).map((__, index) => (
            <td key={index} className="p-3">
              <div className="ml-auto space-y-1.5">
                <Skeleton className="ml-auto h-3.5 w-32" />
                <Skeleton className="ml-auto h-2.5 w-28" />
                <Skeleton className="ml-auto h-2.5 w-20" />
              </div>
            </td>
          ))}
          <td className="p-3">
            <div className="ml-auto space-y-1.5">
              <Skeleton className="ml-auto h-3.5 w-20" />
              <Skeleton className="ml-auto h-2.5 w-14" />
            </div>
          </td>
          <td className="p-3">
            <Skeleton className="ml-auto h-7 w-16 rounded-lg" />
          </td>
        </tr>
      ))}
    </>
  );
}

export function CustomerIntentTable({ query }: { query: string }) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [channel, setChannel] = useState<EngagementChannelFilter>("ALL");
  const [sort, setSort] = useState<EngagementCustomerSort>("activity");
  const [data, setData] = useState<CartWishlistCustomersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerEngagementRow | null>(null);
  const [itemsOpen, setItemsOpen] = useState(false);
  const search = useDebouncedValue(searchInput.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [search, query, channel, sort]);

  useEffect(() => {
    setPage(1);
  }, [activeStore]);

  useEffect(() => {
    setItemsOpen(false);
  }, [query, activeStore]);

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
    const endpoint = `/dashboard/analytics/cart-wishlist/customers?${params.toString()}${
      query ? `&${query.slice(1)}` : ""
    }`;

    api
      .get(endpoint)
      .then((res) => {
        if (!active) return;
        const next = res.data.data as CartWishlistCustomersResponse;
        if (next.total > 0 && page > next.totalPages) {
          setPage(next.totalPages);
          return;
        }
        setData(next);
        setLoading(false);
        setSelectedCustomer((current) => {
          if (!current) return null;
          return (
            next.customers.find((customer) => customer.id === current.id) ??
            current
          );
        });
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

  const customers = data?.customers ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const hasFilters =
    search.length > 0 || channel !== "ALL" || sort !== "activity";

  const clearFilters = () => {
    setSearchInput("");
    setChannel("ALL");
    setSort("activity");
  };

  const viewItems = (customer: CustomerEngagementRow) => {
    setSelectedCustomer(customer);
    setItemsOpen(true);
  };

  return (
    <>
      <Card className="overflow-hidden border-border shadow-sm">
        <CardHeader className="border-b border-border/70 pb-3">
          <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            Shopper-level cart and wishlist intent
            <InfoTooltip label="About shopper-level intent">
              Every shopper with cart lines or wishlist saves appears once, so
              combined totals never double-count someone using both channels.
              Channel columns show where their interest sits and how long entries
              have been held. Open a shopper to inspect every line and save.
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
              placeholder="Search by customer name or email..."
              aria-label="Search shoppers with cart or wishlist activity"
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
              aria-label="Filter shoppers by channel"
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
                setSort(event.target.value as EngagementCustomerSort)
              }
              aria-label="Sort shoppers"
              className={selectClass}
            >
              <option value="activity">Most active</option>
              <option value="value">Highest value</option>
              <option value="age">Longest held</option>
              <option value="recent">Recently active</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>

        <CardContent className="p-0">
          {error ? (
            <WidgetError
              label="shopper cart and wishlist data"
              onRetry={() => setRefreshKey((key) => key + 1)}
            />
          ) : !loading && customers.length === 0 ? (
            <EmptyState
              icon={hasFilters ? UserRoundSearch : Users}
              title={
                hasFilters
                  ? "No matching shoppers"
                  : "No shoppers with cart or wishlist activity"
              }
              description={
                hasFilters
                  ? "Try a different search, channel or sort, or clear the filters."
                  : "Shoppers who add items to Marketplace carts, Storefront carts or wishlists will appear here."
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
                <table className="w-full min-w-[1260px] text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th
                        scope="col"
                        className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                      >
                        Shopper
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
                        Overall intent
                      </th>
                      <th
                        scope="col"
                        className="border-l border-border/70 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                      >
                        Last active
                      </th>
                      <th
                        scope="col"
                        className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                      >
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <CustomersTableSkeleton rows={Math.min(limit, 10)} />
                    ) : (
                      customers.map((customer) => (
                        <tr
                          key={customer.id}
                          className="border-b border-border/50 align-top transition last:border-0 hover:bg-muted/30"
                        >
                          <td className="p-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <Avatar className="h-9 w-9 shrink-0">
                                {customer.avatar && (
                                  <AvatarImage
                                    src={customer.avatar}
                                    alt={customer.name}
                                  />
                                )}
                                <AvatarFallback className="text-[11px] font-semibold">
                                  {getInitials(customer.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <p
                                  title={customer.name}
                                  className="max-w-[200px] truncate text-xs font-semibold text-foreground"
                                >
                                  {customer.name}
                                </p>
                                <p
                                  title={customer.email}
                                  className="mt-0.5 max-w-[220px] truncate text-[11px] text-muted-foreground"
                                >
                                  {customer.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="border-l border-border/50 p-3 text-right">
                            <CustomerChannelCell stat={customer.marketplace} />
                          </td>
                          <td className="border-l border-border/50 p-3 text-right">
                            <CustomerChannelCell stat={customer.storefront} />
                          </td>
                          <td className="border-l border-border/50 p-3 text-right">
                            <CustomerChannelCell
                              stat={customer.wishlist}
                              isWishlist
                            />
                          </td>
                          <td className="border-l border-border/50 bg-muted/20 p-3 text-right">
                            <div className="space-y-0.5 text-xs tabular-nums">
                              <p className="font-semibold text-foreground">
                                {formatNumber(customer.total.entries)}{" "}
                                {customer.total.entries === 1
                                  ? "entry"
                                  : "entries"}{" "}
                                · {formatNumber(customer.total.products)}{" "}
                                {customer.total.products === 1
                                  ? "product"
                                  : "products"}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {formatCurrency(customer.total.totalValue)} total
                                value
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                Max held {formatNumber(customer.total.maxDays)}{" "}
                                {customer.total.maxDays === 1 ? "day" : "days"}
                              </p>
                            </div>
                          </td>
                          <td className="border-l border-border/50 p-3 text-right">
                            {customer.total.lastActivityAt ? (
                              <div
                                title={formatDateTime(
                                  customer.total.lastActivityAt,
                                )}
                                className="space-y-0.5 text-xs tabular-nums"
                              >
                                <p className="text-foreground">
                                  {formatRelativeTime(
                                    customer.total.lastActivityAt,
                                  )}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {formatDate(customer.total.lastActivityAt)}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => viewItems(customer)}
                              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-border bg-background px-2 text-[11px] font-medium text-foreground transition hover:bg-muted focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                              View items
                              <ChevronRight className="h-3 w-3" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {!loading && (
                <PaginationBar
                  label="shoppers"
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

      <CustomerItemsSheet
        customer={selectedCustomer}
        open={itemsOpen}
        onOpenChange={setItemsOpen}
        query={query}
      />
    </>
  );
}
