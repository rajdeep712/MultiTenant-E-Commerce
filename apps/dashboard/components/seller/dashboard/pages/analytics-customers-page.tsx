"use client";

import { useMemo, useState } from "react";
import { buildRangeQuery, type AnalyticsDateRange } from "@/lib/analytics-range";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { CustomerGrowthChart } from "@/components/seller/dashboard/analytics/customer-growth-chart";
import { CustomerKpiCards } from "@/components/seller/dashboard/analytics/customers/customer-kpi-cards";
import { CustomerValueCard } from "@/components/seller/dashboard/analytics/customers/customer-value-card";
import { CustomerPerformanceTable } from "@/components/seller/dashboard/analytics/customers/customer-performance-table";

export function CustomersAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const query = useMemo(() => buildRangeQuery(range), [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Customers</h1>
          <p className="text-sm text-muted-foreground">
            Customer growth, value and your highest-spending buyers
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <CustomerKpiCards query={query} />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <CustomerGrowthChart query={query} />
        <CustomerValueCard query={query} />
      </div>

      <CustomerPerformanceTable query={query} />
    </div>
  );
}
