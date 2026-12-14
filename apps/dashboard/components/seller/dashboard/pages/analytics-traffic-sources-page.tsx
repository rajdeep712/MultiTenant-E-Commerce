"use client";

import { useMemo, useState } from "react";
import { buildRangeQuery, type AnalyticsDateRange } from "@/lib/analytics-range";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { TrafficSourcesKpiCards } from "@/components/seller/dashboard/analytics/traffic/traffic-sources-kpi-cards";
import { DailyTrafficCharts } from "@/components/seller/dashboard/analytics/daily-traffic-charts";
import { SourceTable } from "@/components/seller/dashboard/analytics/traffic/source-table";
import { CampaignTable } from "@/components/seller/dashboard/analytics/traffic/campaign-table";
import { ChannelEngagementCard } from "@/components/seller/dashboard/analytics/traffic/channel-engagement-card";

export function TrafficSourcesAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const query = useMemo(() => buildRangeQuery(range), [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Traffic Sources</h1>
          <p className="text-sm text-muted-foreground">
            Engagement from referrals, campaigns and direct visits
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <TrafficSourcesKpiCards query={query} />

      <DailyTrafficCharts query={query} scope="total" />

      <SourceTable query={query} />

      <div className="grid gap-6 lg:grid-cols-2">
        <CampaignTable query={query} />
        <ChannelEngagementCard
          query={query}
          endpoint="/dashboard/analytics/traffic-sources"
        />
      </div>
    </div>
  );
}
