"use client";

import {
  Boxes,
  Calculator,
  Eye,
  IndianRupee,
  MousePointerClick,
  Package,
  Percent,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatChange, formatCurrency, formatNumber } from "@/lib/format";
import type {
  AnalyticsMetric,
  AnalyticsProductSummary,
} from "@/lib/analytics-types";

interface Kpi {
  label: string;
  value: string;
  metric: AnalyticsMetric;
  icon: LucideIcon;
  helpText: string;
}

export function ProductKpiCards({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsProductSummary>(
    `/dashboard/analytics/product-summary${query}`,
  );

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Card key={index} className="border-border shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-7 w-24" />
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
          <WidgetError label="product analytics" onRetry={retry} />
        </CardContent>
      </Card>
    );
  }

  const cards: Kpi[] = [
    {
      label: "Product Revenue",
      value: formatCurrency(data.productRevenue.value),
      metric: data.productRevenue,
      icon: IndianRupee,
      helpText:
        "Revenue from product units sold in the selected period, excluding cancelled and returned orders. Item totals are used.",
    },
    {
      label: "Units Sold",
      value: formatNumber(data.unitsSold.value),
      metric: data.unitsSold,
      icon: Package,
      helpText:
        "Total product quantity sold in valid orders, excluding cancelled and returned orders.",
    },
    {
      label: "Products Sold",
      value: formatNumber(data.productsSold.value),
      metric: data.productsSold,
      icon: Boxes,
      helpText:
        "Distinct products with at least one unit sold in the selected period.",
    },
    {
      label: "Avg Units / Order",
      value: data.averageUnitsPerOrder.value.toFixed(2),
      metric: data.averageUnitsPerOrder,
      icon: Calculator,
      helpText:
        "Units sold divided by valid orders in the selected period, excluding cancelled and returned orders.",
    },
    {
      label: "Product Views",
      value: formatNumber(data.productViews.value),
      metric: data.productViews,
      icon: Eye,
      helpText:
        "Product detail views across marketplace and storefront channels. Repeated views are counted.",
    },
    {
      label: "Product Clicks",
      value: formatNumber(data.productClicks.value),
      metric: data.productClicks,
      icon: MousePointerClick,
      helpText:
        "Product link clicks across marketplace and storefront channels. Every click event is counted.",
    },
    {
      label: "Clicked Visitors",
      value: formatNumber(data.clickedVisitors.value),
      metric: data.clickedVisitors,
      icon: Users,
      helpText:
        "Unique visitors who clicked at least one product link in the selected period.",
    },
    {
      label: "View→Click Rate",
      value: `${data.viewToClickRate.value.toFixed(1)}%`,
      metric: data.viewToClickRate,
      icon: Percent,
      helpText:
        "Product clicks divided by product views in the selected period.",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
