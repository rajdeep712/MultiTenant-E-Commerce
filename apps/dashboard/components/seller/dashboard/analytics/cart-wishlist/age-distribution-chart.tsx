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
import { formatNumber } from "@/lib/format";
import type { CartWishlistSummary } from "@/lib/cart-wishlist-analytics-types";
import { AXIS_TICK, ChartCard, TOOLTIP_STYLE } from "../shared";

const SERIES = [
  {
    key: "marketplace",
    label: "Marketplace cart",
    color: "var(--chart-1)",
  },
  {
    key: "storefront",
    label: "Storefront cart",
    color: "var(--chart-2)",
  },
  {
    key: "wishlist",
    label: "Wishlist",
    color: "var(--chart-3)",
  },
] as const;

interface AgeDistributionChartProps {
  data: CartWishlistSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function AgeDistributionChart({
  data,
  loading,
  error,
  onRetry,
}: AgeDistributionChartProps) {
  const buckets = data?.ageBuckets ?? [];
  const hasData = buckets.some((bucket) => bucket.total > 0);

  return (
    <ChartCard
      title="How long items have been held"
      helpText="Age is measured from when each cart line or wishlist save was added to now. Hover a bar to see how many entries sit in each age band and channel."
      loading={loading}
      error={error}
      onRetry={onRetry}
      skeletonHeight={260}
      contentClassName="pt-0"
    >
      <div className="mb-3 flex flex-wrap gap-3">
        {SERIES.map((series) => (
          <span
            key={series.key}
            className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: series.color }}
            />
            {series.label}
          </span>
        ))}
      </div>

      {!hasData ? (
        <div className="flex h-[220px] items-center justify-center">
          <EmptyState
            title="Nothing held yet"
            description="Add items to a cart or wishlist to see holding-time buckets."
          />
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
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
              interval={0}
            />
            <YAxis
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={32}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              cursor={{ fill: "var(--muted)", opacity: 0.4 }}
              formatter={(value, name) => [
                formatNumber(Number(value)),
                String(name),
              ]}
            />
            {SERIES.map((series) => (
              <Bar
                key={series.key}
                dataKey={series.key}
                name={series.label}
                stackId="age"
                fill={series.color}
                barSize={34}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
