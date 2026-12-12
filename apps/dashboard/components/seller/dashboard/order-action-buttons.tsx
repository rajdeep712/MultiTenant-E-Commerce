"use client";

import { useState } from "react";
import { Check, Loader2, PackageCheck, Truck, Undo2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OrderActions } from "@/lib/dashboard-types";
import type { OrderActionKind } from "@/hooks/use-order-actions";

interface OrderActionButtonsProps {
  orderNumber: string;
  actions: OrderActions;
  busy: boolean;
  busyAction: OrderActionKind | null;
  run: (
    orderNumber: string,
    action: OrderActionKind,
    reason?: string,
  ) => Promise<void>;
  size?: "sm" | "md";
}

const baseButton =
  "inline-flex items-center justify-center gap-1 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50";

export function OrderActionButtons({
  orderNumber,
  actions,
  busy,
  busyAction,
  run,
  size = "sm",
}: OrderActionButtonsProps) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");

  const sizing = size === "md" ? "h-8 px-3 text-xs" : "h-7 px-2.5 text-[11px]";
  const iconSize = size === "md" ? "h-3.5 w-3.5" : "h-3 w-3";

  const handleCancel = async () => {
    await run(orderNumber, "cancel", reason.trim() || undefined);
    setCancelOpen(false);
    setReason("");
  };

  if (
    !actions.canConfirm &&
    !actions.canCancel &&
    !actions.canUndo &&
    !actions.canShip &&
    !actions.canDeliver
  ) {
    return null;
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center justify-end gap-1">
      {actions.canConfirm && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(orderNumber, "confirm")}
          className={`${baseButton} ${sizing} bg-emerald-600 text-white hover:bg-emerald-600/90`}
        >
          {busy && busyAction === "confirm" ? (
            <Loader2 className={`${iconSize} animate-spin`} />
          ) : (
            <Check className={iconSize} />
          )}
          Confirm
        </button>
      )}

      {actions.canShip && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(orderNumber, "ship")}
          className={`${baseButton} ${sizing} border border-sky-500/40 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20`}
        >
          {busy && busyAction === "ship" ? (
            <Loader2 className={`${iconSize} animate-spin`} />
          ) : (
            <Truck className={iconSize} />
          )}
          Ship
        </button>
      )}

      {actions.canDeliver && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(orderNumber, "deliver")}
          className={`${baseButton} ${sizing} bg-emerald-600 text-white hover:bg-emerald-600/90`}
        >
          {busy && busyAction === "deliver" ? (
            <Loader2 className={`${iconSize} animate-spin`} />
          ) : (
            <PackageCheck className={iconSize} />
          )}
          Deliver
        </button>
      )}

      {actions.canCancel && (
        <button
          type="button"
          disabled={busy}
          onClick={() => setCancelOpen(true)}
          className={`${baseButton} ${sizing} border border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20`}
        >
          {busy && busyAction === "cancel" ? (
            <Loader2 className={`${iconSize} animate-spin`} />
          ) : (
            <X className={iconSize} />
          )}
          Cancel
        </button>
      )}

      {actions.canUndo && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(orderNumber, "undo")}
          className={`${baseButton} ${sizing} border border-border text-muted-foreground hover:bg-muted hover:text-foreground`}
        >
          {busy && busyAction === "undo" ? (
            <Loader2 className={`${iconSize} animate-spin`} />
          ) : (
            <Undo2 className={iconSize} />
          )}
          Undo
        </button>
      )}

      <Dialog
        open={cancelOpen}
        onOpenChange={(open) => {
          if (!open) setCancelOpen(false);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel order {orderNumber}?</DialogTitle>
            <DialogDescription>
              The order will be cancelled and a full Cashfree refund will be
              initiated to the buyer. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <label
              htmlFor={`cancel-reason-${orderNumber}`}
              className="text-xs font-medium text-foreground"
            >
              Reason <span className="text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id={`cancel-reason-${orderNumber}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              placeholder="e.g. Out of stock, customer requested cancellation"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => setCancelOpen(false)}
              disabled={busy}
              className={`${baseButton} h-8 px-3 text-xs border border-border text-foreground hover:bg-muted`}
            >
              Keep order
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={busy}
              className={`${baseButton} h-8 px-3 text-xs bg-destructive text-destructive-foreground hover:bg-destructive/90`}
            >
              {busy && busyAction === "cancel" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <X className="h-3.5 w-3.5" />
              )}
              Cancel &amp; refund
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>

      {actions.canConfirm && (
        <p
          title="Once an order is confirmed, it cannot be cancelled."
          className={`text-right leading-tight text-muted-foreground ${
            size === "md" ? "text-[11px]" : "text-[10px]"
          }`}
        >
          Once confirmed, this order cannot be cancelled.
        </p>
      )}
    </div>
  );
}
