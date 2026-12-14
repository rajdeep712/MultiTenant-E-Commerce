"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { SalesOriginRow } from "@/lib/analytics-types";
import {
  CHANNEL_COLORS,
  CHANNEL_FALLBACK_COLOR,
  CHANNEL_LABELS,
} from "@/components/seller/dashboard/analytics/channel-meta";

export function OriginSplitCard({
  query,
  endpoint = "/dashboard/analytics/sales-summary",
}: {
  query: string;
  endpoint?: string;
}) {
  const { data, loading, error, retry } = useWidget<{
    byOrigin: SalesOriginRow[];
  }>(`${endpoint}${query}`);

  const rows = data?.byOrigin ?? [];
  const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-foreground">
          Sales Channels
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="sales channels" onRetry={retry} />
        ) : rows.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center">
            <EmptyState
              title="No sales in range"
              description="Try widening the date range."
            />
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            {rows.map((row) => (
              <div key={row.origin} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        background:
                          CHANNEL_COLORS[row.origin] ?? CHANNEL_FALLBACK_COLOR,
                      }}
                    />
                    {CHANNEL_LABELS[row.origin] ?? row.origin}
                  </span>
                  <span className="text-xs font-semibold text-foreground">
                    {formatCurrency(row.revenue)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${
                        totalRevenue > 0
                          ? (row.revenue / totalRevenue) * 100
                          : 0
                      }%`,
                      background:
                        CHANNEL_COLORS[row.origin] ?? CHANNEL_FALLBACK_COLOR,
                    }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {formatNumber(row.orders)} orders ·{" "}
                  {totalRevenue > 0
                    ? Math.round((row.revenue / totalRevenue) * 100)
                    : 0}
                  % of revenue
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
