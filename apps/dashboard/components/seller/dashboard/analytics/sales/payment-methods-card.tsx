"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsSalesSummary } from "@/lib/analytics-types";

export function PaymentMethodsCard({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsSalesSummary>(
    `/dashboard/analytics/sales-summary${query}`,
  );

  const rows = data?.paymentMethods ?? [];
  const totalOrders = rows.reduce((sum, row) => sum + row.orders, 0);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-foreground">
          Payment Methods
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="payment methods" onRetry={retry} />
        ) : rows.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center">
            <EmptyState
              title="No payments in range"
              description="Try widening the date range."
            />
          </div>
        ) : (
          <div className="space-y-3 pt-2">
            {rows.slice(0, 5).map((row) => (
              <div key={row.method} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium capitalize text-foreground">
                    {row.method.toLowerCase().replace(/_/g, " ")}
                  </span>
                  <span className="text-xs font-semibold text-foreground">
                    {formatNumber(row.orders)}
                    <span className="ml-1 font-normal text-muted-foreground">
                      orders
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{
                      width: `${
                        totalOrders > 0 ? (row.orders / totalOrders) * 100 : 0
                      }%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {formatCurrency(row.revenue)} revenue
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
