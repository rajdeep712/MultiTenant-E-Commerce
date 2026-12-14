"use client";

import { format, parseISO } from "date-fns";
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
import type {
  AnalyticsDailyStats,
  DailyTrafficPoint,
} from "@/lib/analytics-types";
import {
  AXIS_TICK,
  ChartCard,
  TOOLTIP_STYLE,
  compactNumber,
} from "@/components/seller/dashboard/analytics/shared";

type DailyTrafficScope = "total" | "storefront";

type DailyMetricKey =
  | "visitors"
  | "pageViews"
  | "storefrontVisitors"
  | "storefrontPageViews";

interface DailyLineChartProps {
  title: string;
  helpText: string;
  dataKey: DailyMetricKey;
  color: string;
  points: DailyTrafficPoint[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

function DailyLineChart({
  title,
  helpText,
  dataKey,
  color,
  points,
  loading,
  error,
  onRetry,
}: DailyLineChartProps) {
  return (
    <ChartCard
      title={title}
      helpText={helpText}
      badge={
        <Badge variant="secondary" className="text-[10px] capitalize">
          Daily
        </Badge>
      }
      loading={loading}
      error={error}
      onRetry={onRetry}
      skeletonHeight={260}
      contentClassName="pt-0"
    >
      {points.length === 0 ? (
        <EmptyState
          title="No daily traffic"
          description="Traffic appears once visitors browse."
        />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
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
              dataKey="date"
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
              tickFormatter={(value: string) =>
                format(parseISO(value), "d MMM")
              }
            />
            <YAxis
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={48}
              allowDecimals={false}
              tickFormatter={(value: number) => compactNumber(value)}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(value) =>
                format(parseISO(String(value)), "d MMM yyyy")
              }
              formatter={(value) => formatNumber(Number(value))}
            />
            <Line
              type="monotone"
              dataKey={dataKey}
              name={title}
              stroke={color}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export function DailyTrafficCharts({
  query,
  scope,
}: {
  query: string;
  scope: DailyTrafficScope;
}) {
  const { data, loading, error, retry } = useWidget<AnalyticsDailyStats>(
    `/dashboard/analytics/daily-stats${query}`,
  );

  const points = data?.points ?? [];
  const storefront = scope === "storefront";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DailyLineChart
        title={storefront ? "Storefront Daily Visitors" : "Daily Visitors"}
        helpText={
          storefront
            ? "Unique visitors on your branded storefront each day over the selected period. Marketplace activity is excluded."
            : "Unique visitors across marketplace and storefront channels each day over the selected period."
        }
        dataKey={storefront ? "storefrontVisitors" : "visitors"}
        color="var(--chart-1)"
        points={points}
        loading={loading}
        error={error}
        onRetry={retry}
      />
      <DailyLineChart
        title={
          storefront ? "Storefront Daily Page Views" : "Daily Page Views"
        }
        helpText={
          storefront
            ? "Page views on your branded storefront each day over the selected period. Marketplace activity is excluded."
            : "Page views across marketplace and storefront channels each day over the selected period."
        }
        dataKey={storefront ? "storefrontPageViews" : "pageViews"}
        color="var(--chart-2)"
        points={points}
        loading={loading}
        error={error}
        onRetry={retry}
      />
    </div>
  );
}
