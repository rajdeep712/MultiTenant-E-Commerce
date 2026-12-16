"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  CalendarClock,
  Loader2,
  PackageCheck,
  Pause,
  Play,
  Plus,
  ReceiptText,
  Search,
  TicketPercent,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { CouponDetailsDialog } from "./coupon-details-dialog";
import { CouponFormSheet } from "./coupon-form-sheet";
import { CouponStatsSheet } from "./coupon-stats-sheet";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/format";
import type {
  CouponListItem,
  CouponListPage,
  CouponStatus,
  CouponStatusFilter,
} from "@/lib/dashboard-types";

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
  if (!coupon.startsAt && !coupon.endsAt) return "Always active";
  if (!coupon.startsAt && coupon.endsAt) {
    return `Ends ${formatDateTime(coupon.endsAt)}`;
  }
  if (coupon.startsAt && !coupon.endsAt) {
    return `Starts ${formatDateTime(coupon.startsAt)}`;
  }
  return `${formatDateTime(coupon.startsAt!)} - ${formatDateTime(coupon.endsAt!)}`;
};

function TableSkeletonRows({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, row) => (
        <tr key={row} className="border-b border-border/50 last:border-0">
          <td className="p-3">
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-2.5 w-20" />
            </div>
          </td>
          <td className="p-3">
            <Skeleton className="h-3 w-20" />
          </td>
          <td className="hidden p-3 sm:table-cell">
            <Skeleton className="h-3 w-24" />
          </td>
          <td className="hidden p-3 lg:table-cell">
            <Skeleton className="h-3 w-32" />
          </td>
          <td className="hidden p-3 md:table-cell">
            <Skeleton className="h-3 w-20" />
          </td>
          <td className="p-3">
            <Skeleton className="h-5 w-16 rounded-full" />
          </td>
          <td className="p-3">
            <Skeleton className="h-7 w-24" />
          </td>
        </tr>
      ))}
    </>
  );
}

const TABS: { value: CouponStatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "EXPIRED", label: "Expired" },
  { value: "INACTIVE", label: "Inactive" },
];

