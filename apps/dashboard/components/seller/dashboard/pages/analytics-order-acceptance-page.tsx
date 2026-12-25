"use client";

import { useMemo, useState } from "react";
import {
  buildRangeQuery,
  type AnalyticsDateRange,
} from "@/lib/analytics-range";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { useWidget } from "@/hooks/use-widget";
import type { OrderAcceptanceSummary } from "@/lib/order-acceptance-analytics-types";
import { OrderAcceptanceKpiCards } from "@/components/seller/dashboard/analytics/order-acceptance/order-acceptance-kpi-cards";
import { OrderTrendChart } from "@/components/seller/dashboard/analytics/order-acceptance/order-trend-chart";
import { OrderOutcomesCard } from "@/components/seller/dashboard/analytics/order-acceptance/order-outcomes-card";
import { CancellationReasonsCard } from "@/components/seller/dashboard/analytics/order-acceptance/cancellation-reasons-card";
import { RetentionSummaryCard } from "@/components/seller/dashboard/analytics/order-acceptance/retention-summary-card";
import { RetentionCustomersTable } from "@/components/seller/dashboard/analytics/order-acceptance/retention-customers-table";

export function OrderAcceptanceAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const query = useMemo(() => buildRangeQuery(range), [range]);
  const { data, loading, error, retry } = useWidget<OrderAcceptanceSummary>(
    `/dashboard/analytics/order-acceptance/summary${query}`,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Order Acceptance
          </h1>
          <p className="text-sm text-muted-foreground">
            How quickly orders are accepted, what gets cancelled and whether
            shoppers come back
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <OrderAcceptanceKpiCards
        data={data}
        loading={loading}
        error={error}
        onRetry={retry}
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <OrderTrendChart
          data={data}
          loading={loading}
          error={error}
          onRetry={retry}
        />
        <OrderOutcomesCard
          data={data}
          loading={loading}
          error={error}
          onRetry={retry}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <CancellationReasonsCard
          data={data}
          loading={loading}
          error={error}
          onRetry={retry}
        />
        <RetentionSummaryCard
          data={data}
          loading={loading}
          error={error}
          onRetry={retry}
        />
      </div>

      <RetentionCustomersTable query={query} />
    </div>
  );
}
