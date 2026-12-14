"use client";

import { useMemo, useState } from "react";
import { buildRangeQuery, type AnalyticsDateRange } from "@/lib/analytics-range";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { RevenueOrdersChart } from "@/components/seller/dashboard/analytics/revenue-orders-chart";
import { StatusBreakdownCharts } from "@/components/seller/dashboard/analytics/status-breakdown-charts";
import { OrderValueChart } from "@/components/seller/dashboard/analytics/order-value-chart";
import { WeekdayChart } from "@/components/seller/dashboard/analytics/weekday-chart";
import { SalesKpiCards } from "@/components/seller/dashboard/analytics/sales/sales-kpi-cards";
import { DiscountSummaryStrip } from "@/components/seller/dashboard/analytics/sales/discount-summary-strip";
import { SalesChannelCards } from "@/components/seller/dashboard/analytics/sales/sales-channel-cards";
import { PaymentMethodsCard } from "@/components/seller/dashboard/analytics/sales/payment-methods-card";
import { SalesHoursChart } from "@/components/seller/dashboard/analytics/sales/sales-hours-chart";
import { RefundsCard } from "@/components/seller/dashboard/analytics/sales/refunds-card";

export function SalesAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const query = useMemo(() => buildRangeQuery(range), [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Sales</h1>
          <p className="text-sm text-muted-foreground">
            Revenue, orders, refunds and discounts for the selected period
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <SalesKpiCards query={query} />

      <SalesChannelCards query={query} />

      <RevenueOrdersChart query={query} />

      <div className="grid gap-6 lg:grid-cols-2">
        <StatusBreakdownCharts query={query} />
        <PaymentMethodsCard query={query} />
      </div>

      <DiscountSummaryStrip query={query} />

      <div className="grid gap-6 lg:grid-cols-3">
        <OrderValueChart query={query} />
        <WeekdayChart query={query} />
        <SalesHoursChart query={query} />
      </div>

      <RefundsCard query={query} />
    </div>
  );
}
