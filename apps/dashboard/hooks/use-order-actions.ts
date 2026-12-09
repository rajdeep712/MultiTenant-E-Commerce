"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";

export type OrderActionKind =
  | "confirm"
  | "cancel"
  | "undo"
  | "ship"
  | "deliver";

const SUCCESS_MESSAGES: Record<OrderActionKind, string> = {
  confirm: "Order confirmed — moved to processing.",
  cancel: "Order cancelled and a Cashfree refund was initiated.",
  undo: "Order reverted to pending.",
  ship: "Order marked as shipped.",
  deliver: "Order delivered — the return window has started.",
};

/**
 * Runs a seller order action (confirm / cancel / undo) with a shared busy
 * state so buttons can show a spinner and block repeat clicks.
 */
export function useOrderActions(onDone?: () => void) {
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<OrderActionKind | null>(null);

  const run = useCallback(
    async (orderNumber: string, action: OrderActionKind, reason?: string) => {
      if (busyOrder) return;

      setBusyOrder(orderNumber);
      setBusyAction(action);
      try {
        await api.post(
          `/dashboard/orders/${orderNumber}/${action}`,
          action === "cancel" ? { reason } : {},
        );
        toast.success(SUCCESS_MESSAGES[action]);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("orders:changed"));
        }
        onDone?.();
      } catch (error) {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response
            ?.data?.message ?? "Something went wrong. Please try again.";
        toast.error(message);
      } finally {
        setBusyOrder(null);
        setBusyAction(null);
      }
    },
    [busyOrder, onDone],
  );

  return {
    run,
    busyOrder,
    busyAction,
    isBusy: (orderNumber: string) => busyOrder === orderNumber,
  };
}
