"use client";

import { UserRoundCheck } from "lucide-react";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { formatCurrency, formatNumber } from "@/lib/format";
import type {
  OrderAcceptanceSummary,
  OrderRetentionStatus,
} from "@/lib/order-acceptance-analytics-types";
import { ChartCard } from "../shared";
import { formatRate, RETENTION_STATUS_META } from "./constants";

const STATUS_ORDER: OrderRetentionStatus[] = [
  "RECOVERED",
  "RETURNED_NOT_RETAINED",
  "NEVER_RETURNED",
];

interface RetentionSummaryCardProps {
  data: OrderAcceptanceSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function RetentionSummaryCard({
  data,
  loading,
  error,
  onRetry,
}: RetentionSummaryCardProps) {
  const retention = data?.retention;
  const affected = retention?.affectedCustomers ?? 0;

  const counts: Record<OrderRetentionStatus, number> = {
    RECOVERED: retention?.recoveredCustomers ?? 0,
    RETURNED_NOT_RETAINED: retention?.returnedNotRetainedCustomers ?? 0,
    NEVER_RETURNED: retention?.neverReturnedCustomers ?? 0,
  };

  return (
    <ChartCard
      title="Retention after seller cancellations"
      helpText="Cohort: shoppers with at least one seller-cancelled order created in the selected period. Ordered again means they placed any order after their first seller cancellation. Recovered means they placed at least one non-cancelled order after their latest seller cancellation in the cohort. Follow-up orders placed after the cancellation are counted even when they fall outside the selected date range."
      loading={loading}
      error={error}
      onRetry={onRetry}
      skeletonHeight={340}
      contentClassName="pt-0"
    >
      {!retention || affected === 0 ? (
        <div className="flex h-[330px] items-center justify-center">
          <EmptyState
            icon={UserRoundCheck}
            title="No seller cancellations to follow up"
            description="Once an order is cancelled by the seller, shopper return and recovery behavior will be tracked here."
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-border/70 bg-muted/30 p-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Affected shoppers
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
                {formatNumber(affected)}
              </p>
              <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                {formatNumber(retention.sellerCancelledOrders)}{" "}
                {retention.sellerCancelledOrders === 1 ? "order" : "orders"} ·{" "}
                {formatCurrency(retention.sellerCancelledValue)}
              </p>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/30 p-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Ordered again
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
                {formatRate(retention.returnedRate)}
              </p>
              <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                {formatNumber(retention.returnedCustomers)} of{" "}
                {formatNumber(affected)} placed any order after their first
                cancellation
              </p>
            </div>
            <div className="rounded-lg border border-primary/25 bg-primary/5 p-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Recovered
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
                {formatRate(retention.recoveryRate)}
              </p>
              <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                {formatNumber(retention.recoveredCustomers)} shoppers placed a
                valid order after their latest cancellation
              </p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Cohort outcomes
            </p>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
              {STATUS_ORDER.map((status) => {
                const count = counts[status];
                if (count === 0) return null;
                const meta = RETENTION_STATUS_META[status];
                return (
                  <div
                    key={status}
                    title={`${meta.label}: ${formatNumber(count)} of ${formatNumber(
                      affected,
                    )} shoppers (${((count / affected) * 100).toFixed(1)}%)`}
                    style={{
                      width: `${(count / affected) * 100}%`,
                      background: meta.color,
                    }}
                  />
                );
              })}
            </div>

            <div className="mt-3 space-y-2.5">
              {STATUS_ORDER.map((status) => {
                const meta = RETENTION_STATUS_META[status];
                const count = counts[status];
                const share = (count / affected) * 100;
                return (
                  <div key={status} className="flex items-start gap-2.5">
                    <span
                      className="mt-1 h-2 w-2 shrink-0 rounded-full"
                      style={{ background: meta.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-foreground">
                          {meta.label}
                        </p>
                        <p className="shrink-0 text-xs font-semibold tabular-nums text-foreground">
                          {formatNumber(count)}
                          <span className="ml-1 font-normal text-muted-foreground">
                            ({share.toFixed(1)}%)
                          </span>
                        </p>
                      </div>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                        {meta.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">
                Recovered revenue
              </p>
              <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                {formatNumber(retention.recoveredOrders)} valid{" "}
                {retention.recoveredOrders === 1 ? "order" : "orders"} after
                latest cancellations · {formatRate(retention.notRecoveredRate)}{" "}
                not recovered
              </p>
            </div>
            <p className="shrink-0 text-sm font-bold tabular-nums text-foreground">
              {formatCurrency(retention.recoveredRevenue)}
            </p>
          </div>
        </div>
      )}
    </ChartCard>
  );
}
