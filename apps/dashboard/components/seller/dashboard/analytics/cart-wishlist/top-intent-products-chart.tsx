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

interface TopIntentProductsChartProps {
  data: CartWishlistSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function TopIntentProductsChart({
  data,
  loading,
  error,
  onRetry,
}: TopIntentProductsChartProps) {
  const rows = [...(data?.topProducts ?? [])]
    .sort(
      (a, b) =>
        b.combined.entries - a.combined.entries ||
        b.combined.customers - a.combined.customers,
    )
    .slice(0, 7)
    .map((product) => ({
      name:
        product.title.length > 25
          ? `${product.title.slice(0, 24)}...`
          : product.title,
      fullTitle: product.title,
      marketplace: product.marketplace.entries,
      storefront: product.storefront.entries,
      wishlist: product.wishlist.entries,
    }));
  const hasData = rows.some(
    (row) => row.marketplace + row.storefront + row.wishlist > 0,
  );

  return (
    <ChartCard
      title="Most engaged products"
      helpText="The products with the most combined cart lines and wishlist saves. Wishlist saves are product-level; cart lines are per variant and size."
      loading={loading}
      error={error}
      onRetry={onRetry}
      skeletonHeight={270}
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
        <div className="flex h-[230px] items-center justify-center">
          <EmptyState
            title="No product interest yet"
            description="Products added to carts or wishlists will be ranked here."
          />
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={230}>
          <BarChart
            data={rows}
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
              allowDecimals={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={150}
              tick={{ ...AXIS_TICK, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              cursor={{ fill: "var(--muted)", opacity: 0.4 }}
              labelFormatter={(_, payload) =>
                payload?.[0]?.payload?.fullTitle ?? ""
              }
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
                stackId="entries"
                fill={series.color}
                barSize={15}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
