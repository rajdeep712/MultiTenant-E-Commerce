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
import { formatNumber } from "@/lib/format";
import type { AnalyticsOrderValue } from "@/lib/analytics-types";
import { AXIS_TICK, ChartCard, TOOLTIP_STYLE } from "./shared";

export function OrderValueChart({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsOrderValue>(
    `/dashboard/analytics/order-value${query}`,
  );

  const buckets = data?.buckets ?? [];
  const hasData = buckets.some((bucket) => bucket.count > 0);

  return (
    <ChartCard
      title="Order Value Distribution"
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
            data={buckets}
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
            />
            <YAxis
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={36}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              cursor={{ fill: "var(--muted)", opacity: 0.4 }}
              formatter={(value) => [formatNumber(Number(value)), "Orders"]}
            />
            <Bar
              dataKey="count"
              fill="var(--chart-2)"
              radius={[4, 4, 0, 0]}
              barSize={36}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
