"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { useWidget } from "@/hooks/use-widget";
import { formatNumber } from "@/lib/format";
import type { AnalyticsBreakdown, BreakdownRow } from "@/lib/analytics-types";
import { ChartCard, TOOLTIP_STYLE } from "./shared";

const STATUS_ORDER = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

const PAYMENT_ORDER = ["PAID", "REFUNDED", "FAILED"];

const COLORS = [
  "var(--chart-4)",
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-5)",
  "#94a3b8",
];

const titleCase = (value: string) =>
  value.charAt(0) + value.slice(1).toLowerCase();

const sortRows = (rows: BreakdownRow[], order: string[]): BreakdownRow[] =>
  [...rows].sort(
    (a, b) => order.indexOf(a.status) - order.indexOf(b.status),
  );

function Donut({
  rows,
  order,
  emptyLabel,
}: {
  rows: BreakdownRow[];
  order: string[];
  emptyLabel: string;
}) {
  const sorted = sortRows(rows, order);
  const total = sorted.reduce((sum, row) => sum + row.count, 0);

  if (total === 0) {
    return (
      <div className="flex h-[220px] items-center justify-center">
        <EmptyState title={emptyLabel} />
      </div>
    );
  }

  const colorFor = (status: string) => {
    const index = order.indexOf(status);
    return COLORS[(index >= 0 ? index : COLORS.length - 1) % COLORS.length];
  };

  return (
    <div className="flex flex-1 flex-col items-center">
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie
            data={sorted}
            dataKey="count"
            nameKey="status"
            innerRadius={45}
            outerRadius={72}
            paddingAngle={2}
            stroke="none"
          >
            {sorted.map((row) => (
              <Cell key={row.status} fill={colorFor(row.status)} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, name) => [
              formatNumber(Number(value)),
              titleCase(String(name)),
            ]}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1">
        {sorted.map((row) => (
          <span
            key={row.status}
            className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: colorFor(row.status) }}
            />
            {titleCase(row.status)}
            <span className="font-medium text-foreground">
              {formatNumber(row.count)}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function StatusBreakdownCharts({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsBreakdown>(
    `/dashboard/analytics/breakdown${query}`,
  );

  return (
    <ChartCard
      title="Order Breakdown"
      loading={loading}
      error={error}
      onRetry={retry}
      skeletonHeight={260}
      contentClassName="pt-0"
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        <Donut
          rows={data?.byStatus ?? []}
          order={STATUS_ORDER}
          emptyLabel="No orders"
        />
        <Donut
          rows={data?.byPayment ?? []}
          order={PAYMENT_ORDER}
          emptyLabel="No payments"
        />
      </div>
      <div className="mt-3 flex justify-center gap-6 text-[11px] font-medium text-muted-foreground">
        <span>Order status</span>
        <span>Payment</span>
      </div>
    </ChartCard>
  );
}
