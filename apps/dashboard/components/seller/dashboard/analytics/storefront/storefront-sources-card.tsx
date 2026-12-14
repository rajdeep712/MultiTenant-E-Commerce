"use client";

import { Compass } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatNumber, titleCase } from "@/lib/format";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import type {
  AnalyticsStorefront,
  StorefrontSourceRow,
} from "@/lib/analytics-types";

const sourceLabel = (source: string): string =>
  source === "marketly" ? "Marketly" : titleCase(source);

export function StorefrontSourcesCard({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsStorefront>(
    `/dashboard/analytics/storefront${query}`,
  );

  const sources = data?.sources ?? [];
  const totalSessions = Math.max(
    1,
    sources.reduce((sum, row: StorefrontSourceRow) => sum + row.sessions, 0),
  );

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Storefront Sources
          <InfoTooltip label="About storefront sources">
            How visitors reached your storefront. Marketly means they arrived
            from a marketplace link tagged with ref=marketly.
          </InfoTooltip>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="storefront sources" onRetry={retry} />
        ) : sources.length === 0 ? (
          <div className="flex h-[240px] items-center justify-center">
            <EmptyState
              icon={Compass}
              title="No source data"
              description="Storefront referrals will appear here."
            />
          </div>
        ) : (
          <div className="space-y-4">
            {sources.map((row) => (
              <div key={row.source} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium text-foreground">
                    {sourceLabel(row.source)}
                  </p>
                  <span className="text-xs font-semibold text-foreground">
                    {formatNumber(row.sessions)} sessions
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-foreground/60"
                    style={{ width: `${(row.sessions / totalSessions) * 100}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {formatNumber(row.visitors)} unique visitors
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
