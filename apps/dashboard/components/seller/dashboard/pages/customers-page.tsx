"use client";

import { useEffect, useState } from "react";
import {
  ChevronRight,
  Search,
  Users,
  UserPlus,
  Repeat,
  IndianRupee,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { StatsCardsSkeleton } from "@/components/seller/dashboard/pages/stats-cards-grid";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { CustomerDetailDialog } from "@/components/seller/dashboard/customer-detail-dialog";
import { useWidget } from "@/hooks/use-widget";
import { usePaginatedCustomers } from "@/hooks/use-customers";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  getInitials,
} from "@/lib/format";
import type {
  CustomerListItem,
  CustomerMetrics,
} from "@/lib/dashboard-types";

function CustomersTableSkeleton({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="border-b border-border/50 last:border-0">
          <td className="p-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div>
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="mt-1.5 h-2.5 w-36" />
              </div>
            </div>
          </td>
          <td className="hidden p-3 sm:table-cell">
            <Skeleton className="h-3.5 w-8" />
          </td>
          <td className="hidden p-3 sm:table-cell">
            <Skeleton className="h-3.5 w-8" />
          </td>
          <td className="hidden p-3 md:table-cell">
            <Skeleton className="h-3.5 w-20" />
          </td>
          <td className="hidden p-3 lg:table-cell">
            <Skeleton className="h-3.5 w-20" />
          </td>
          <td className="hidden p-3 lg:table-cell">
            <Skeleton className="h-3.5 w-20" />
          </td>
          <td className="p-3">
            <Skeleton className="ml-auto h-4 w-4" />
          </td>
        </tr>
      ))}
    </>
  );
}

export function CustomersPage() {
  const [searchInput, setSearchInput] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerListItem | null>(null);
  const search = useDebouncedValue(searchInput.trim(), 300);
  const customers = usePaginatedCustomers(search);
  const metrics = useWidget<CustomerMetrics>("/dashboard/customer-metrics");

  const { setPage } = customers;
  useEffect(() => {
    setPage(1);
  }, [search, setPage]);

  const { current, loading, error, total, totalPages, page, limit } = customers;
  const rows = current?.customers ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Customers</h1>
          <p className="text-sm text-muted-foreground">
            Everyone who has ordered from your shop
          </p>
        </div>
      </div>

      {metrics.loading ? (
        <StatsCardsSkeleton />
      ) : metrics.error || !metrics.data ? (
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <WidgetError label="customer metrics" onRetry={metrics.retry} />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            label="Total Customers"
            value={formatNumber(metrics.data.total)}
            icon={Users}
          />
          <StatsCard
            label="New (30 days)"
            value={formatNumber(metrics.data.newThisMonth)}
            icon={UserPlus}
          />
          <StatsCard
            label="Repeat Customers"
            value={formatNumber(metrics.data.repeat)}
            icon={Repeat}
          />
          <StatsCard
            label="Gross Revenue"
            value={formatCurrency(metrics.data.grossRevenue)}
            icon={IndianRupee}
          />
        </div>
      )}

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search by customer name"
          className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
      </div>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          {error ? (
            <WidgetError label="customers" onRetry={customers.retry} />
          ) : !loading && rows.length === 0 ? (
            <EmptyState
              icon={Users}
              title={search ? "No matching customers" : "No customers yet"}
              description={
                search
                  ? "Try a different customer name."
                  : "Customers will appear here once they place an order."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Customer
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
                      Orders
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
                      Returns
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:table-cell">
                      Gross Spent
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                      Net Spent
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                      Last Order
                    </th>
                    <th className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <CustomersTableSkeleton rows={limit} />
                  ) : (
                    rows.map((c) => (
                      <tr
                        key={c.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`View customer ${c.name}`}
                        onClick={() => setSelectedCustomer(c)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedCustomer(c);
                          }
                        }}
                        className="cursor-pointer border-b border-border/50 last:border-0 transition hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarFallback className="text-[11px] font-semibold text-foreground">
                                {getInitials(c.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-foreground">
                                {c.name}
                              </p>
                              <p className="truncate text-[10px] text-muted-foreground">
                                {c.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden p-3 text-xs font-semibold text-foreground sm:table-cell">
                          {formatNumber(c.orders)}
                        </td>
                        <td className="hidden p-3 text-xs sm:table-cell">
                          <span
                            className={
                              c.returns > 0
                                ? "font-semibold text-foreground"
                                : "text-muted-foreground"
                            }
                          >
                            {formatNumber(c.returns)}
                          </span>
                        </td>
                        <td className="hidden p-3 text-xs font-semibold text-foreground md:table-cell">
                          {formatCurrency(c.grossSpent)}
                        </td>
                        <td className="hidden p-3 text-xs text-muted-foreground lg:table-cell">
                          {formatCurrency(c.netSpent)}
                        </td>
                        <td className="hidden p-3 text-xs text-muted-foreground lg:table-cell">
                          {formatDate(c.lastOrderAt)}
                        </td>
                        <td className="p-3 text-right">
                          <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          <PaginationBar
            label="customers"
            page={page}
            limit={limit}
            total={total}
            totalPages={totalPages}
            onPageChange={customers.setPage}
            onLimitChange={customers.setLimit}
          />
        </CardContent>
      </Card>

      {selectedCustomer && (
        <CustomerDetailDialog
          customer={selectedCustomer}
          open={Boolean(selectedCustomer)}
          onOpenChange={(open) => {
            if (!open) setSelectedCustomer(null);
          }}
        />
      )}
    </div>
  );
}
