"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import type { OrdersDay } from "@/lib/dashboard-types";

function OrdersChartSkeleton() {
  const barHeights = [32, 48, 40, 56, 72, 60, 44];

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between gap-2 h-[200px]">
          {barHeights.map((h, i) => (
            <Skeleton
              key={i}
              className="w-8 rounded-md"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function OrdersWeekChart() {
  const { data, loading, error, retry } = useWidget<OrdersDay[]>(
    "/dashboard/orders-week",
  );

  const total = data?.reduce((sum, day) => sum + day.orders, 0) ?? 0;

  if (loading) return <OrdersChartSkeleton />;

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground">
            Orders This Week
          </CardTitle>
          <Badge variant="secondary" className="text-[10px]">
            {total} this week
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {error || !data ? (
          <WidgetError label="orders" onRetry={retry} />
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data} barSize={28}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                vertical={false}
              />
              <XAxis
                dataKey="day"
                tick={{
                  fontSize: 10,
                  fill: "var(--muted-foreground)",
                }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{
                  fontSize: 10,
                  fill: "var(--muted-foreground)",
                }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  fontSize: 12,
                  borderRadius: 12,
                  border: "1px solid var(--border)",
                  background: "var(--card)",
                }}
              />
              <Bar
                dataKey="orders"
                fill="var(--chart-1)"
                radius={[6, 6, 0, 0]}
                opacity={0.8}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
