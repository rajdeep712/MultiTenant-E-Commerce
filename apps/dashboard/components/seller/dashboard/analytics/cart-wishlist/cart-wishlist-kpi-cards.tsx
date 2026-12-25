"use client";

import {
  Clock3,
  Heart,
  Hourglass,
  Layers3,
  ShoppingBasket,
  Store,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { CartWishlistSummary } from "@/lib/cart-wishlist-analytics-types";

interface CartWishlistKpiCardsProps {
  data: CartWishlistSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function CartWishlistKpiCards({
  data,
  loading,
  error,
  onRetry,
}: CartWishlistKpiCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-[104px] w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <WidgetError label="cart and wishlist summary" onRetry={onRetry} />
        </CardContent>
      </Card>
    );
  }

  const totals = data.totals;
  const channelByKey = (channel: string) =>
    data.channels.find((entry) => entry.channel === channel);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatsCard
        label="Active Shoppers"
        value={formatNumber(totals.shoppers)}
        icon={Users}
        helpText={`${formatNumber(totals.cartShoppers)} shoppers have cart items and ${formatNumber(
          totals.wishlistShoppers,
        )} have wishlist saves. ${formatNumber(
          totals.multiChannelShoppers,
        )} shoppers appear in more than one channel.`}
      />
      <StatsCard
        label="Products Tracked"
        value={formatNumber(totals.products)}
        icon={Layers3}
        helpText={`${formatNumber(totals.entries)} total entries: ${formatNumber(
          totals.cartEntries,
        )} cart lines and ${formatNumber(totals.wishlistSaves)} wishlist saves.`}
      />
      <StatsCard
        label="Cart Value"
        value={formatCurrency(totals.cartValue)}
        icon={ShoppingBasket}
        helpText={`${formatNumber(totals.cartUnits)} units currently in carts across Marketplace and Storefront.`}
      />
      <StatsCard
        label="Marketplace Cart"
        value={`${formatNumber(totals.marketplaceShoppers)} shoppers`}
        icon={ShoppingBasket}
        helpText={(() => {
          const channel = channelByKey("MARKETPLACE");
          return channel
            ? `${formatNumber(channel.entries)} lines · ${formatNumber(
                channel.units,
              )} units · ${formatCurrency(channel.value)} · average ${channel.avgDays} days held.`
            : "No Marketplace cart activity in this period.";
        })()}
      />
      <StatsCard
        label="Storefront Cart"
        value={`${formatNumber(totals.storefrontShoppers)} shoppers`}
        icon={Store}
        helpText={(() => {
          const channel = channelByKey("STOREFRONT");
          return channel
            ? `${formatNumber(channel.entries)} lines · ${formatNumber(
                channel.units,
              )} units · ${formatCurrency(channel.value)} · average ${channel.avgDays} days held.`
            : "No Storefront cart activity in this period.";
        })()}
      />
      <StatsCard
        label="Wishlist Saves"
        value={formatNumber(totals.wishlistSaves)}
        icon={Heart}
        helpText={`${formatNumber(
          totals.wishlistShoppers,
        )} shoppers saved products. Estimated value ${formatCurrency(
          totals.wishlistValue,
        )} at current starting prices; average ${totals.averageWishlistDays} days saved.`}
      />
      <StatsCard
        label="Held 15+ Days"
        value={formatNumber(totals.staleEntries)}
        icon={Clock3}
        helpText={`${formatNumber(
          totals.staleEntries,
        )} cart lines or wishlist saves have been held for at least 15 days, representing ${formatCurrency(
          totals.staleValue,
        )}.`}
      />
      <StatsCard
        label="Longest Held"
        value={`${formatNumber(totals.longestDays)} ${
          totals.longestDays === 1 ? "day" : "days"
        }`}
        icon={Hourglass}
        helpText={`Average holding time is ${totals.averageCartDays} days for carts and ${totals.averageWishlistDays} days for wishlist saves.`}
      />
    </div>
  );
}
