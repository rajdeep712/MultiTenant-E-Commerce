"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ACTIVITIES } from "@/temp/seller-dashboard-data";

const mockFetch = <T,>(data: T, delay = 1500): Promise<T> =>
  new Promise((r) => setTimeout(() => r(data), delay));

type Activity = (typeof ACTIVITIES)[number];

function ActivitySkeleton() {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <Skeleton className="h-4 w-16" />
      </CardHeader>
      <CardContent className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex gap-2.5">
            <Skeleton className="mt-0.5 h-2 w-2 flex-shrink-0 rounded-full" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function ActivityCard() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mockFetch(ACTIVITIES, 2200).then((data) => {
      setActivities(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <ActivitySkeleton />;

  const typeColor = (type: string) => {
    if (type === "alert") return "bg-destructive";
    if (type === "payout") return "bg-foreground";
    return "bg-foreground";
  };

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-foreground">
          Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {activities!.map((a, i) => (
          <div key={i} className="flex gap-2.5">
            <div
              className={`mt-0.5 h-2 w-2 flex-shrink-0 rounded-full ${typeColor(a.type)}`}
            />
            <div>
              <p className="text-xs text-foreground">{a.text}</p>
              <p className="text-[10px] text-muted-foreground">{a.time}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
