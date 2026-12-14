"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsSalesSummary } from "@/lib/analytics-types";

export function DiscountSummaryStrip({ query }: { query: string }) {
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
          <WidgetError label="discounts" onRetry={retry} />
        </CardContent>
      </Card>
    );
  }

  const { discounts } = data;
  const share =
    discounts.orders > 0
      ? Math.round((discounts.ordersWithDiscount / discounts.orders) * 100)
      : 0;

  return (
    <Card className="border-border shadow-sm">
      <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-foreground">Discount Impact</p>
          <Tooltip>
            <TooltipTrigger render={<Badge variant="secondary" className="text-[10px]" />}>
              order-level only
            </TooltipTrigger>
            <TooltipContent className="max-w-64 text-xs">
              Coupon codes are not stored on orders yet. These totals come from
              the discount amount saved on each order.
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="grid grid-cols-3 gap-4 text-right sm:gap-10">
          <div>
            <p className="text-[11px] text-muted-foreground">Orders with discount</p>
            <p className="text-sm font-semibold text-foreground">
              {formatNumber(discounts.ordersWithDiscount)} of{" "}
              {formatNumber(discounts.orders)}
              <span className="ml-1 text-xs font-medium text-muted-foreground">
                ({share}%)
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Discount given</p>
            <p className="text-sm font-semibold text-foreground">
              {formatCurrency(discounts.discountTotal)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Revenue from them</p>
            <p className="text-sm font-semibold text-foreground">
              {formatCurrency(discounts.revenueFromDiscounted)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
