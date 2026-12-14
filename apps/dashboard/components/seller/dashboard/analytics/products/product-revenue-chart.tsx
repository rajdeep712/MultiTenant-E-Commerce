"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsProductSummary } from "@/lib/analytics-types";
import {
  AXIS_TICK,
  CHART_COLORS,
  ChartCard,
  TOOLTIP_STYLE,
  compactMoney,
} from "@/components/seller/dashboard/analytics/shared";

const shorten = (value: string, max = 18) =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

export function ProductRevenueChart({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsProductSummary>(
    `/dashboard/analytics/product-summary?limit=5${
      query ? `&${query.slice(1)}` : ""
    }`,
  );

  const chartData = (data?.products ?? [])
    .filter((product) => product.revenue > 0)
    .slice(0, 5)
    .map((product) => ({
      name: shorten(product.title),
      fullTitle: product.title,
      revenue: product.revenue,
      unitsSold: product.unitsSold,
    }));

  return (
    <ChartCard
      title="Top Products by Revenue"
      helpText="Products ranked by item revenue in the selected period. Product views and clicks are tracked separately and do not affect this ranking."
      loading={loading}
      error={error}
      onRetry={retry}
      skeletonHeight={260}
      contentClassName="pt-0"
    >
      {chartData.length === 0 ? (
        <div className="flex h-[260px] items-center justify-center">
          <EmptyState
            title="No product sales"
            description="Try widening the date range."
          />
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 12, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              horizontal={false}
            />
            <XAxis
              type="number"
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value: number) => compactMoney(value)}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={110}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value, _name, item) => [
                `${formatCurrency(Number(value))} · ${formatNumber(
                  item?.payload?.unitsSold ?? 0,
                )} units`,
                item?.payload?.fullTitle ?? "",
              ]}
            />
            <Bar dataKey="revenue" radius={[0, 4, 4, 0]} barSize={22}>
              {chartData.map((entry, index) => (
                <Cell
                  key={entry.fullTitle}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
