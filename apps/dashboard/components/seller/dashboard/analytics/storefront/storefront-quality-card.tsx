"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import { useWidget } from "@/hooks/use-widget";
import { formatChange } from "@/lib/format";
import type { AnalyticsStorefront } from "@/lib/analytics-types";

const formatDuration = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  if (minutes < 60) return `${minutes}m ${remainder}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
};

export function StorefrontQualityCard({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsStorefront>(
    `/dashboard/analytics/storefront${query}`,
  );

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Storefront Quality
          <InfoTooltip label="About storefront quality">
            Engagement quality indicators for your branded storefront during
            the selected period.
          </InfoTooltip>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : error || !data ? (
          <WidgetError label="storefront quality" onRetry={retry} />
        ) : (
          <div className="space-y-3">
            <MetricRow
              label="Clicked Visitor Rate"
              value={`${data.clickedVisitorRate.value.toFixed(1)}%`}
              change={data.clickedVisitorRate.change}
              hint="Visitors who clicked a product"
              help="Percentage of storefront visitors who clicked at least one product."
            />
            <MetricRow
              label="Bounce Rate"
              value={`${data.bounceRate.value.toFixed(1)}%`}
              change={data.bounceRate.change}
              hint="Sessions with one page view"
              help="Share of storefront sessions with exactly one page view, among sessions that had at least one page view."
            />
            <MetricRow
              label="Average Session"
              value={formatDuration(data.averageSessionSeconds.value)}
              change={data.averageSessionSeconds.change}
              hint="First to last event"
              help="Average time between the first and last tracked storefront event in a session."
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MetricRow({
  label,
  value,
  change,
  hint,
  help,
}: {
  label: string;
  value: string;
  change: number | null;
  hint: string;
  help: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 px-4 py-3">
      <div>
        <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
          {label}
          <InfoTooltip label={`About ${label.toLowerCase()}`}>{help}</InfoTooltip>
        </p>
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      </div>
      <div className="text-right">
        <p className="text-lg font-bold text-foreground">{value}</p>
        {change !== null && (
          <p className="text-[10px] text-muted-foreground">
            {formatChange(change)} vs previous period
          </p>
        )}
      </div>
    </div>
  );
}
