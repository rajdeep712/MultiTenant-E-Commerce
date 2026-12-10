"use client";

import {
  BadgeIndianRupee,
  Banknote,
  CalendarClock,
  ReceiptText,
  RotateCcw,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  titleCase,
} from "@/lib/format";
import type {
  SettlementDetail,
  SettlementRefundLine,
} from "@/lib/dashboard-types";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  SUCCESS: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  CANCELLED: "bg-muted text-muted-foreground",
  REVERSED: "bg-destructive/15 text-destructive",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Awaiting return window",
  SUCCESS: "Settled",
  CANCELLED: "Cancelled",
  REVERSED: "Reversed",
};

const refundStatusClass = (status: string) => {
  if (status === "SUCCESS") {
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  }
  if (status === "PENDING" || status === "PROCESSING") {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
  }
  return "bg-red-500/15 text-red-700 dark:text-red-300";
};

function DetailSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}

function AmountRow({
  label,
  value,
  strong = false,
  muted = false,
}: {
  label: string;
  value: number;
  strong?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span
        className={
          strong
            ? "text-sm font-semibold text-foreground"
            : muted
              ? "text-muted-foreground"
              : "text-foreground"
        }
      >
        {label}
      </span>
      <span
        className={
          strong
            ? "text-sm font-semibold text-foreground"
            : "font-medium text-foreground"
        }
      >
        {value < 0
          ? `− ${formatCurrency(Math.abs(value))}`
          : formatCurrency(value)}
      </span>
    </div>
  );
}

function RefundRow({ refund }: { refund: SettlementRefundLine }) {
  return (
    <div className="flex flex-col gap-1.5 px-3 py-2.5 text-[11px] sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className="line-clamp-2 text-xs font-medium text-foreground">
          {refund.itemName ?? "Order-level refund"}
        </p>
        {refund.reason && (
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            Reason: {refund.reason}
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
          {refund.requestedAt && (
            <span>Requested {formatDateTime(refund.requestedAt)}</span>
          )}
          {refund.completedAt && (
            <span>Completed {formatDateTime(refund.completedAt)}</span>
          )}
        </div>
        {refund.reference && (
          <p className="mt-1 truncate font-mono text-[10px] text-muted-foreground">
            {refund.reference}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[9px] font-medium ${refundStatusClass(refund.status)}`}
        >
          {refund.status === "SUCCESS"
            ? "Refunded"
            : titleCase(refund.status)}
        </span>
        <span className="text-xs font-semibold text-foreground">
          − {formatCurrency(refund.amount)}
        </span>
      </div>
    </div>
  );
}

export function SettlementDetailDialog({
  settlementId,
  open,
  onOpenChange,
}: {
  settlementId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const settlement = useWidget<SettlementDetail>(
    `/dashboard/settlements/${settlementId}`,
  );
  const data = settlement.data;
  const pendingRefunds =
    data?.refunds.filter(
      (refund) =>
        refund.status === "PENDING" || refund.status === "PROCESSING",
    ) ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4" />
            Settlement breakdown
          </DialogTitle>
          <DialogDescription>
            {data
              ? `${data.orderNumber} · ${data.buyerName}`
              : "Loading settlement details…"}
          </DialogDescription>
        </DialogHeader>

        {settlement.loading ? (
          <DetailSkeleton />
        ) : settlement.error || !data ? (
          <WidgetError label="settlement" onRetry={settlement.retry} />
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-border bg-muted/20 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Settlement amount
                  </p>
                  <p className="mt-1 text-2xl font-bold text-foreground">
                    {formatCurrency(data.amount)}
                  </p>
                </div>
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    STATUS_STYLES[data.status] ??
                    "bg-muted text-muted-foreground"
                  }`}
                >
                  {STATUS_LABELS[data.status] ?? titleCase(data.status)}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="h-3 w-3" />
                  {data.settledAt
                    ? `Settled ${formatDate(data.settledAt)}`
                    : `Eligible ${formatDate(data.eligibleAt)}`}
                </span>
                {data.bankLast4 && (
                  <span className="inline-flex items-center gap-1">
                    <Banknote className="h-3 w-3" />A/C •••• {data.bankLast4}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border p-3">
              <div className="flex items-center gap-1.5">
                <BadgeIndianRupee className="h-3.5 w-3.5 text-muted-foreground" />
                <p className="text-xs font-semibold text-foreground">
                  How this amount was calculated
                </p>
              </div>
              <div className="mt-2.5 space-y-1.5 text-xs">
                <AmountRow
                  label="Item subtotal"
                  value={data.breakdown.subtotal}
                />
                <AmountRow
                  label="Shipping"
                  value={data.breakdown.shippingAmount}
                />
                {data.breakdown.taxAmount > 0 && (
                  <AmountRow
                    label="Tax"
                    value={data.breakdown.taxAmount}
                  />
                )}
                {data.breakdown.discountAmount > 0 && (
                  <AmountRow
                    label="Discount"
                    value={-data.breakdown.discountAmount}
                  />
                )}
                <div className="border-t border-border pt-1.5">
                  <AmountRow
                    label="Order total"
                    value={data.breakdown.orderTotal}
                    muted
                  />
                </div>
                <AmountRow
                  label="Refunds deducted"
                  value={-data.refundedAmount}
                />
                <div className="border-t border-border pt-1.5">
                  <AmountRow
                    label="Settlement amount"
                    value={data.amount}
                    strong
                  />
                </div>
              </div>
              <p className="mt-2 rounded-lg bg-muted/40 px-2 py-1.5 text-[10px] text-muted-foreground">
                {formatCurrency(data.breakdown.orderTotal)} order total −{" "}
                {formatCurrency(data.refundedAmount)} refunds ={" "}
                {formatCurrency(data.amount)} settlement
              </p>
              {pendingRefunds.length > 0 && (
                <p className="mt-1.5 text-[10px] text-amber-700 dark:text-amber-300">
                  {pendingRefunds.length} refund
                  {pendingRefunds.length === 1 ? " is" : "s are"} still
                  pending. Only successful refunds reduce the settlement.
                </p>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-border">
              <div className="flex items-center gap-1.5 border-b border-border bg-muted/30 px-3 py-2">
                <RotateCcw className="h-3 w-3 text-muted-foreground" />
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Refunds ({data.refunds.length})
                </p>
              </div>
              {data.refunds.length > 0 ? (
                <div className="divide-y divide-border">
                  {data.refunds.map((refund) => (
                    <RefundRow key={refund.id} refund={refund} />
                  ))}
                </div>
              ) : (
                <p className="px-3 py-4 text-center text-[11px] text-muted-foreground">
                  No refunds against this order. The settlement is the full
                  order value.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg border border-border p-2.5">
                <p className="text-[10px] text-muted-foreground">Delivered</p>
                <p className="mt-0.5 font-medium text-foreground">
                  {data.deliveredAt ? formatDate(data.deliveredAt) : "—"}
                </p>
              </div>
              <div className="rounded-lg border border-border p-2.5">
                <p className="text-[10px] text-muted-foreground">Settled</p>
                <p className="mt-0.5 font-medium text-foreground">
                  {data.settledAt ? formatDate(data.settledAt) : "—"}
                </p>
              </div>
              <div className="col-span-2 rounded-lg border border-border p-2.5">
                <p className="text-[10px] text-muted-foreground">
                  Settlement reference
                </p>
                <p className="mt-0.5 truncate font-mono text-[10px] text-foreground">
                  {data.reference ?? "—"}
                </p>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
