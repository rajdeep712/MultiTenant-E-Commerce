"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import { useWidget } from "@/hooks/use-widget";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  getInitials,
} from "@/lib/format";
import type { AnalyticsTopCustomers } from "@/lib/analytics-types";

export function CustomerPerformanceTable({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsTopCustomers>(
    `/dashboard/analytics/top-customers?limit=10${
      query ? `&${query.slice(1)}` : ""
    }`,
  );

  const customers = data?.customers ?? [];

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Top Customers
          <InfoTooltip label="About top customers">
            Customers ranked by valid order revenue in the selected period.
            Average order value and last order date use the same period.
          </InfoTooltip>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="top customers" onRetry={retry} />
        ) : customers.length === 0 ? (
          <div className="flex h-[260px] items-center justify-center">
            <EmptyState
              icon={Users}
              title="No customers in range"
              description="Try widening the date range."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 text-right font-medium">Orders</th>
                  <th className="pb-2 text-right font-medium">Revenue</th>
                  <th className="pb-2 text-right font-medium">Avg Order</th>
                  <th className="pb-2 text-right font-medium">Last Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customers.map((customer) => (
                  <tr key={customer.id} className="text-xs">
                    <td className="py-3 pr-4">
                      <Link
                        href={`/customers/${customer.id}`}
                        className="flex min-w-[240px] items-center gap-3 rounded-lg transition hover:opacity-80"
                      >
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">
                            {getInitials(customer.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {customer.name}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {customer.email}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {formatNumber(customer.orders)}
                    </td>
                    <td className="py-3 text-right font-semibold text-foreground">
                      {formatCurrency(customer.revenue)}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {formatCurrency(customer.averageOrderValue)}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {customer.lastOrderAt
                        ? formatDate(customer.lastOrderAt)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
