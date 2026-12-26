"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  orderActionPatches,
  type OrderActionKind,
} from "@/lib/order-cache";
import { useOptimisticMutation } from "@/lib/optimistic";
import { useDashboard } from "@/stores/dashboard-store";
import type { OrderDetail } from "@/lib/dashboard-types";

export type { OrderActionKind };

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
export function useOrderActions() {
  const activeStore = useDashboard((state) => state.activeStore);
  const runOptimisticMutation = useOptimisticMutation();
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<OrderActionKind | null>(null);

  const run = useCallback(
    async (orderNumber: string, action: OrderActionKind, reason?: string) => {
      if (!activeStore || busyOrder) return;

      setBusyOrder(orderNumber);
      setBusyAction(action);
      try {
        await runOptimisticMutation<OrderDetail>({
          request: async () => {
            const response = await api.post(
              `/dashboard/orders/${orderNumber}/${action}`,
              action === "cancel" ? { reason } : {},
            );
            const result = response.data?.data as OrderDetail | undefined;
            if (!result?.orderNumber) {
              throw new Error("Order action returned no order data.");
            }
            return result;
          },
          patches: orderActionPatches(
            activeStore,
            orderNumber,
            action,
            reason,
          ),
        });
        toast.success(SUCCESS_MESSAGES[action]);
      } catch (error) {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response
            ?.data?.message ??
          (error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.");
        toast.error(message);
      } finally {
        setBusyOrder(null);
        setBusyAction(null);
      }
    },
    [activeStore, busyOrder, runOptimisticMutation],
  );

  return {
    run,
    busyOrder,
    busyAction,
    isBusy: (orderNumber: string) => busyOrder === orderNumber,
  };
}
