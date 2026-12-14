"use client";

import {
  Eye,
  MousePointerClick,
  PackageSearch,
  Percent,
  Users,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatChange, formatNumber } from "@/lib/format";
import type {
  AnalyticsMetric,
  AnalyticsTrafficSources,
} from "@/lib/analytics-types";

interface Kpi {
  label: string;
  value: string;
  metric: AnalyticsMetric;
  icon: LucideIcon;
  helpText: string;
}

export function TrafficSourcesKpiCards({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsTrafficSources>(
    `/dashboard/analytics/traffic-sources${query}`,
  );

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="border-border shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-7 w-20" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-10 w-10 rounded-xl" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <WidgetError label="traffic source summary" onRetry={retry} />
        </CardContent>
      </Card>
    );
  }

  const cards: Kpi[] = [
    {
      label: "Visitors",
      value: formatNumber(data.summary.visitors.value),
      metric: data.summary.visitors,
      icon: Users,
      helpText:
        "Unique visitors with at least one tracked event from any source in the selected period.",
    },
    {
      label: "Sessions",
      value: formatNumber(data.summary.sessions.value),
      metric: data.summary.sessions,
      icon: Waypoints,
      helpText:
        "Distinct browsing sessions attributed to traffic sources. A new session starts after 30 minutes of inactivity.",
    },
    {
      label: "Page Views",
      value: formatNumber(data.summary.pageViews.value),
      metric: data.summary.pageViews,
      icon: Eye,
      helpText:
        "Storefront page views attributed to traffic sources. Marketplace browsing is not counted as a page view.",
    },
    {
      label: "Product Views",
      value: formatNumber(data.summary.productViews.value),
      metric: data.summary.productViews,
      icon: PackageSearch,
      helpText:
        "Product detail views attributed to traffic sources. The same product viewed again in a session is not deduplicated.",
    },
    {
      label: "Product Clicks",
      value: formatNumber(data.summary.productClicks.value),
      metric: data.summary.productClicks,
      icon: MousePointerClick,
      helpText:
        "Product link clicks attributed to traffic sources. Every click event is counted.",
    },
    {
      label: "Bounce Rate",
      value: `${data.summary.bounceRate.value.toFixed(1)}%`,
      metric: data.summary.bounceRate,
      icon: Percent,
      helpText:
        "Sessions from traffic sources with exactly one page view as a share of sessions that had at least one page view.",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => (
        <StatsCard
          key={card.label}
          label={card.label}
          value={card.value}
          change={
            card.metric.change === null
              ? undefined
              : formatChange(card.metric.change)
          }
          changeType={
            card.metric.change !== null && card.metric.change < 0 ? "down" : "up"
          }
          changeLabel="vs previous period"
          icon={card.icon}
          helpText={card.helpText}
        />
      ))}
    </div>
  );
}
