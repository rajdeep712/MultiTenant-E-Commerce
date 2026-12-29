"use client";

import { ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { OrderAcceptanceSummary } from "@/lib/order-acceptance-analytics-types";
import { ChartCard } from "../shared";

interface CancellationReasonsCardProps {
  data: OrderAcceptanceSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function CancellationReasonsCard({
  data,
  loading,
  error,
  onRetry,
}: CancellationReasonsCardProps) {
  const reasons = data?.cancellationReasons ?? [];
  const sellerCancelledOrders = data?.metrics.sellerCancelledOrders ?? 0;
  const maxOrders = Math.max(1, ...reasons.map((row) => row.orders));

  return (
    <ChartCard
      title="Why sellers cancel"
      helpText="Top manual seller cancellation reasons in the selected period, grouped from the cancellation reason recorded on each order. After the top five, remaining reasons are combined into one row. Buyer cancellations and automatic 48-hour SLA cancellations are not included."
      badge={
        data && sellerCancelledOrders > 0 ? (
          <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {formatNumber(sellerCancelledOrders)}{" "}
            {sellerCancelledOrders === 1 ? "order" : "orders"}
          </span>
        ) : undefined
      }
      loading={loading}
      error={error}
      onRetry={onRetry}
      skeletonHeight={270}
      contentClassName="pt-0"
    >
      {reasons.length === 0 ? (
        <div className="flex h-[260px] items-center justify-center">
          <EmptyState
            icon={ShieldCheck}
            title="No seller cancellations"
            description="When you cancel orders, the recorded reasons and cancelled order values will show up here."
          />
        </div>
      ) : (
        <div className="space-y-4 pt-1">
          {reasons.map((row) => {
            const share =
              sellerCancelledOrders > 0
                ? (row.orders / sellerCancelledOrders) * 100
                : 0;
            const barWidth = Math.max(3, (row.orders / maxOrders) * 100);
            return (
              <div key={row.reason}>
                <div className="flex items-start justify-between gap-3 text-xs">
                  <p
                    title={row.reason}
                    className="min-w-0 flex-1 truncate font-medium text-foreground"
                  >
                    {row.reason}
                  </p>
                  <p className="shrink-0 tabular-nums text-muted-foreground">
                    {formatNumber(row.orders)}{" "}
                    {row.orders === 1 ? "order" : "orders"} ·{" "}
                    {share.toFixed(1)}%
                  </p>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-destructive opacity-80"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  <span className="w-20 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">
                    {formatCurrency(row.value)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ChartCard>
  );
}
