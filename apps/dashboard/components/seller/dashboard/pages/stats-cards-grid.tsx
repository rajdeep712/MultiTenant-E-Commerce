"use client";

import { useState, useEffect } from "react";
import { DollarSign, ShoppingCart, Eye, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";

interface StatsData {
  label: string;
  value: string;
  change: string;
  changeType: "up" | "down";
  icon: typeof DollarSign;
}

const MOCK_STATS: StatsData[] = [
  { label: "Total Revenue", value: "₹89,400", change: "+12.5%", changeType: "up", icon: DollarSign },
  { label: "Orders", value: "156", change: "+8.2%", changeType: "up", icon: ShoppingCart },
  { label: "Visitors", value: "2,340", change: "+23%", changeType: "up", icon: Eye },
  { label: "Conversion", value: "4.2%", change: "-0.3%", changeType: "down", icon: TrendingUp },
];

const mockFetch = <T,>(data: T, delay = 1500): Promise<T> =>
  new Promise((r) => setTimeout(() => r(data), delay));

function StatsCardsSkeleton() {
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
  const [stats, setStats] = useState<StatsData[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mockFetch(MOCK_STATS).then((data) => {
      setStats(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <StatsCardsSkeleton />;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats!.map((s) => (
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
