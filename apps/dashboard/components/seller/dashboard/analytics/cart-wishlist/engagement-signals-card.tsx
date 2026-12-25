"use client";

import {
  Clock3,
  Layers3,
  ShoppingBasket,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { CartWishlistSummary } from "@/lib/cart-wishlist-analytics-types";

interface Signal {
  icon: LucideIcon;
  iconClass: string;
  title: string;
  detail: string;
  titleAttr?: string;
}

function buildSignals(data: CartWishlistSummary): Signal[] {
  const totals = data.totals;
  const signals: Signal[] = [];

  signals.push(
    totals.staleEntries > 0
      ? {
          icon: Clock3,
          iconClass:
            "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
          title: `${formatNumber(totals.staleEntries)} ${
            totals.staleEntries === 1 ? "entry" : "entries"
          } held 15+ days`,
          detail: `${formatCurrency(
            totals.staleValue,
          )} of cart and wishlist value has been sitting for at least 15 days.`,
        }
      : {
          icon: Clock3,
          iconClass: "border-border bg-muted text-muted-foreground",
          title: "No entries held 15+ days",
          detail: "Every tracked cart line and wishlist save is under 15 days old.",
        },
  );

  const multiShare =
    totals.shoppers > 0
      ? Math.round((totals.multiChannelShoppers / totals.shoppers) * 100)
      : 0;
  signals.push({
    icon: Layers3,
    iconClass: "border-border bg-muted text-foreground",
    title:
      totals.multiChannelShoppers > 0
        ? `${formatNumber(totals.multiChannelShoppers)} ${
            totals.multiChannelShoppers === 1 ? "shopper" : "shoppers"
          } active across multiple channels`
        : "No multi-channel shoppers yet",
    detail:
      totals.multiChannelShoppers > 0
        ? `${multiShare}% of ${formatNumber(
            totals.shoppers,
          )} active shoppers appear in more than one channel.`
        : "Shoppers using more than one cart or wishlist channel will be highlighted here.",
  });

  signals.push({
    icon: ShoppingBasket,
    iconClass: "border-border bg-muted text-foreground",
    title: `Carts average ${totals.averageCartDays} days; wishlists ${totals.averageWishlistDays} days`,
    detail: `${formatNumber(totals.cartEntries)} cart lines worth ${formatCurrency(
      totals.cartValue,
    )} and ${formatNumber(totals.wishlistSaves)} wishlist saves valued at ${formatCurrency(
      totals.wishlistValue,
    )}.`,
  });

  const top = data.topProducts[0];
  if (top) {
    signals.push({
      icon: TrendingUp,
      iconClass: "border-border bg-muted text-foreground",
      title: `${top.title} leads engagement`,
      titleAttr: top.title,
      detail: `${formatNumber(top.combined.customers)} ${
        top.combined.customers === 1 ? "shopper" : "shoppers"
      } · ${formatNumber(top.combined.entries)} ${
        top.combined.entries === 1 ? "entry" : "entries"
      } · ${formatCurrency(top.combined.value)} combined interest.`,
    });
  }

  return signals;
}

interface EngagementSignalsCardProps {
  data: CartWishlistSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function EngagementSignalsCard({
  data,
  loading,
  error,
  onRetry,
}: EngagementSignalsCardProps) {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Signals to act on
          <InfoTooltip label="About cart and wishlist signals">
            Quick observations calculated from the cart lines and wishlist saves
            included in the selected period. Days held is measured from when each
            entry was added to now.
          </InfoTooltip>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="space-y-3 px-4 pb-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex gap-3">
                <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-3/4" />
                  <Skeleton className="h-2.5 w-full" />
                  <Skeleton className="h-2.5 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : error || !data ? (
          <div className="px-4 pb-4">
            <WidgetError label="cart and wishlist signals" onRetry={onRetry} />
          </div>
        ) : (
          <div className="divide-y divide-border/70">
            {buildSignals(data).map((signal) => {
              const Icon = signal.icon;
              return (
                <div key={signal.title} className="flex gap-3 p-4">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${signal.iconClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p
                      title={signal.titleAttr}
                      className="truncate text-xs font-semibold text-foreground"
                    >
                      {signal.title}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      {signal.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
