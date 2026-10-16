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
import type { AnalyticsTopProducts } from "@/lib/analytics-types";
import {
  AXIS_TICK,
  CHART_COLORS,
  ChartCard,
  TOOLTIP_STYLE,
  compactMoney,
} from "./shared";

const shorten = (value: string, max = 18) =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

export function TopProductsChart({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsTopProducts>(
    `/dashboard/analytics/top-products?limit=5${query ? `&${query.slice(1)}` : ""}`,
  );

  const products = data?.products ?? [];
  const chartData = products.map((product) => ({
    name: shorten(product.title),
    fullTitle: product.title,
    revenue: product.revenue,
    unitsSold: product.unitsSold,
  }));

  return (
    <ChartCard
      title="Top Products"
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
