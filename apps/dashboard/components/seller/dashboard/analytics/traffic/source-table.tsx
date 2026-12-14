"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatNumber, titleCase } from "@/lib/format";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import type { AnalyticsTrafficSources } from "@/lib/analytics-types";

const sourceLabel = (source: string): string =>
  source === "marketly" ? "Marketly" : titleCase(source);

export function SourceTable({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsTrafficSources>(
    `/dashboard/analytics/traffic-sources${query}`,
  );

  const sources = data?.sources ?? [];
  const totalVisitors = sources.reduce((sum, row) => sum + row.visitors, 0);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Traffic Sources
          <InfoTooltip label="About traffic sources">
            Where visitors came from, based on referral links, UTM source tags
            and direct visits. Source is separate from the channel where the
            activity happened.
          </InfoTooltip>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="traffic sources" onRetry={retry} />
        ) : sources.length === 0 ? (
          <div className="flex h-[260px] items-center justify-center">
            <EmptyState
              title="No source data"
              description="Traffic sources appear once visitors arrive."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 font-medium">
                    <span className="inline-flex items-center gap-1">
                      Source
                      <InfoTooltip label="About source">
                        Acquisition source detected from a referral link, UTM
                        source tag or direct visit.
                      </InfoTooltip>
                    </span>
                  </th>
                  <th className="pb-2 text-right font-medium">Visitors</th>
                  <th className="pb-2 text-right font-medium">Sessions</th>
                  <th className="pb-2 text-right font-medium">Page Views</th>
                  <th className="pb-2 text-right font-medium">Product Views</th>
                  <th className="pb-2 text-right font-medium">Clicks</th>
                  <th className="pb-2 text-right font-medium">Bounce</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sources.map((row) => (
                  <tr key={row.source} className="text-xs">
                    <td className="py-3 pr-4">
                      <div className="flex min-w-[170px] items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted text-[10px] font-semibold uppercase text-muted-foreground">
                          {sourceLabel(row.source).slice(0, 2)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground">
                            {sourceLabel(row.source)}
                          </p>
                          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-foreground/60"
                              style={{
                                width: `${
                                  totalVisitors > 0
                                    ? (row.visitors / totalVisitors) * 100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-right font-semibold text-foreground">
                      {formatNumber(row.visitors)}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {formatNumber(row.sessions)}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {formatNumber(row.pageViews)}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {formatNumber(row.productViews)}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {formatNumber(row.productClicks)}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {row.bounceRate.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
