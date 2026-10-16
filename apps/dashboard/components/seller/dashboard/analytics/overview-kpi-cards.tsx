"use client";

import {
  IndianRupee,
  Package,
  Receipt,
  ShoppingCart,
  Users,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { StatsCardsSkeleton } from "@/components/seller/dashboard/pages/stats-cards-grid";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatChange, formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsMetric, AnalyticsOverview } from "@/lib/analytics-types";

interface Kpi {
  label: string;
  value: string;
  metric: AnalyticsMetric;
  icon: LucideIcon;
}

export function AnalyticsKpiCards({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsOverview>(
    `/dashboard/analytics/overview${query}`,
  );

  if (loading) return <StatsCardsSkeleton />;

  if (error || !data) {
    return (
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <WidgetError label="analytics overview" onRetry={retry} />
        </CardContent>
      </Card>
    );
  }

  const cards: Kpi[] = [
    {
      label: "Total Revenue",
      value: formatCurrency(data.revenue.value),
      metric: data.revenue,
      icon: IndianRupee,
    },
    {
      label: "Orders",
      value: formatNumber(data.orders.value),
      metric: data.orders,
      icon: ShoppingCart,
    },
    {
      label: "Avg Order Value",
      value: formatCurrency(data.averageOrderValue.value),
      metric: data.averageOrderValue,
      icon: Receipt,
    },
    {
      label: "Units Sold",
      value: formatNumber(data.unitsSold.value),
      metric: data.unitsSold,
      icon: Package,
    },
    {
      label: "Customers",
      value: formatNumber(data.customers.value),
      metric: data.customers,
      icon: Users,
    },
    {
      label: "Cancellation Rate",
      value: `${data.cancellationRate.value.toFixed(1)}%`,
      metric: data.cancellationRate,
      icon: XCircle,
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
          icon={card.icon}
        />
      ))}
    </div>
  );
}
