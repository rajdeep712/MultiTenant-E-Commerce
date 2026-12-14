"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { useWidget } from "@/hooks/use-widget";
import { formatNumber } from "@/lib/format";
import type { AnalyticsTraffic } from "@/lib/analytics-types";
import { AXIS_TICK, ChartCard, TOOLTIP_STYLE, compactNumber } from "./shared";

const ALL_SERIES = [
  { key: "visitors", label: "Visitors", color: "var(--chart-1)" },
  { key: "pageViews", label: "Page views", color: "var(--chart-2)" },
  { key: "orders", label: "Orders", color: "var(--chart-3)" },
] as const;

export function TrafficChart({
  query,
  showOrders = true,
}: {
  query: string;
  showOrders?: boolean;
}) {
  const { data, loading, error, retry } = useWidget<AnalyticsTraffic>(
    `/dashboard/analytics/traffic${query}`,
  );
  const SERIES = showOrders
    ? ALL_SERIES
    : ALL_SERIES.filter((series) => series.key !== "orders");

  const badge = (
    <Badge variant="secondary" className="text-[10px] capitalize">
      {loading || !data ? "…" : data.granularity}
    </Badge>
  );

  const points = data?.points ?? [];

  return (
    <ChartCard
      title="Traffic"
      badge={badge}
      loading={loading}
      error={error}
      onRetry={retry}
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

      {points.length === 0 ? (
        <EmptyState
          title="No traffic data"
          description="Try widening the date range."
        />
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <LineChart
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
              tickFormatter={(value: number) => compactNumber(value)}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value) => formatNumber(Number(value))}
            />
            {SERIES.map((series) => (
              <Line
                key={series.key}
                type="monotone"
                dataKey={series.key}
                name={series.label}
                stroke={series.color}
                strokeWidth={2}
                dot={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
