"use client";

import type { ReactNode } from "react";
import {
  Boxes,
  FolderTree,
  ImageIcon,
  Package,
  ReceiptText,
  TicketPercent,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/format";
import type { CouponListItem, CouponStatus } from "@/lib/dashboard-types";

interface CouponDetailsDialogProps {
  coupon: CouponListItem | null;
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

const targetLabel = (coupon: CouponListItem) => {
  if (coupon.scope === "ALL") return "All products";
  if (coupon.scope === "CATEGORIES") {
    return `${coupon.categories.length} categor${coupon.categories.length === 1 ? "y" : "ies"}`;
  }
  return `${coupon.variants.length} variant${coupon.variants.length === 1 ? "" : "s"}`;
};

function Detail({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="text-xs text-foreground">{children}</div>
    </div>
  );
}

export function CouponDetailsDialog({
  coupon,
  open,
  onOpenChange,
}: CouponDetailsDialogProps) {
  if (!coupon) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
              <TicketPercent className="h-4 w-4" />
            </span>
            <span className="truncate">{coupon.name}</span>
          </DialogTitle>
          <DialogDescription>
            {coupon.description || "Coupon details and selected products."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={statusClass[coupon.status]}>
              {statusLabel(coupon.status)}
            </Badge>
            <span className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              {coupon.code}
            </span>
            <span className="text-xs font-medium text-foreground">
              {discountLabel(coupon)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/30 p-3 sm:grid-cols-4">
            <Detail label="Starts">
              {coupon.startsAt
                ? `${formatDateTime(coupon.startsAt)} IST`
                : "Immediately"}
            </Detail>
            <Detail label="Ends">
              {coupon.endsAt
                ? `${formatDateTime(coupon.endsAt)} IST`
                : "No expiry"}
            </Detail>
            <Detail label="Orders used">
              <span className="flex items-center gap-1.5">
                <ReceiptText className="h-3.5 w-3.5 text-muted-foreground" />
                {formatNumber(coupon.orders)}
              </span>
            </Detail>
            <Detail label="Units ordered">
              <span className="flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5 text-muted-foreground" />
                {formatNumber(coupon.units)}
              </span>
            </Detail>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Applies to
                </h3>
                <p className="text-[10px] text-muted-foreground">
                  Selected products for this coupon.
                </p>
              </div>
              <Badge variant="outline" className="gap-1">
                <Boxes className="h-3 w-3" />
                {targetLabel(coupon)}
              </Badge>
            </div>

            {coupon.scope === "ALL" ? (
              <div className="rounded-lg border border-border bg-muted/30 px-3 py-4 text-center text-xs text-muted-foreground">
                This coupon applies to every product in the store.
              </div>
            ) : coupon.scope === "CATEGORIES" ? (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {coupon.categories.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
                    No categories selected.
                  </p>
                ) : (
                  coupon.categories.map((category) => (
                    <div
                      key={category.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <FolderTree className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-foreground">
                            {category.name}
                          </p>
                          {category.parentName && (
                            <p className="truncate text-[10px] text-muted-foreground">
                              in {category.parentName}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {category.type === "GROUP" ? "Group" : "Leaf"}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {coupon.variants.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
                    No product variants selected.
                  </p>
                ) : (
                  coupon.variants.map((variant) => (
                    <div
                      key={variant.id}
                      className="flex items-center gap-3 rounded-lg border border-border p-2"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                        {variant.image ? (
                          <img
                            src={variant.image}
                            alt={variant.productTitle}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <ImageIcon className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-foreground">
                          {variant.productTitle}
                        </p>
                        <p className="truncate text-[10px] text-muted-foreground">
                          {variant.name} · {variant.sku}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-semibold text-foreground">
                          {formatCurrency(variant.price)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatNumber(variant.stock)} in stock
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
