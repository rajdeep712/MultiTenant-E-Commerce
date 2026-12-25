"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { formatCurrency, formatNumber } from "@/lib/format";
import type {
  CartWishlistSummary,
  EngagementChannel,
} from "@/lib/cart-wishlist-analytics-types";
import { ChartCard, TOOLTIP_STYLE } from "../shared";

const CHANNEL_META: Record<
  EngagementChannel,
  { label: string; color: string; entryLabel: string }
> = {
  MARKETPLACE: {
    label: "Marketplace cart",
    color: "var(--chart-1)",
    entryLabel: "lines",
  },
  STOREFRONT: {
    label: "Storefront cart",
    color: "var(--chart-2)",
    entryLabel: "lines",
  },
  WISHLIST: {
    label: "Wishlist",
    color: "var(--chart-3)",
    entryLabel: "saves",
  },
};

interface ChannelBreakdownCardProps {
  data: CartWishlistSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function ChannelBreakdownCard({
  data,
  loading,
  error,
  onRetry,
}: ChannelBreakdownCardProps) {
  const channels = data?.channels ?? [];
  const totalEntries = channels.reduce(
    (sum, channel) => sum + channel.entries,
    0,
  );
  const chartRows = channels
    .filter((channel) => channel.entries > 0)
    .map((channel) => ({
      channel: channel.channel,
      label: CHANNEL_META[channel.channel].label,
      entries: channel.entries,
      color: CHANNEL_META[channel.channel].color,
    }));

  return (
    <ChartCard
      title="Channel split"
      helpText="Marketplace cart and Storefront cart are separate. Wishlist is one shared list, so each product save is counted once regardless of which channel it was saved from. Entries count cart lines and wishlist saves."
      loading={loading}
      error={error}
      onRetry={onRetry}
      skeletonHeight={260}
      contentClassName="pt-0"
    >
      {!data || totalEntries === 0 ? (
        <div className="flex h-[260px] items-center justify-center">
          <EmptyState
            title="No cart or wishlist activity"
            description="Items added to Marketplace carts, Storefront carts or wishlists will appear here."
          />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative h-[190px] w-full max-w-[220px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartRows}
                  dataKey="entries"
                  nameKey="label"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={2}
                  stroke="none"
                >
                  {chartRows.map((row) => (
                    <Cell key={row.channel} fill={row.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name) => [
                    formatNumber(Number(value)),
                    String(name),
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold text-foreground">
                {formatNumber(totalEntries)}
              </span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                entries
              </span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2.5">
            {channels.map((channel) => {
              const meta = CHANNEL_META[channel.channel];
              return (
                <div
                  key={channel.channel}
                  className="rounded-lg border border-border/70 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: meta.color }}
                      />
                      {meta.label}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-foreground">
                      {formatNumber(channel.entries)} {meta.entryLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                    {formatNumber(channel.customers)} shoppers ·{" "}
                    {formatNumber(channel.units)}{" "}
                    {channel.channel === "WISHLIST"
                      ? channel.units === 1
                        ? "save"
                        : "saves"
                      : channel.units === 1
                        ? "unit"
                        : "units"}{" "}
                    · {formatCurrency(channel.value)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    Average held {channel.avgDays} days · longest{" "}
                    {channel.maxDays} days
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
