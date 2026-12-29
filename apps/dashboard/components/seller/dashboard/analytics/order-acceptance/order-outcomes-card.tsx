"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { OrderAcceptanceSummary } from "@/lib/order-acceptance-analytics-types";
import { ChartCard, TOOLTIP_STYLE } from "../shared";
import { ORDER_OUTCOME_COLORS } from "./constants";

interface OrderOutcomesCardProps {
  data: OrderAcceptanceSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function OrderOutcomesCard({
  data,
  loading,
  error,
  onRetry,
}: OrderOutcomesCardProps) {
  const totalOrders = data?.metrics.totalOrders ?? 0;
  const outcomes = (data?.outcomes ?? []).filter(
    (outcome) => outcome.count > 0,
  );
  const chartRows = outcomes.map((outcome) => ({
    key: outcome.key,
    label: outcome.label,
    count: outcome.count,
    value: outcome.value,
    color: ORDER_OUTCOME_COLORS[outcome.key],
  }));

  return (
    <ChartCard
      title="Order outcomes"
      helpText="Each order falls into exactly one outcome. Accepted means accepted and not cancelled. Auto-cancelled covers orders not accepted within 48 hours. Seller cancelled covers manual seller cancellations, including after acceptance. Accepted then buyer cancelled is shown separately from buyer cancellations made before acceptance. Other covers orders that cannot be classified, such as cancelled orders missing a cancelling party."
      loading={loading}
      error={error}
      onRetry={onRetry}
      skeletonHeight={300}
      contentClassName="pt-0"
    >
      {totalOrders === 0 || chartRows.length === 0 ? (
        <div className="flex h-[290px] items-center justify-center">
          <EmptyState
            title="No orders in this period"
            description="Outcome mix appears when orders are created in the selected date range."
          />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative h-[190px] w-full max-w-[210px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartRows}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={2}
                  stroke="none"
                >
                  {chartRows.map((row) => (
                    <Cell key={row.key} fill={row.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name) => [
                    `${formatNumber(Number(value))} ${
                      Number(value) === 1 ? "order" : "orders"
                    }`,
                    String(name),
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold text-foreground">
                {formatNumber(totalOrders)}
              </span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                orders
              </span>
            </div>
          </div>

          <div className="w-full min-w-0 flex-1 space-y-2.5">
            {outcomes.map((outcome) => {
              const share =
                totalOrders > 0 ? (outcome.count / totalOrders) * 100 : 0;
              return (
                <div
                  key={outcome.key}
                  className="flex items-start justify-between gap-3 border-b border-border/50 pb-2 last:border-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <span
                      className="mt-1 h-2 w-2 shrink-0 rounded-full"
                      style={{
                        background: ORDER_OUTCOME_COLORS[outcome.key],
                      }}
                    />
                    <div className="min-w-0">
                      <p
                        title={outcome.label}
                        className="text-xs font-medium leading-tight text-foreground"
                      >
                        {outcome.label}
                      </p>
                      <p className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">
                        {formatCurrency(outcome.value)} order value
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-semibold tabular-nums text-foreground">
                      {formatNumber(outcome.count)}
                    </p>
                    <p className="text-[10px] tabular-nums text-muted-foreground">
                      {share.toFixed(1)}%
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
