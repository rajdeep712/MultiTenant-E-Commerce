"use client";

import {
  BadgeIndianRupee,
  CalendarClock,
  MessageSquare,
  Package,
  RotateCcw,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency, formatDateTime, orderStatusLabel, titleCase } from "@/lib/format";
import type { ReturnListItem } from "@/lib/dashboard-types";

const statusClass = (status: string) => {
  if (status === "SUCCESS") {
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  }
  if (status === "PENDING" || status === "PROCESSING") {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
  }
  return "bg-red-500/15 text-red-700 dark:text-red-300";
};

const statusLabel = (status: string) =>
  status === "SUCCESS" ? "Refunded" : titleCase(status);

const isSellerCancelled = (row: ReturnListItem) =>
  row.orderStatus === "CANCELLED" && row.cancelledBy === "SELLER";

const itemLabel = (row: ReturnListItem) => {
  if (isSellerCancelled(row)) return "_";
  return (
    row.itemName ??
    (row.quantity !== null ? "Item details unavailable" : "Entire order")
  );
};

const itemMeta = (row: ReturnListItem) =>
  [row.itemSku, row.quantity !== null ? `Qty ${row.quantity}` : null]
    .filter(Boolean)
    .join(" · ");

const cancelledByLabel = (row: ReturnListItem) => {
  if (row.orderStatus !== "CANCELLED") return null;
  if (row.cancelledBy === "SELLER") return "Seller";
  if (row.cancelledBy === "BUYER") return "Buyer";
  return null;
};

const reasonLabel = (row: ReturnListItem) => {
  if (row.orderStatus === "CANCELLED") {
    if (row.cancelledBy === "SELLER") return "Seller cancellation reason";
    if (row.cancelledBy === "BUYER") return "Buyer cancellation reason";
    return "Cancellation reason";
  }
  if (row.orderStatus === "RETURNED") return "Return reason";
  return "Reason";
};

export function ReturnDetailDialog({
  row,
  open,
  onOpenChange,
}: {
  row: ReturnListItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4" />
            Refund details
          </DialogTitle>
          <DialogDescription>
            {row.orderNumber} · {row.buyerName} · Order{" "}
            {orderStatusLabel(row.orderStatus, row.cancelledBy)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-xl border border-border bg-muted/20 p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Amount refunded
                </p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {formatCurrency(row.amount)}
                </p>
              </div>
              <span
                className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${statusClass(row.status)}`}
              >
                {statusLabel(row.status)}
              </span>
            </div>
          </div>

          {cancelledByLabel(row) && (
            <div className="rounded-xl border border-border p-3">
              <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Cancelled by
              </div>
              <p className="mt-1 text-xs font-medium text-foreground">
                {cancelledByLabel(row)}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-border p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              <Package className="h-3 w-3" /> Items returned
            </div>
            <p className="mt-1 text-xs font-medium text-foreground">
              {itemLabel(row)}
            </p>
            {itemMeta(row) && (
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {itemMeta(row)}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              <MessageSquare className="h-3 w-3" /> {reasonLabel(row)}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-foreground">
              {row.reason ?? "No reason was provided with this refund request."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-lg border border-border p-2.5">
              <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <CalendarClock className="h-3 w-3" /> Requested
              </p>
              <p className="mt-0.5 font-medium text-foreground">
                {formatDateTime(row.requestedAt)}
              </p>
            </div>
            <div className="rounded-lg border border-border p-2.5">
              <p className="text-[10px] text-muted-foreground">Completed</p>
              <p className="mt-0.5 font-medium text-foreground">
                {row.completedAt ? formatDateTime(row.completedAt) : "—"}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border p-2.5">
            <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <BadgeIndianRupee className="h-3 w-3" /> Refund reference
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-foreground">
              {row.reference ?? "—"}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
