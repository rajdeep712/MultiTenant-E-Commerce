"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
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
import { OrderStatusBadge } from "@/temp/seller-dashboard-data";
import { couponStatsKey } from "@/lib/coupon-cache";
import { fetchDashboard } from "@/lib/dashboard-cache";
import { useDashboard } from "@/stores/dashboard-store";
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
  orderStatusLabel,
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

const PAGE_SIZE = 5;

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
      <Skeleton className="h-48 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

function SheetPager({
  page,
  total,
  totalPages,
  disabled,
  onPageChange,
}: {
  page: number;
  total: number;
  totalPages: number;
  disabled: boolean;
  onPageChange: (page: number) => void;
}) {
  if (total === 0) return null;

  const start = (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
      <span className="text-[11px] text-muted-foreground">
        Showing {formatNumber(start)}–{formatNumber(end)} of{" "}
        {formatNumber(total)}
      </span>
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-muted-foreground">
          Page {page} of {Math.max(totalPages, 1)}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous page"
            disabled={disabled || page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next page"
            disabled={disabled || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ProductsCard({
  data,
  loading,
  onPageChange,
}: {
  data: CouponStatsDetail;
  loading: boolean;
  onPageChange: (page: number) => void;
}) {
  const { products } = data;
  const page = data.pagination.products;
  const total = page.total;

  return (
    <Card className="border-border shadow-sm">
      <CardContent className="p-0">
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Product-wise usage
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Every product variant ordered with this coupon.
            </p>
          </div>
          {total > 0 && (
            <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {formatNumber(total)} product{total === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {products.length === 0 ? (
          <EmptyState
            icon={PackageCheck}
            title="No product usage yet"
            description="Valid orders that redeem this coupon will appear here."
          />
        ) : (
          <>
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
                  {products.map((product) => (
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
            <SheetPager
              page={page.page}
              total={total}
              totalPages={page.totalPages}
              disabled={loading}
              onPageChange={onPageChange}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AppliedOrdersCard({
  data,
  loading,
  onPageChange,
  onNavigate,
}: {
  data: CouponStatsDetail;
  loading: boolean;
  onPageChange: (page: number) => void;
  onNavigate: () => void;
}) {
  const { appliedOrders } = data;
  const page = data.pagination.orders;
  const total = page.total;

  return (
    <Card className="border-border shadow-sm">
      <CardContent className="p-0">
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Orders using this coupon
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Open any order to view its full details.
            </p>
          </div>
          {total > 0 && (
            <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {formatNumber(total)} order{total === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {appliedOrders.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No coupon orders yet"
            description="Valid orders that redeem this coupon will appear here."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Order
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:table-cell">
                      Customer
                    </th>
                    <th className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Units
                    </th>
                    <th className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Discount
                    </th>
                    <th className="hidden p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
                      Order total
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {appliedOrders.map((order) => (
                    <tr
                      key={order.orderId}
                      className="border-b border-border/50 last:border-0"
                    >
                      <td className="p-3 align-top">
                        <Link
                          href={`/orders/${encodeURIComponent(order.orderNumber)}`}
                          onClick={onNavigate}
                          title={`Open order ${order.orderNumber}`}
                          className="group inline-flex items-center gap-1 whitespace-nowrap rounded font-mono text-xs font-semibold text-foreground transition hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                        >
                          {order.orderNumber}
                          <ArrowUpRight className="h-3 w-3 text-muted-foreground transition group-hover:text-accent" />
                        </Link>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </td>
                      <td className="hidden p-3 align-top md:table-cell">
                        <p className="text-xs font-medium text-foreground">
                          {order.buyerName}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {order.buyerEmail}
                        </p>
                      </td>
                      <td className="p-3 text-right align-top text-xs font-semibold text-foreground">
                        {formatNumber(order.units)}
                      </td>
                      <td className="p-3 text-right align-top text-xs text-foreground">
                        {formatCurrency(order.discountAmount)}
                      </td>
                      <td className="hidden p-3 text-right align-top text-xs text-foreground sm:table-cell">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="p-3 align-top">
                        <OrderStatusBadge
                          status={orderStatusLabel(order.status)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <SheetPager
              page={page.page}
              total={total}
              totalPages={page.totalPages}
              disabled={loading}
              onPageChange={onPageChange}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function CouponStatsSheet({
  couponId,
  open,
  onOpenChange,
}: CouponStatsSheetProps) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [productPage, setProductPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);

  useEffect(() => {
    if (!open) {
      setProductPage(1);
      setOrderPage(1);
    }
  }, [open]);

  const statsKey =
    open && couponId && activeStore
      ? couponStatsKey(activeStore, couponId, {
          productPage,
          orderPage,
          limit: PAGE_SIZE,
        })
      : null;
  const {
    data,
    error: statsError,
    isValidating,
    mutate,
  } = useSWR<CouponStatsDetail>(
    statsKey,
    () =>
      fetchDashboard<CouponStatsDetail>(
        `/dashboard/coupons/${encodeURIComponent(couponId!)}/stats`,
        {
          storeId: activeStore,
          params: {
            productPage,
            orderPage,
            limit: PAGE_SIZE,
          },
        },
      ),
    { keepPreviousData: true },
  );

  const coupon = data?.coupon;
  const initialLoading =
    Boolean(statsKey) && !data && !statsError;
  const loading = Boolean(statsKey) && isValidating;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-hidden p-0 sm:max-w-[50rem]">
        <SheetHeader className="shrink-0 border-b border-border p-4 pr-12">
          <SheetTitle className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
              <TicketPercent className="h-4 w-4" />
            </span>
            Coupon performance
          </SheetTitle>
          <SheetDescription>
            Products and orders that used this coupon. Cancelled and returned
            orders are excluded.
          </SheetDescription>
        </SheetHeader>

        <div
          className="slim-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4"
          data-lenis-prevent
        >
          {initialLoading ? (
            <StatsSkeleton />
          ) : statsError ? (
            <WidgetError
              label="coupon stats"
              onRetry={() => {
                void mutate();
              }}
            />
          ) : !data || !coupon ? (
            <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading coupon stats...
            </div>
          ) : (
            <div
              className={`space-y-5 transition-opacity ${
                loading ? "pointer-events-none opacity-60" : "opacity-100"
              }`}
            >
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

              <ProductsCard
                data={data}
                loading={loading}
                onPageChange={setProductPage}
              />

              <AppliedOrdersCard
                data={data}
                loading={loading}
                onPageChange={setOrderPage}
                onNavigate={() => onOpenChange(false)}
              />
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
