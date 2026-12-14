"use client";

import {
  IndianRupee,
  Receipt,
  Repeat,
  ShoppingBag,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatChange, formatCurrency, formatNumber } from "@/lib/format";
import type {
  AnalyticsCustomerSummary,
  AnalyticsMetric,
} from "@/lib/analytics-types";

interface Kpi {
  label: string;
  value: string;
  metric: AnalyticsMetric;
  icon: LucideIcon;
  helpText: string;
}

export function CustomerKpiCards({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsCustomerSummary>(
    `/dashboard/analytics/customer-summary${query}`,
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
          <WidgetError label="customer analytics" onRetry={retry} />
        </CardContent>
      </Card>
    );
  }

  const cards: Kpi[] = [
    {
      label: "Customers",
      value: formatNumber(data.customers.value),
      metric: data.customers,
      icon: Users,
      helpText:
        "Unique customers who placed at least one order in the selected period.",
    },
    {
      label: "New Customers",
      value: formatNumber(data.newCustomers.value),
      metric: data.newCustomers,
      icon: UserPlus,
      helpText:
        "Customers whose first order in this store was placed during the selected period.",
    },
    {
      label: "Returning Customers",
      value: formatNumber(data.returningCustomers.value),
      metric: data.returningCustomers,
      icon: UserCheck,
      helpText:
        "Customers who ordered in the selected period and had already ordered from this store before it began.",
    },
    {
      label: "Repeat Rate",
      value: `${data.repeatRate.value.toFixed(1)}%`,
      metric: data.repeatRate,
      icon: Repeat,
      helpText:
        "Customers with more than one order in the selected period as a share of all customers in that period.",
    },
    {
      label: "Revenue",
      value: formatCurrency(data.revenue.value),
      metric: data.revenue,
      icon: IndianRupee,
      helpText:
        "Revenue from valid orders in the selected period, excluding cancelled and returned orders.",
    },
    {
      label: "Revenue / Customer",
      value: formatCurrency(data.revenuePerCustomer.value),
      metric: data.revenuePerCustomer,
      icon: Wallet,
      helpText:
        "Valid order revenue divided by the number of customers in the selected period.",
    },
    {
      label: "Orders / Customer",
      value: data.ordersPerCustomer.value.toFixed(2),
      metric: data.ordersPerCustomer,
      icon: ShoppingBag,
      helpText:
        "Total orders divided by the number of customers in the selected period.",
    },
    {
      label: "Avg Order Value",
      value: formatCurrency(data.averageOrderValue.value),
      metric: data.averageOrderValue,
      icon: Receipt,
      helpText:
        "Valid order revenue divided by valid orders, excluding cancelled and returned orders.",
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
