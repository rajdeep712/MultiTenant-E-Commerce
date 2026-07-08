"use client";

import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ORDERS_DATA } from "@/temp/seller-dashboard-data";

const mockFetch = <T,>(data: T, delay = 1500): Promise<T> =>
  new Promise((r) => setTimeout(() => r(data), delay));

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
  const [data, setData] = useState<typeof ORDERS_DATA | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mockFetch(ORDERS_DATA).then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);

  if (loading) return <OrdersChartSkeleton />;

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground">
            Orders This Week
          </CardTitle>
          <Badge variant="secondary" className="text-[10px]">
            +18%
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data!} barSize={28}>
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
      </CardContent>
    </Card>
  );
}
