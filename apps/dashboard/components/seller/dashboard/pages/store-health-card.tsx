"use client";

import { useState, useEffect } from "react";
import { CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

interface HealthData {
  score: number;
  label: string;
  items: { label: string; done: boolean }[];
}

const MOCK_HEALTH: HealthData = {
  score: 78,
  label: "Good",
  items: [
    { label: "Products added", done: true },
    { label: "Store verified", done: true },
    { label: "Store customized", done: true },
    { label: "Complete 10 orders", done: false },
  ],
};

const mockFetch = <T,>(data: T, delay = 1500): Promise<T> =>
  new Promise((r) => setTimeout(() => r(data), delay));

function HealthItem({
  label,
  done,
}: {
  label: string;
  done?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <CheckCircle2
        className={`h-3.5 w-3.5 ${done ? "text-foreground" : "text-border"}`}
      />
      <span
        className={`text-xs ${done ? "text-foreground" : "text-muted-foreground"}`}
      >
        {label}
      </span>
    </div>
  );
}

function StoreHealthSkeleton() {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <Skeleton className="h-4 w-20" />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-5 w-12 rounded-full" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <Skeleton className="h-3.5 w-3.5 rounded-full" />
              <Skeleton className="h-3 w-28" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function StoreHealthCard() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mockFetch(MOCK_HEALTH, 2000).then((data) => {
      setHealth(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <StoreHealthSkeleton />;

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-foreground">
          Store Health
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold text-foreground">
            {health!.score}%
          </span>
          <Badge variant="secondary" className="text-[10px]">
            {health!.label}
          </Badge>
        </div>
        <Progress value={health!.score} className="h-2" />
        <div className="space-y-2">
          {health!.items.map((item) => (
            <HealthItem
              key={item.label}
              label={item.label}
              done={item.done}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
