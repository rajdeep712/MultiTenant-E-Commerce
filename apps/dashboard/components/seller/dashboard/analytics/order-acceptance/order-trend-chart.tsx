"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { formatNumber } from "@/lib/format";
import type { OrderAcceptanceSummary } from "@/lib/order-acceptance-analytics-types";
import { AXIS_TICK, ChartCard, TOOLTIP_STYLE } from "../shared";

const GRANULARITY_LABEL: Record<
  OrderAcceptanceSummary["trend"]["granularity"],
  string
> = {
  day: "Daily",
  week: "Weekly",
  month: "Monthly",
};

interface OrderTrendChartProps {
  data: OrderAcceptanceSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function OrderTrendChart({
  data,
  loading,
  error,
  onRetry,
}: OrderTrendChartProps) {
  const points = data?.trend.points ?? [];
  const hasData = points.some((point) => point.totalOrders > 0);
  const granularity = data?.trend.granularity ?? "day";

  return (
    <ChartCard
      title="Acceptance and cancellation trend"
      helpText="Orders created in each day, week or month bucket in the selected period. Accepted counts orders that are accepted and not cancelled. Auto-cancelled counts orders not accepted within 48 hours. Seller cancelled covers manual seller cancellations only, while buyer cancellations include cancellations made after acceptance. The total orders line counts every order created in the bucket, including orders still awaiting acceptance."
      badge={
        data ? (
          <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {GRANULARITY_LABEL[granularity]}
          </span>
        ) : undefined
      }
      loading={loading}
      error={error}
      onRetry={onRetry}
      skeletonHeight={280}
      contentClassName="pt-0"
    >
      <div className="mb-3 flex flex-wrap gap-3">
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: "var(--chart-1)" }}
          />
          Accepted
        </span>
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: "var(--chart-5)" }}
          />
          Auto-cancelled
        </span>
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: "var(--destructive)" }}
          />
          Seller cancelled
        </span>
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: "var(--chart-3)" }}
          />
          Buyer cancelled
        </span>
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <span className="h-0.5 w-3 rounded-full bg-foreground" />
          Total orders
        </span>
      </div>

      {!data || !hasData ? (
        <div className="flex h-[260px] items-center justify-center">
          <EmptyState
            title="No orders in this period"
            description="Order acceptance and cancellation activity will appear once orders are created in the selected range."
          />
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart
            data={points}
            margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            barGap={1}
            barCategoryGap={points.length > 20 ? "18%" : "26%"}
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
              tickMargin={6}
              interval={points.length > 12 ? "preserveStartEnd" : 0}
              minTickGap={12}
            />
            <YAxis
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={34}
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
            <Bar
              dataKey="acceptedOrders"
              name="Accepted"
              fill="var(--chart-1)"
              barSize={points.length > 20 ? 5 : 9}
            />
            <Bar
              dataKey="autoCancelledOrders"
              name="Auto-cancelled"
              fill="var(--chart-5)"
              barSize={points.length > 20 ? 5 : 9}
            />
            <Bar
              dataKey="sellerCancelledOrders"
              name="Seller cancelled"
              fill="var(--destructive)"
              barSize={points.length > 20 ? 5 : 9}
            />
            <Bar
              dataKey="buyerCancelledOrders"
              name="Buyer cancelled"
              fill="var(--chart-3)"
              barSize={points.length > 20 ? 5 : 9}
            />
            <Line
              type="monotone"
              dataKey="totalOrders"
              name="Total orders"
              stroke="var(--foreground)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
