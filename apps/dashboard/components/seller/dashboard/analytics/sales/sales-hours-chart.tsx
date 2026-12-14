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
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsSalesHours } from "@/lib/analytics-types";
import { AXIS_TICK, ChartCard, TOOLTIP_STYLE, compactMoney } from "../shared";

export function SalesHoursChart({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsSalesHours>(
    `/dashboard/analytics/sales-hours${query}`,
  );

  const points = data?.points ?? [];
  const hasData = points.some((point) => point.orders > 0);
  const busiest = points.reduce(
    (best, point) => (point.orders > best.orders ? point : best),
    points[0] ?? { hour: 0, label: "00", orders: 0, revenue: 0 },
  );

  return (
    <ChartCard
      title="Sales by Hour (UTC)"
      badge={
        hasData ? (
          <span className="text-[10px] font-medium text-muted-foreground">
            Busiest: {busiest.label}:00
          </span>
        ) : undefined
      }
      loading={loading}
      error={error}
      onRetry={retry}
      skeletonHeight={240}
      contentClassName="pt-0"
    >
      {!hasData ? (
        <div className="flex h-[240px] items-center justify-center">
          <EmptyState
            title="No orders in range"
            description="Try widening the date range."
          />
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={240}>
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
              interval={3}
            />
            <YAxis
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={44}
              tickFormatter={(value: number) => compactMoney(value)}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              cursor={{ fill: "var(--muted)", opacity: 0.4 }}
              labelFormatter={(label) => `${label}:00–${label}:59 UTC`}
              formatter={(value, _name, item) => [
                `${formatCurrency(Number(value))} · ${formatNumber(
                  item?.payload?.orders ?? 0,
                )} orders`,
                "Revenue",
              ]}
            />
            <Bar
              dataKey="revenue"
              fill="var(--chart-2)"
              radius={[3, 3, 0, 0]}
              barSize={10}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
