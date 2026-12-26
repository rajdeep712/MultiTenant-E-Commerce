"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsSalesSummary } from "@/lib/analytics-types";

export function CouponSummaryStrip({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsSalesSummary>(
    `/dashboard/analytics/sales-summary${query}`,
  );

  if (loading) {
    return <Skeleton className="h-[92px] w-full rounded-xl" />;
  }

  if (error || !data) {
    return (
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <WidgetError label="coupons" onRetry={retry} />
        </CardContent>
      </Card>
    );
  }

  const { coupons } = data;
  const share =
    coupons.orders > 0
      ? Math.round((coupons.ordersWithCoupon / coupons.orders) * 100)
      : 0;
  const { topCoupon } = coupons;

  return (
    <Card className="border-border shadow-sm">
      <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-foreground">
              Coupon Impact
            </p>
            <Tooltip>
              <TooltipTrigger
                render={<Badge variant="secondary" className="text-[10px]" />}
              >
                coupon redemptions
              </TooltipTrigger>
              <TooltipContent className="max-w-64 text-xs">
                Based on coupon redemptions on non-cancelled, non-returned
                orders in the selected period.
              </TooltipContent>
            </Tooltip>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {topCoupon
              ? `Top coupon: ${topCoupon.code} · ${formatNumber(
                  topCoupon.orders,
                )} ${topCoupon.orders === 1 ? "order" : "orders"} · ${formatNumber(
                  coupons.uniqueCoupons,
                )} ${coupons.uniqueCoupons === 1 ? "coupon" : "coupons"} used`
              : "No valid coupon redemptions in this period"}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 text-right sm:gap-10">
          <div>
            <p className="text-[11px] text-muted-foreground">
              Orders with coupon
            </p>
            <p className="text-sm font-semibold text-foreground">
              {formatNumber(coupons.ordersWithCoupon)} of{" "}
              {formatNumber(coupons.orders)}
              <span className="ml-1 text-xs font-medium text-muted-foreground">
                ({share}%)
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">
              Coupon discount given
            </p>
            <p className="text-sm font-semibold text-foreground">
              {formatCurrency(coupons.couponDiscountTotal)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">
              Revenue from coupon orders
            </p>
            <p className="text-sm font-semibold text-foreground">
              {formatCurrency(coupons.revenueFromCouponOrders)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