export function CouponsPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState<CouponStatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [data, setData] = useState<CouponListPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsCoupon, setDetailsCoupon] = useState<CouponListItem | null>(
    null,
  );
  const [statsId, setStatsId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CouponListItem | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const search = useDebouncedValue(searchInput.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  useEffect(() => {
    if (!activeStore) {
      setData(null);
      setLoading(false);
      setError(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(false);

    api
      .get("/dashboard/coupons", {
        params: {
          page,
          limit,
          status,
          ...(search ? { search } : {}),
        },
      })
      .then((res) => {
        if (!active) return;
        const next = res.data.data as CouponListPage;
        if (page > Math.max(1, next.totalPages)) {
          setPage(Math.max(1, next.totalPages));
          return;
        }
        setData(next);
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
  }, [activeStore, page, limit, search, status, refreshKey]);

  const refresh = () => setRefreshKey((key) => key + 1);
  const summary = data?.summary;
  const coupons = data?.coupons ?? [];

  const toggleStatus = async (coupon: CouponListItem) => {
    const key = `${coupon.id}:status`;
    setActionBusy(key);
    try {
      await api.patch(`/dashboard/coupons/${coupon.id}/status`, {
        isActive: !coupon.isActive,
      });
      toast.success(
        coupon.isActive ? "Coupon deactivated." : "Coupon updated.",
      );
      refresh();
    } catch {
      toast.error("Could not update this coupon.");
    } finally {
      setActionBusy(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const key = `${deleteTarget.id}:delete`;
    setActionBusy(key);
    try {
      await api.delete(`/dashboard/coupons/${deleteTarget.id}`);
      toast.success("Coupon deleted.");
      setDeleteTarget(null);
      refresh();
    } catch {
      toast.error("Could not delete this coupon.");
    } finally {
      setActionBusy(null);
    }
  };

  const tabCount = (value: CouponStatusFilter) => {
    if (!summary) return 0;
    if (value === "ALL") return summary.total;
    if (value === "ACTIVE") return summary.active;
    if (value === "SCHEDULED") return summary.scheduled;
    if (value === "EXPIRED") return summary.expired;
    return summary.inactive;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Coupons</h1>
          <p className="text-sm text-muted-foreground">
            {loading && !data
              ? "Loading coupons..."
              : `${formatNumber(summary?.total ?? 0)} coupon${
                  (summary?.total ?? 0) === 1 ? "" : "s"
                } in this store`}
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Create coupon
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          label="Active coupons"
          value={formatNumber(summary?.active ?? 0)}
          icon={TicketPercent}
        />
        <StatsCard
          label="Scheduled"
          value={formatNumber(summary?.scheduled ?? 0)}
          icon={CalendarClock}
        />
        <StatsCard
          label="Orders using coupons"
          value={formatNumber(summary?.orders ?? 0)}
          icon={ReceiptText}
        />
        <StatsCard
          label="Units ordered"
          value={formatNumber(summary?.units ?? 0)}
          icon={PackageCheck}
        />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search coupons..."
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="overflow-x-auto">
          <Tabs
            value={status}
            onValueChange={(value) => setStatus(value as CouponStatusFilter)}
          >
            <TabsList className="w-max bg-muted p-0.5">
              {TABS.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="text-xs"
                >
                  {tab.label}
                  {summary && (
                    <span className="ml-1 text-[10px] text-muted-foreground">
                      {formatNumber(tabCount(tab.value))}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          {error && coupons.length === 0 ? (
            <WidgetError label="coupons" onRetry={refresh} />
          ) : !loading && coupons.length === 0 ? (
            <EmptyState
              icon={TicketPercent}
              title={search ? "No matching coupons" : "No coupons yet"}
              description={
                search
                  ? "Try a different coupon name or code."
                  : "Create a coupon to run a targeted offer for your customers."
              }
              action={
                !search ? (
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    Create coupon
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Coupon
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Discount
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
                      Applies to
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                      Validity
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:table-cell">
                      Usage
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Status
                    </th>
                    <th className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <TableSkeletonRows rows={limit} />
                  ) : (
                    coupons.map((coupon) => {
                      const busyStatus = actionBusy === `${coupon.id}:status`;
                      const busyDelete = actionBusy === `${coupon.id}:delete`;
                      return (
                        <tr
                          key={coupon.id}
                          tabIndex={0}
                          aria-label={`View details for ${coupon.name}`}
                          onClick={() => setDetailsCoupon(coupon)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setDetailsCoupon(coupon);
                            }
                          }}
                          className="cursor-pointer border-b border-border/50 transition last:border-0 hover:bg-muted/30 focus-visible:bg-muted/30 focus-visible:outline-none"
                        >
                          <td className="p-3">
                            <p className="text-xs font-semibold text-foreground">
                              {coupon.name}
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                                {coupon.code}
                              </span>
                              {coupon.description && (
                                <span className="max-w-[14rem] truncate text-[10px] text-muted-foreground">
                                  {coupon.description}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-xs font-semibold text-foreground">
                            {discountLabel(coupon)}
                          </td>
                          <td className="hidden p-3 text-xs text-muted-foreground sm:table-cell">
                            {scopeLabel(coupon)}
                          </td>
                          <td className="hidden p-3 text-xs text-muted-foreground lg:table-cell">
                            {validityLabel(coupon)}
                          </td>
                          <td className="hidden p-3 md:table-cell">
                            <p className="text-xs font-medium text-foreground">
                              {formatNumber(coupon.orders)} order
                              {coupon.orders === 1 ? "" : "s"}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {formatNumber(coupon.units)} unit
                              {coupon.units === 1 ? "" : "s"}
                            </p>
                          </td>
                          <td className="p-3">
                            <Badge
                              variant="outline"
                              className={statusClass[coupon.status]}
                            >
                              {statusLabel(coupon.status)}
                            </Badge>
                          </td>
                          <td
                            className="p-3"
                            onClick={(event) => event.stopPropagation()}
                            onKeyDown={(event) => event.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="View stats"
                                onClick={() => setStatsId(coupon.id)}
                              >
                                <BarChart3 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title={
                                  coupon.isActive
                                    ? "Deactivate coupon"
                                    : "Activate coupon"
                                }
                                disabled={busyStatus}
                                onClick={() => toggleStatus(coupon)}
                              >
                                {busyStatus ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : coupon.isActive ? (
                                  <Pause className="h-3.5 w-3.5" />
                                ) : (
                                  <Play className="h-3.5 w-3.5" />
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Delete coupon"
                                disabled={busyDelete}
                                onClick={() => setDeleteTarget(coupon)}
                              >
                                {busyDelete ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                )}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          <PaginationBar
            label="coupons"
            page={page}
            limit={limit}
            total={data?.total ?? 0}
            totalPages={data?.totalPages ?? 0}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        </CardContent>
      </Card>

      <CouponFormSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={refresh}
      />

      <CouponDetailsDialog
        coupon={detailsCoupon}
        open={Boolean(detailsCoupon)}
        onOpenChange={(open) => {
          if (!open) setDetailsCoupon(null);
        }}
      />

      <CouponStatsSheet
        couponId={statsId}
        open={Boolean(statsId)}
        onOpenChange={(open) => {
          if (!open) setStatsId(null);
        }}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this coupon?</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `"${deleteTarget.name}" (${deleteTarget.code}) will be removed from your coupons. Its past usage stats are preserved.`
                : "This coupon will be removed from your coupons."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={Boolean(
                deleteTarget && actionBusy === `${deleteTarget.id}:delete`,
              )}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={Boolean(
                deleteTarget && actionBusy === `${deleteTarget.id}:delete`,
              )}
            >
              {deleteTarget &&
                actionBusy === `${deleteTarget.id}:delete` && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
              Delete coupon
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
