"use client";

import { useMemo, useState } from "react";
import { buildRangeQuery, type AnalyticsDateRange } from "@/lib/analytics-range";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { StorefrontKpiCards } from "@/components/seller/dashboard/analytics/storefront/storefront-kpi-cards";
import { DailyTrafficCharts } from "@/components/seller/dashboard/analytics/daily-traffic-charts";
import { StorefrontQualityCard } from "@/components/seller/dashboard/analytics/storefront/storefront-quality-card";
import { StorefrontPagesCard } from "@/components/seller/dashboard/analytics/storefront/storefront-pages-card";
import { StorefrontSourcesCard } from "@/components/seller/dashboard/analytics/storefront/storefront-sources-card";
import { ProductEngagementCard } from "@/components/seller/dashboard/analytics/traffic/product-engagement-card";

export function StorefrontAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const query = useMemo(() => buildRangeQuery(range), [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Storefront Analysis
          </h1>
          <p className="text-sm text-muted-foreground">
            Traffic and product engagement on your branded storefront
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <StorefrontKpiCards query={query} />

      <DailyTrafficCharts query={query} scope="storefront" />

      <div className="grid gap-6 lg:grid-cols-2">
        <StorefrontPagesCard query={query} />
        <ProductEngagementCard
          query={query}
          endpoint="/dashboard/analytics/storefront"
          helpText="Storefront products ranked by product detail views, with product clicks and unique visitors who clicked."
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <StorefrontQualityCard query={query} />
        <StorefrontSourcesCard query={query} />
      </div>
    </div>
  );
}
