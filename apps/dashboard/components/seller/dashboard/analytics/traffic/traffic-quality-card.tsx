"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatChange } from "@/lib/format";
import type { AnalyticsMetric } from "@/lib/analytics-types";

interface QualityResponse {
  bounceRate: AnalyticsMetric;
  averageSessionSeconds: AnalyticsMetric;
}

const formatDuration = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  if (minutes < 60) return `${minutes}m ${remainder}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
};

export function TrafficQualityCard({
  query,
  endpoint = "/dashboard/analytics/visitors",
}: {
  query: string;
  endpoint?: string;
}) {
  const { data, loading, error, retry } = useWidget<QualityResponse>(
    `${endpoint}${query}`,
  );

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-foreground">
          Traffic Quality
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-24 rounded-lg" />
            <Skeleton className="h-24 rounded-lg" />
          </div>
        ) : error || !data ? (
          <WidgetError label="traffic quality" onRetry={retry} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Bounce Rate
              </p>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {data.bounceRate.value.toFixed(1)}%
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {data.bounceRate.change === null
                  ? "Single-page sessions"
                  : `${formatChange(data.bounceRate.change)} vs previous period`}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Average Session
              </p>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {formatDuration(data.averageSessionSeconds.value)}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {data.averageSessionSeconds.change === null
                  ? "Time between first and last event"
                  : `${formatChange(
                      data.averageSessionSeconds.change,
                    )} vs previous period`}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
