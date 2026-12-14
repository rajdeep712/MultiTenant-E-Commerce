"use client";

import { useMemo, useState } from "react";
import { buildRangeQuery, type AnalyticsDateRange } from "@/lib/analytics-range";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { TrafficChart } from "@/components/seller/dashboard/analytics/traffic-chart";
import { VisitorsKpiCards } from "@/components/seller/dashboard/analytics/visitors/visitors-kpi-cards";
import { ChannelEngagementCard } from "@/components/seller/dashboard/analytics/traffic/channel-engagement-card";
import { ProductEngagementCard } from "@/components/seller/dashboard/analytics/traffic/product-engagement-card";
import { TrafficQualityCard } from "@/components/seller/dashboard/analytics/traffic/traffic-quality-card";

export function VisitorsAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const query = useMemo(() => buildRangeQuery(range), [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Visitors</h1>
          <p className="text-sm text-muted-foreground">
            Cross-channel traffic, sessions and product engagement
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <VisitorsKpiCards query={query} />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <TrafficChart query={query} showOrders={false} />
        <ChannelEngagementCard query={query} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <ProductEngagementCard query={query} />
        <TrafficQualityCard query={query} />
      </div>
    </div>
  );
}
