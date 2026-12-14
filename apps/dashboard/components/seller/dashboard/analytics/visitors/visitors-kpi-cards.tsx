"use client";

import {
  Eye,
  MousePointerClick,
  PackageSearch,
  Store,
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
  AnalyticsVisitors,
} from "@/lib/analytics-types";

interface Kpi {
  label: string;
  value: string;
  metric: AnalyticsMetric;
  icon: LucideIcon;
}

export function VisitorsKpiCards({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsVisitors>(
    `/dashboard/analytics/visitors${query}`,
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
          <WidgetError label="visitor summary" onRetry={retry} />
        </CardContent>
      </Card>
    );
  }

  const cards: Kpi[] = [
    {
      label: "Visitors",
      value: formatNumber(data.visitors.value),
      metric: data.visitors,
      icon: Users,
    },
    {
      label: "Sessions",
      value: formatNumber(data.sessions.value),
      metric: data.sessions,
      icon: Waypoints,
    },
    {
      label: "Page Views",
      value: formatNumber(data.pageViews.value),
      metric: data.pageViews,
      icon: Eye,
    },
    {
      label: "Product Views",
      value: formatNumber(data.productViews.value),
      metric: data.productViews,
      icon: PackageSearch,
    },
    {
      label: "Product Clicks",
      value: formatNumber(data.productClicks.value),
      metric: data.productClicks,
      icon: MousePointerClick,
    },
    {
      label: "Storefront Opens",
      value: formatNumber(data.storefrontOpens.value),
      metric: data.storefrontOpens,
      icon: Store,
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
        />
      ))}
    </div>
  );
}
