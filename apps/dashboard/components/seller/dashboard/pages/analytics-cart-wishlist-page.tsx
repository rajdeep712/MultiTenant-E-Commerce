"use client";

import { useMemo, useState } from "react";
import {
  buildRangeQuery,
  type AnalyticsDateRange,
} from "@/lib/analytics-range";
import { DateRangePicker } from "@/components/seller/dashboard/analytics/date-range-picker";
import { useWidget } from "@/hooks/use-widget";
import type { CartWishlistSummary } from "@/lib/cart-wishlist-analytics-types";
import { CartWishlistKpiCards } from "@/components/seller/dashboard/analytics/cart-wishlist/cart-wishlist-kpi-cards";
import { ChannelBreakdownCard } from "@/components/seller/dashboard/analytics/cart-wishlist/channel-breakdown-card";
import { AgeDistributionChart } from "@/components/seller/dashboard/analytics/cart-wishlist/age-distribution-chart";
import { TopIntentProductsChart } from "@/components/seller/dashboard/analytics/cart-wishlist/top-intent-products-chart";
import { EngagementSignalsCard } from "@/components/seller/dashboard/analytics/cart-wishlist/engagement-signals-card";
import { ProductIntentTable } from "@/components/seller/dashboard/analytics/cart-wishlist/product-intent-table";
import { CustomerIntentTable } from "@/components/seller/dashboard/analytics/cart-wishlist/customer-intent-table";

export function CartWishlistAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsDateRange>(null);
  const query = useMemo(() => buildRangeQuery(range), [range]);
  const { data, loading, error, retry } = useWidget<CartWishlistSummary>(
    `/dashboard/analytics/cart-wishlist/summary${query}`,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Cart & Wishlist</h1>
          <p className="text-sm text-muted-foreground">
            What shoppers are holding in Marketplace carts, Storefront carts and
            shared wishlists
          </p>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      <CartWishlistKpiCards
        data={data}
        loading={loading}
        error={error}
        onRetry={retry}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.25fr]">
        <ChannelBreakdownCard
          data={data}
          loading={loading}
          error={error}
          onRetry={retry}
        />
        <AgeDistributionChart
          data={data}
          loading={loading}
          error={error}
          onRetry={retry}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <TopIntentProductsChart
          data={data}
          loading={loading}
          error={error}
          onRetry={retry}
        />
        <EngagementSignalsCard
          data={data}
          loading={loading}
          error={error}
          onRetry={retry}
        />
      </div>

      <ProductIntentTable query={query} />
      <CustomerIntentTable query={query} />
    </div>
  );
}
