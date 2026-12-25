"use client";

import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, Users, X } from "lucide-react";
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
  OrderAcceptanceCustomersResponse,
  OrderRetentionCustomerRow,
  OrderRetentionSort,
  OrderRetentionStatusFilter,
} from "@/lib/order-acceptance-analytics-types";
import { RETENTION_STATUS_META } from "./constants";

const selectClass =
  "h-8 rounded-lg border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring";

function StatusDetail({ customer }: { customer: OrderRetentionCustomerRow }) {
  if (customer.status === "RECOVERED") {
    return (
      <p className="mt-0.5 text-[10px] text-muted-foreground">
        {formatNumber(customer.validOrdersAfterLastCancel)} valid{" "}
        {customer.validOrdersAfterLastCancel === 1 ? "order" : "orders"} after
        latest cancellation
      </p>
    );
  }
  if (customer.status === "RETURNED_NOT_RETAINED") {
    return (
      <p className="mt-0.5 text-[10px] text-muted-foreground">
        {formatNumber(customer.ordersAfterLastCancel)} follow-up{" "}
        {customer.ordersAfterLastCancel === 1 ? "order" : "orders"} cancelled
        after latest cancellation
      </p>
    );
  }
  return (
    <p className="mt-0.5 text-[10px] text-muted-foreground">
      No order after first cancellation
    </p>
  );
}

function RetentionTableSkeleton({ rows }: { rows: number }) {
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
          {Array.from({ length: 5 }).map((__, index) => (
            <td key={index} className="p-3">
              <div className="ml-auto space-y-1.5">
                <Skeleton className="ml-auto h-3.5 w-24" />
                <Skeleton className="ml-auto h-2.5 w-32" />
              </div>
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function RetentionCustomersTable({ query }: { query: string }) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [status, setStatus] = useState<OrderRetentionStatusFilter>("ALL");
  const [sort, setSort] = useState<OrderRetentionSort>("recent");
  const [data, setData] =
    useState<OrderAcceptanceCustomersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const search = useDebouncedValue(searchInput.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [search, query, status, sort]);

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
      status,
      sort,
    });
    if (search) params.set("search", search);
    const endpoint = `/dashboard/analytics/order-acceptance/customers?${params.toString()}${
      query ? `&${query.slice(1)}` : ""
    }`;

    api
      .get(endpoint)
      .then((res) => {
        if (!active) return;
        const next = res.data.data as OrderAcceptanceCustomersResponse;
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
  }, [activeStore, page, limit, search, status, sort, query, refreshKey]);

  const customers = data?.customers ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const hasFilters = search.length > 0 || status !== "ALL" || sort !== "recent";

  const clearFilters = () => {
    setSearchInput("");
    setStatus("ALL");
    setSort("recent");
  };

  return (
    <Card className="overflow-hidden border-border shadow-sm">
      <CardHeader className="border-b border-border/70 pb-3">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Shoppers affected by seller cancellations
          <InfoTooltip label="About retention follow-up">
            Every shopper with at least one seller-cancelled order created in
            the selected period. Cohort status uses orders placed after the
            cancellation, even when those follow-up orders fall outside the
            selected range. Next order is the first order after the latest
            cancellation. Recovered revenue counts non-cancelled follow-up
            orders only.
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
            placeholder="Search affected shoppers by name or email..."
            aria-label="Search shoppers affected by seller cancellations"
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
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as OrderRetentionStatusFilter)
            }
            aria-label="Filter shoppers by retention status"
            className={selectClass}
          >
            <option value="ALL">All cohort statuses</option>
            <option value="RECOVERED">Recovered</option>
            <option value="RETURNED_NOT_RETAINED">Returned, not retained</option>
            <option value="NEVER_RETURNED">Never returned</option>
          </select>
          <select
            value={sort}
            onChange={(event) =>
              setSort(event.target.value as OrderRetentionSort)
            }
            aria-label="Sort affected shoppers"
            className={selectClass}
          >
            <option value="recent">Latest cancellation</option>
            <option value="value">Highest cancelled value</option>
            <option value="cancellations">Most cancellations</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>

      <CardContent className="p-0">
        {error ? (
          <WidgetError
            label="affected shopper retention data"
            onRetry={() => setRefreshKey((key) => key + 1)}
          />
        ) : !loading && customers.length === 0 ? (
          <EmptyState
            icon={hasFilters ? Search : Users}
            title={
              hasFilters
                ? "No matching shoppers"
                : "No shoppers affected by seller cancellations"
            }
            description={
              hasFilters
                ? "Try a different search, cohort status or sort, or clear the filters."
                : "Only shoppers with seller-cancelled orders in the selected date range appear here."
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
              <table className="w-full min-w-[1220px] text-sm">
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
                      Seller cancellations
                    </th>
                    <th
                      scope="col"
                      className="border-l border-border/70 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Last cancellation
                    </th>
                    <th
                      scope="col"
                      className="border-l border-border/70 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Cohort status
                    </th>
                    <th
                      scope="col"
                      className="border-l border-border/70 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Next order
                    </th>
                    <th
                      scope="col"
                      className="border-l border-border/70 bg-muted/30 p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Recovered revenue
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <RetentionTableSkeleton rows={Math.min(limit, 10)} />
                  ) : (
                    customers.map((customer) => {
                      const meta = RETENTION_STATUS_META[customer.status];
                      return (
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
                            <div className="space-y-0.5 text-xs tabular-nums">
                              <p className="font-semibold text-foreground">
                                {formatNumber(customer.sellerCancelledOrders)}{" "}
                                {customer.sellerCancelledOrders === 1
                                  ? "order"
                                  : "orders"}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {formatCurrency(customer.sellerCancelledValue)}{" "}
                                cancelled value
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                First cancel{" "}
                                {formatDate(customer.firstCancelledAt)}
                              </p>
                            </div>
                          </td>
                          <td className="border-l border-border/50 p-3 text-right">
                            <div className="space-y-0.5 text-xs">
                              <p
                                title={customer.lastReason}
                                className="ml-auto max-w-[210px] truncate text-foreground"
                              >
                                {customer.lastReason}
                              </p>
                              <p
                                title={formatDateTime(
                                  customer.lastCancelledAt,
                                )}
                                className="text-[10px] tabular-nums text-muted-foreground"
                              >
                                {formatDate(customer.lastCancelledAt)} ·{" "}
                                {formatRelativeTime(customer.lastCancelledAt)}
                              </p>
                            </div>
                          </td>
                          <td className="border-l border-border/50 p-3 text-right">
                            <span
                              className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            <StatusDetail customer={customer} />
                          </td>
                          <td className="border-l border-border/50 p-3 text-right">
                            {customer.nextOrderAt ? (
                              <div
                                title={formatDateTime(customer.nextOrderAt)}
                                className="space-y-0.5 text-xs tabular-nums"
                              >
                                <p className="text-foreground">
                                  {formatDate(customer.nextOrderAt)}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {formatRelativeTime(customer.nextOrderAt)}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </td>
                          <td className="border-l border-border/50 bg-muted/20 p-3 text-right">
                            {customer.revenueAfterLastCancel > 0 ? (
                              <div className="space-y-0.5 text-xs tabular-nums">
                                <p className="font-semibold text-foreground">
                                  {formatCurrency(
                                    customer.revenueAfterLastCancel,
                                  )}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {formatNumber(
                                    customer.validOrdersAfterLastCancel,
                                  )}{" "}
                                  valid{" "}
                                  {customer.validOrdersAfterLastCancel === 1
                                    ? "order"
                                    : "orders"}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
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
  );
}
