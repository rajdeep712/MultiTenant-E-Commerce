"use client";

import { DollarSign, ShoppingCart, Eye, TrendingUp, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatChange, formatCurrency, formatNumber } from "@/lib/format";
import type { DashboardStats } from "@/lib/dashboard-types";

interface StatsData {
  label: string;
  value: string;
  change: string;
  changeType: "up" | "down";
  icon: LucideIcon;
}

export function StatsCardsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i} className="border-border shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-7 w-24" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-10 w-10 rounded-xl" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function StatsCardsGrid() {
  const { data, loading, error, retry } = useWidget<DashboardStats>(
    "/dashboard/stats",
  );

  if (loading) return <StatsCardsSkeleton />;

  if (error || !data) {
    return (
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <WidgetError label="stats" onRetry={retry} />
        </CardContent>
      </Card>
    );
  }

  const stats: StatsData[] = [
    {
      label: "Total Revenue",
      value: formatCurrency(data.revenue.value),
      change: formatChange(data.revenue.change),
      changeType: data.revenue.change >= 0 ? "up" : "down",
      icon: DollarSign,
    },
    {
      label: "Orders",
      value: formatNumber(data.orders.value),
      change: formatChange(data.orders.change),
      changeType: data.orders.change >= 0 ? "up" : "down",
      icon: ShoppingCart,
    },
    {
      label: "Visitors",
      value: formatNumber(data.visitors.value),
      change: formatChange(data.visitors.change),
      changeType: data.visitors.change >= 0 ? "up" : "down",
      icon: Eye,
    },
    {
      label: "Conversion",
      value: `${data.conversion.value.toFixed(2)}%`,
      change: formatChange(data.conversion.change),
      changeType: data.conversion.change >= 0 ? "up" : "down",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((s) => (
        <StatsCard
          key={s.label}
          label={s.label}
          value={s.value}
          change={s.change}
          changeType={s.changeType}
          icon={s.icon}
        />
      ))}
    </div>
  );
}
