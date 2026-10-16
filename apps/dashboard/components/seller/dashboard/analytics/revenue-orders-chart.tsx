"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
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
import type { AnalyticsRevenueTrend } from "@/lib/analytics-types";
import {
  AXIS_TICK,
  ChartCard,
  TOOLTIP_STYLE,
  compactMoney,
  compactNumber,
} from "./shared";

type MetricKey = "revenue" | "orders" | "visitors";

const METRICS: { key: MetricKey; label: string }[] = [
  { key: "revenue", label: "Revenue" },
  { key: "orders", label: "Orders" },
  { key: "visitors", label: "Visitors" },
];

export function RevenueOrdersChart({ query }: { query: string }) {
  const [metric, setMetric] = useState<MetricKey>("revenue");
  const { data, loading, error, retry } = useWidget<AnalyticsRevenueTrend>(
    `/dashboard/analytics/revenue-trend${query}`,
  );

  const badge = (
    <Badge variant="secondary" className="text-[10px] capitalize">
      {loading || !data ? "…" : data.granularity}
    </Badge>
  );

  const points = data?.points ?? [];

  return (
    <ChartCard
      title="Revenue & Orders"
      badge={badge}
      loading={loading}
      error={error}
      onRetry={retry}
      skeletonHeight={260}
      contentClassName="pt-0"
    >
      <div className="mb-3 flex gap-1">
        {METRICS.map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => setMetric(option.key)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              metric === option.key
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:bg-muted/60"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {points.length === 0 ? (
        <EmptyState
          title="No data in range"
          description="Try widening the date range."
        />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart
            data={points}
            margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient
                id="analyticsMetricGrad"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="var(--chart-1)"
                  stopOpacity={0.3}
                />
                <stop
                  offset="100%"
                  stopColor="var(--chart-1)"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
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
              width={52}
              tickFormatter={(value: number) =>
                metric === "revenue"
                  ? compactMoney(value)
                  : compactNumber(value)
              }
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value) => [
                metric === "revenue"
                  ? formatCurrency(Number(value))
                  : formatNumber(Number(value)),
                METRICS.find((m) => m.key === metric)?.label ?? "",
              ]}
            />
            <Area
              type="monotone"
              dataKey={metric}
              stroke="var(--chart-1)"
              strokeWidth={2}
              fill="url(#analyticsMetricGrad)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
