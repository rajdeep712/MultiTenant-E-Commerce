"use client";

import { Megaphone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatNumber } from "@/lib/format";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import type { AnalyticsTrafficSources } from "@/lib/analytics-types";

export function CampaignTable({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsTrafficSources>(
    `/dashboard/analytics/traffic-sources${query}`,
  );

  const campaigns = data?.campaigns ?? [];

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          UTM Campaigns
          <InfoTooltip label="About UTM campaigns">
            Visitors whose session was tagged with a utm_campaign value.
            Campaign attribution is first-touch per channel and session; traffic
            without a campaign tag is excluded. Visitors, sessions and product
            clicks are counted for each campaign.
          </InfoTooltip>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="utm campaigns" onRetry={retry} />
        ) : campaigns.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center">
            <EmptyState
              icon={Megaphone}
              title="No campaign traffic"
              description="Tagged links with utm_campaign will appear here."
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {campaigns.map((row) => (
              <div
                key={row.campaign}
                className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <Megaphone className="h-3.5 w-3.5 text-muted-foreground" />
                  </span>
                  <p className="truncate text-xs font-medium text-foreground">
                    {row.campaign}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-semibold text-foreground">
                    {formatNumber(row.visitors)} visitors
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatNumber(row.sessions)} sessions {"\u00b7"}{" "}
                    {formatNumber(row.productClicks)} clicks
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
