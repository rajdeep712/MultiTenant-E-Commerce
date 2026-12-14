"use client";

import { useMemo, useState } from "react";
import { buildRangeQuery, type AnalyticsDateRange } from "@/lib/analytics-range";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { ProductKpiCards } from "@/components/seller/dashboard/analytics/products/product-kpi-cards";
import { ProductRevenueChart } from "@/components/seller/dashboard/analytics/products/product-revenue-chart";
import { ProductCategoryCard } from "@/components/seller/dashboard/analytics/products/product-category-card";
import { ProductPerformanceTable } from "@/components/seller/dashboard/analytics/products/product-performance-table";

export function ProductsAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const query = useMemo(() => buildRangeQuery(range), [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Products</h1>
          <p className="text-sm text-muted-foreground">
            Product sales, category performance and engagement
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <ProductKpiCards query={query} />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <ProductRevenueChart query={query} />
        <ProductCategoryCard query={query} />
      </div>

      <ProductPerformanceTable query={query} />
    </div>
  );
}
