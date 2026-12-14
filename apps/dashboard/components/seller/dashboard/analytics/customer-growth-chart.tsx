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
import { formatNumber } from "@/lib/format";
import type { AnalyticsCustomerGrowth } from "@/lib/analytics-types";
import { AXIS_TICK, ChartCard, TOOLTIP_STYLE } from "./shared";

const SERIES = [
  { key: "newCustomers", label: "New", color: "var(--chart-1)" },
  { key: "returningCustomers", label: "Returning", color: "var(--chart-3)" },
] as const;

export function CustomerGrowthChart({
  query,
  helpText = "New customers placed their first order in that period; returning customers had already ordered before it.",
}: {
  query: string;
  helpText?: string;
}) {
  const { data, loading, error, retry } = useWidget<AnalyticsCustomerGrowth>(
    `/dashboard/analytics/customer-growth${query}`,
  );

  const badge = (
    <Badge variant="secondary" className="text-[10px] capitalize">
      {loading || !data ? "…" : data.granularity}
    </Badge>
  );

  const points = data?.points ?? [];
  const hasData = points.some(
    (point) => point.newCustomers + point.returningCustomers > 0,
  );

  return (
    <ChartCard
      title="New vs Returning Customers"
      helpText={helpText}
      badge={badge}
      loading={loading}
      error={error}
      onRetry={retry}
      skeletonHeight={248}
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
            title="No customer activity"
            description="Try widening the date range."
          />
        </div>
      ) : (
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
              width={36}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              cursor={{ fill: "var(--muted)", opacity: 0.4 }}
              formatter={(value) => formatNumber(Number(value))}
            />
            {SERIES.map((series) => (
              <Bar
                key={series.key}
                dataKey={series.key}
                name={series.label}
                stackId="customers"
                fill={series.color}
                radius={[2, 2, 0, 0]}
                barSize={22}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
