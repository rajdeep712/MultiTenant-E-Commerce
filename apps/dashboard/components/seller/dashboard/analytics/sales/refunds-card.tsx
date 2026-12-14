"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsRefunds } from "@/lib/analytics-types";
import { AXIS_TICK, ChartCard, TOOLTIP_STYLE, compactMoney } from "../shared";

export function RefundsCard({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsRefunds>(
    `/dashboard/analytics/refunds${query}`,
  );

  const points = data?.points ?? [];
  const reasons = data?.reasons ?? [];
  const hasData = (data?.totalCount ?? 0) > 0;

  const badge = (
    <Badge variant="secondary" className="text-[10px] capitalize">
      {loading || !data ? "…" : data.granularity}
    </Badge>
  );

  return (
    <ChartCard
      title="Refunds"
      badge={badge}
      loading={loading}
      error={error}
      onRetry={retry}
      skeletonHeight={240}
      contentClassName="pt-0"
    >
      <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-lg font-bold text-foreground">
          {formatCurrency(data?.totalAmount ?? 0)}
        </span>
        <span className="text-xs text-muted-foreground">
          refunded across {formatNumber(data?.totalCount ?? 0)} refunds
        </span>
      </div>

      {!hasData ? (
        <div className="flex h-[220px] items-center justify-center">
          <EmptyState
            title="No refunds in range"
            description="No money was refunded in this period."
          />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={points}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={48}
                tickFormatter={(value: number) => compactMoney(value)}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                formatter={(value, _name, item) => [
                  `${formatCurrency(Number(value))} · ${formatNumber(
                    item?.payload?.count ?? 0,
                  )} refunds`,
                  "Refunded",
                ]}
              />
              <Bar
                dataKey="amount"
                fill="var(--chart-5)"
                radius={[4, 4, 0, 0]}
                barSize={22}
              />
            </BarChart>
          </ResponsiveContainer>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground">Top reasons</p>
            {reasons.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No reasons were recorded.
              </p>
            ) : (
              reasons.map((reason) => (
                <div
                  key={reason.reason}
                  className="flex items-start justify-between gap-3 rounded-lg bg-muted/40 px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-foreground">
                      {reason.reason}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatNumber(reason.count)} refunds
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-foreground">
                    {formatCurrency(reason.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
