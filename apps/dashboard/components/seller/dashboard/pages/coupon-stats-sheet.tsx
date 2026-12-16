"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  PackageCheck,
  ReceiptText,
  ShoppingBag,
  TicketPercent,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
} from "@/lib/format";
import type {
  CouponListItem,
  CouponStatsDetail,
  CouponStatus,
} from "@/lib/dashboard-types";

interface CouponStatsSheetProps {
  couponId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusClass: Record<CouponStatus, string> = {
  ACTIVE:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  SCHEDULED:
    "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-300",
  EXPIRED:
    "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300",
  INACTIVE: "border-border bg-muted text-muted-foreground",
};

const statusLabel = (status: CouponStatus) =>
  status.charAt(0) + status.slice(1).toLowerCase();

const scopeLabel = (coupon: CouponListItem) => {
  if (coupon.scope === "ALL") return "All products";
  if (coupon.scope === "CATEGORIES") {
    return `${coupon.categories.length} categor${coupon.categories.length === 1 ? "y" : "ies"}`;
  }
  return `${coupon.variants.length} variant${coupon.variants.length === 1 ? "" : "s"}`;
};

const discountLabel = (coupon: CouponListItem) => {
  if (coupon.discountType === "PERCENTAGE") {
    const percentage = `${coupon.discountValue.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}% off`;
    return coupon.maxDiscountAmount != null
      ? `${percentage} upto ${formatCurrency(coupon.maxDiscountAmount)}`
      : percentage;
  }
  return `${formatCurrency(coupon.discountValue)} off`;
};

const validityLabel = (coupon: CouponListItem) => {
  if (!coupon.startsAt && !coupon.endsAt) return "No start or end date";
  if (!coupon.startsAt && coupon.endsAt) {
    return `Until ${formatDateTime(coupon.endsAt)}`;
  }
  if (coupon.startsAt && !coupon.endsAt) {
    return `From ${formatDateTime(coupon.startsAt)}`;
  }
  return `${formatDateTime(coupon.startsAt!)} to ${formatDateTime(coupon.endsAt!)}`;
};

function StatsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {[1, 2, 3, 4].map((item) => (
          <Card key={item} className="border-border shadow-sm">
            <CardContent className="space-y-2 p-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-6 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Skeleton className="h-44 w-full rounded-xl" />
    </div>
  );
}

export function CouponStatsSheet({
  couponId,
  open,
  onOpenChange,
}: CouponStatsSheetProps) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [data, setData] = useState<CouponStatsDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!open || !couponId || !activeStore) {
      setData(null);
      setLoading(false);
      setError(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(false);
    setData(null);

    api
      .get(`/dashboard/coupons/${couponId}/stats`)
      .then((res) => {
        if (!active) return;
        setData(res.data.data as CouponStatsDetail);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeStore, couponId, open, retryKey]);

  const coupon = data?.coupon;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-hidden p-0 sm:max-w-[44rem]">
        <SheetHeader className="border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
              <TicketPercent className="h-4 w-4" />
            </span>
            Coupon performance
          </SheetTitle>
          <SheetDescription>
            Orders and products that used this coupon.
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {loading ? (
            <StatsSkeleton />
          ) : error ? (
            <WidgetError
              label="coupon stats"
              onRetry={() => setRetryKey((key) => key + 1)}
            />
          ) : !data || !coupon ? (
            <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading coupon stats...
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-foreground">
                      {coupon.name}
                    </h2>
                    <Badge
                      variant="outline"
                      className={statusClass[coupon.status]}
                    >
                      {statusLabel(coupon.status)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <span className="font-mono font-semibold text-foreground">
                      {coupon.code}
                    </span>{" "}
                    - {scopeLabel(coupon)} · {discountLabel(coupon)}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
                  {validityLabel(coupon)}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <StatsCard
                  label="Orders used"
                  value={formatNumber(data.totals.orders)}
                  icon={ReceiptText}
                />
                <StatsCard
                  label="Units ordered"
                  value={formatNumber(data.totals.units)}
                  icon={PackageCheck}
                />
                <StatsCard
                  label="Sales recorded"
                  value={formatCurrency(data.totals.revenue)}
                  icon={ShoppingBag}
                />
                <StatsCard
                  label="Discount given"
                  value={formatCurrency(data.totals.discountAmount)}
                  icon={TicketPercent}
                />
              </div>

              <Card className="border-border shadow-sm">
                <CardContent className="p-0">
                  <div className="border-b border-border px-4 py-3">
                    <h3 className="text-sm font-semibold text-foreground">
                      Product-wise usage
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Every product variant ordered with this coupon.
                    </p>
                  </div>

                  {data.products.length === 0 ? (
                    <EmptyState
                      icon={PackageCheck}
                      title="No product usage yet"
                      description="Product-wise stats will appear here after customers redeem this coupon at checkout."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border bg-muted/50">
                            <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                              Product
                            </th>
                            <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
                              SKU
                            </th>
                            <th className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                              Units
                            </th>
                            <th className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                              Orders
                            </th>
                            <th className="hidden p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:table-cell">
                              Sales
                            </th>
                            <th className="hidden p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                              Discount
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.products.map((product) => (
                            <tr
                              key={`${product.productGroupId}-${product.variantId ?? "none"}`}
                              className="border-b border-border/50 last:border-0"
                            >
                              <td className="p-3">
                                <p className="text-xs font-medium text-foreground">
                                  {product.productTitle}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {product.variantName ?? "Product"}
                                </p>
                              </td>
                              <td className="hidden p-3 text-xs text-muted-foreground sm:table-cell">
                                {product.sku ?? "-"}
                              </td>
                              <td className="p-3 text-right text-xs font-semibold text-foreground">
                                {formatNumber(product.units)}
                              </td>
                              <td className="p-3 text-right text-xs text-foreground">
                                {formatNumber(product.orders)}
                              </td>
                              <td className="hidden p-3 text-right text-xs text-foreground md:table-cell">
                                {formatCurrency(product.revenue)}
                              </td>
                              <td className="hidden p-3 text-right text-xs text-foreground lg:table-cell">
                                {formatCurrency(product.discountAmount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
