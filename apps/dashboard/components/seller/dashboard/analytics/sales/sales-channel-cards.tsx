"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type {
  AnalyticsSalesSummary,
  SalesOriginPerformance,
} from "@/lib/analytics-types";
import {
  CHANNEL_COLORS,
  CHANNEL_FALLBACK_COLOR,
  CHANNEL_LABELS,
} from "@/components/seller/dashboard/analytics/channel-meta";

function ChannelStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

function ChannelPerformance({
  row,
  totalRevenue,
}: {
  row: SalesOriginPerformance;
  totalRevenue: number;
}) {
  const color = CHANNEL_COLORS[row.origin] ?? CHANNEL_FALLBACK_COLOR;
  const share =
    totalRevenue > 0 ? Math.round((row.revenue / totalRevenue) * 100) : 0;

  return (
    <div className="rounded-xl border border-border bg-muted/20 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: color }}
          />
          <div>
            <p className="text-sm font-semibold text-foreground">
              {CHANNEL_LABELS[row.origin] ?? row.origin}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {formatNumber(row.orders)} orders · {share}% of revenue
            </p>
          </div>
        </div>
        <p className="text-right text-[11px] text-muted-foreground">
          Net{" "}
          <span className="font-semibold text-foreground">
            {formatCurrency(row.netRevenue)}
          </span>
        </p>
      </div>

      <div className="mt-4">
        <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          Gross revenue
        </p>
        <p className="text-xl font-bold text-foreground">
          {formatCurrency(row.revenue)}
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full"
            style={{ width: `${share}%`, background: color }}
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        <ChannelStat
          label="Avg order value"
          value={formatCurrency(row.averageOrderValue)}
        />
        <ChannelStat label="Units sold" value={formatNumber(row.unitsSold)} />
        <ChannelStat
          label="Discounts"
          value={formatCurrency(row.discountTotal)}
        />
        <ChannelStat
          label="Refunded"
          value={formatCurrency(row.refundedAmount)}
        />
        <ChannelStat
          label="Cancelled"
          value={formatNumber(row.cancelledOrders)}
        />
        <ChannelStat
          label="Cancellation rate"
          value={`${row.cancellationRate.toFixed(1)}%`}
        />
      </div>
    </div>
  );
}

export function SalesChannelCards({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsSalesSummary>(
    `/dashboard/analytics/sales-summary${query}`,
  );

  const rows = data?.byOrigin ?? [];
  const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-foreground">
          Channel Performance
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        {loading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <Skeleton key={index} className="h-[250px] w-full rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="channel performance" onRetry={retry} />
        ) : rows.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center">
            <EmptyState
              title="No sales in range"
              description="Try widening the date range."
            />
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {rows.map((row) => (
              <ChannelPerformance
                key={row.origin}
                row={row}
                totalRevenue={totalRevenue}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
