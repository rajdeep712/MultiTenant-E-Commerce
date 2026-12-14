"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import { useWidget } from "@/hooks/use-widget";
import { formatNumber } from "@/lib/format";
import type { ChannelEngagementRow } from "@/lib/analytics-types";
import {
  CHANNEL_COLORS,
  CHANNEL_FALLBACK_COLOR,
  CHANNEL_LABELS,
} from "@/components/seller/dashboard/analytics/channel-meta";

export function ChannelEngagementCard({
  query,
  endpoint = "/dashboard/analytics/visitors",
}: {
  query: string;
  endpoint?: string;
}) {
  const { data, loading, error, retry } = useWidget<{
    byChannel: ChannelEngagementRow[];
  }>(`${endpoint}${query}`);

  const rows = data?.byChannel ?? [];
  const totalVisitors = rows.reduce((sum, row) => sum + row.visitors, 0);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            Traffic Channels
            <InfoTooltip label="About traffic channels">
              Where the activity happened: the Marketly marketplace or your
              branded storefront. Channel is separate from the acquisition
              source. Marketplace page views are not tracked, so only product
              activity is shown for that channel.
            </InfoTooltip>
          </CardTitle>
          {!loading && !error && rows.length > 0 && (
            <span className="text-[10px] font-medium text-muted-foreground">
              {rows.length} {rows.length === 1 ? "channel" : "channels"}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="traffic channels" onRetry={retry} />
        ) : rows.length === 0 ? (
          <div className="flex h-[140px] items-center justify-center">
            <EmptyState
              title="No traffic yet"
              description="Traffic appears once visitors browse your store."
            />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <p className="shrink-0 text-[10px] text-muted-foreground">
                <span className="text-xs font-semibold text-foreground">
                  {formatNumber(totalVisitors)}
                </span>{" "}
                total visitors
              </p>
              <div className="flex h-1.5 flex-1 gap-0.5 overflow-hidden rounded-full bg-muted">
                {rows.map((row) => {
                  const color =
                    CHANNEL_COLORS[row.channel] ?? CHANNEL_FALLBACK_COLOR;
                  return (
                    <div
                      key={row.channel}
                      className="h-full rounded-full"
                      style={{
                        width: `${(row.visitors / Math.max(totalVisitors, 1)) * 100}%`,
                        background: color,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              {rows.map((row) => {
                const color =
                  CHANNEL_COLORS[row.channel] ?? CHANNEL_FALLBACK_COLOR;
                const isMarketplace = row.channel === "MARKETPLACE";

                return (
                  <div
                    key={row.channel}
                    className="rounded-lg border p-2.5"
                    style={{
                      borderColor: `color-mix(in srgb, ${color} 22%, transparent)`,
                      background: `color-mix(in srgb, ${color} 7%, transparent)`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: color }}
                        />
                        {CHANNEL_LABELS[row.channel] ?? row.channel}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {formatNumber(row.visitors)}
                        </span>{" "}
                        visitors
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-muted-foreground">
                      <span>{formatNumber(row.sessions)} sessions</span>
                      {!isMarketplace && (
                        <span>{formatNumber(row.pageViews)} page views</span>
                      )}
                      <span>{formatNumber(row.productViews)} product views</span>
                      <span>{formatNumber(row.productClicks)} clicks</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
