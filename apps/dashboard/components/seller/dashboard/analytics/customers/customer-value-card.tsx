"use client";

import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { useWidget } from "@/hooks/use-widget";
import { formatNumber } from "@/lib/format";
import type { AnalyticsCustomerSummary } from "@/lib/analytics-types";
import { ChartCard } from "@/components/seller/dashboard/analytics/shared";

export function CustomerValueCard({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsCustomerSummary>(
    `/dashboard/analytics/customer-summary${query}`,
  );

  const bands = data?.valueBands ?? [];
  const totalCustomers = bands.reduce((sum, band) => sum + band.customers, 0);
  const hasCustomers = bands.some((band) => band.customers > 0);

  return (
    <ChartCard
      title="Customer Value"
      helpText="Customers grouped by their valid order spend in the selected period. Cancelled and returned orders are excluded from spend."
      loading={loading}
      error={error}
      onRetry={retry}
      skeletonHeight={248}
      contentClassName="pt-0"
    >
      {!hasCustomers ? (
        <div className="flex h-[260px] items-center justify-center">
          <EmptyState
            title="No customer spend"
            description="Try widening the date range."
          />
        </div>
      ) : (
        <div className="h-[248px] space-y-3 overflow-y-auto pr-1">
          {bands.map((band) => {
            const share =
              totalCustomers > 0 ? (band.customers / totalCustomers) * 100 : 0;
            return (
              <div key={band.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-foreground">
                    {band.label}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {formatNumber(band.customers)} customers
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${share}%` }}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground">
                  {share.toFixed(1)}% of customers
                </p>
              </div>
            );
          })}
        </div>
      )}
    </ChartCard>
  );
}
