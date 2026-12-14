"use client";

import {
  BadgePercent,
  IndianRupee,
  Package,
  Receipt,
  RotateCcw,
  ShoppingCart,
  Wallet,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatChange, formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsMetric, AnalyticsSalesSummary } from "@/lib/analytics-types";

interface Kpi {
  label: string;
  value: string;
  metric: AnalyticsMetric;
  icon: LucideIcon;
}

export function SalesKpiCards({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsSalesSummary>(
    `/dashboard/analytics/sales-summary${query}`,
  );

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-[104px] w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <WidgetError label="sales summary" onRetry={retry} />
        </CardContent>
      </Card>
    );
  }

  const cards: Kpi[] = [
    {
      label: "Gross Revenue",
      value: formatCurrency(data.grossRevenue.value),
      metric: data.grossRevenue,
      icon: IndianRupee,
    },
    {
      label: "Net Revenue",
      value: formatCurrency(data.netRevenue.value),
      metric: data.netRevenue,
      icon: Wallet,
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
      label: "Discounts",
      value: formatCurrency(data.discountTotal.value),
      metric: data.discountTotal,
      icon: BadgePercent,
    },
    {
      label: "Refunded",
      value: formatCurrency(data.refundedAmount.value),
      metric: data.refundedAmount,
      icon: RotateCcw,
    },
    {
      label: "Cancellation Rate",
      value: `${data.cancellationRate.value.toFixed(1)}%`,
      metric: data.cancellationRate,
      icon: XCircle,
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
        />
      ))}
    </div>
  );
}
