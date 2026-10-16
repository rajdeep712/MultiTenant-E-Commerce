"use client";

import { useMemo, useState } from "react";
import { buildRangeQuery, type AnalyticsDateRange } from "@/lib/analytics-range";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { AnalyticsKpiCards } from "@/components/seller/dashboard/analytics/overview-kpi-cards";
import { RevenueOrdersChart } from "@/components/seller/dashboard/analytics/revenue-orders-chart";
import { TrafficChart } from "@/components/seller/dashboard/analytics/traffic-chart";
import { StatusBreakdownCharts } from "@/components/seller/dashboard/analytics/status-breakdown-charts";
import { TopProductsChart } from "@/components/seller/dashboard/analytics/top-products-chart";
import { WeekdayChart } from "@/components/seller/dashboard/analytics/weekday-chart";
import { OrderValueChart } from "@/components/seller/dashboard/analytics/order-value-chart";
import { CustomerGrowthChart } from "@/components/seller/dashboard/analytics/customer-growth-chart";
import { TopCustomersList } from "@/components/seller/dashboard/analytics/top-customers-list";

export function AnalyticsPage() {
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const query = useMemo(() => buildRangeQuery(range), [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Track sales, traffic and customer trends for your store
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <AnalyticsKpiCards query={query} />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <RevenueOrdersChart query={query} />
        <TrafficChart query={query} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <StatusBreakdownCharts query={query} />
        <TopProductsChart query={query} />
        <WeekdayChart query={query} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <OrderValueChart query={query} />
        <CustomerGrowthChart query={query} />
        <TopCustomersList query={query} />
      </div>
    </div>
  );
}
