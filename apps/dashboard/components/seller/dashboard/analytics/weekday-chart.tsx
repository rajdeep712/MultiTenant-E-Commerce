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
import type { AnalyticsWeekday } from "@/lib/analytics-types";
import { AXIS_TICK, ChartCard, TOOLTIP_STYLE, compactMoney } from "./shared";

export function WeekdayChart({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsWeekday>(
    `/dashboard/analytics/weekday${query}`,
  );

  const days = data?.days ?? [];
  const hasData = days.some((day) => day.orders > 0);

  return (
    <ChartCard
      title="Sales by Day of Week"
      loading={loading}
      error={error}
      onRetry={retry}
      skeletonHeight={240}
      contentClassName="pt-0"
    >
      {!hasData ? (
        <div className="flex h-[240px] items-center justify-center">
          <EmptyState
            title="No sales data"
            description="Try widening the date range."
          />
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <BarChart
            data={days}
            margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              vertical={false}
            />
            <XAxis
              dataKey="day"
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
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
                  item?.payload?.orders ?? 0,
                )} orders`,
                "Revenue",
              ]}
            />
            <Bar
              dataKey="revenue"
              fill="var(--chart-1)"
              radius={[4, 4, 0, 0]}
              barSize={32}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
