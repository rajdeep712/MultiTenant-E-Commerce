"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellOff,
  CheckCheck,
  Clock3,
  Package,
  PackageX,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ReturnDetailDialog } from "@/components/seller/dashboard/return-detail-dialog";
import { formatCurrency, formatRelativeTime } from "@/lib/format";
import type {
  DashboardNotification,
  ReturnListItem,
} from "@/lib/dashboard-types";
import { useNotifications } from "@/hooks/use-notifications";

const NotificationSkeleton = () => (
  <div className="space-y-3 px-4 py-3">
    <div className="flex gap-3">
      <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-32 animate-pulse rounded bg-muted" />
        <div className="h-2.5 w-full animate-pulse rounded bg-muted" />
        <div className="h-2.5 w-16 animate-pulse rounded bg-muted" />
      </div>
    </div>
  </div>
);

export function NotificationsMenu() {
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    loading,
    refreshing,
    error,
    refresh,
    dismiss,
    clearAll,
  } = useNotifications();
  const [open, setOpen] = useState(false);
  const [selectedRefund, setSelectedRefund] = useState<ReturnListItem | null>(
    null,
  );

  const openNotification = (notification: DashboardNotification) => {
    void dismiss(notification);
    setOpen(false);

    if (notification.type === "REFUND" && notification.refund) {
      setSelectedRefund(notification.refund);
      return;
    }

    router.push(`/orders/${notification.orderNumber}`);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border transition hover:bg-muted"
            />
          }
        >
          <Bell className="h-4 w-4 text-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-foreground" />
          )}
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={8}
          className="w-[min(24rem,calc(100vw-1.5rem))] gap-0 overflow-hidden p-0"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Notifications
              </p>
              <p className="text-[10px] text-muted-foreground">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={refresh}
                disabled={loading || refreshing}
                aria-label="Refresh notifications"
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
              </button>
              <button
                type="button"
                onClick={() => void clearAll()}
                disabled={unreadCount === 0}
                className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[10px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Clear all
              </button>
            </div>
          </div>

          <div className="max-h-[min(26rem,65vh)] overflow-y-auto">
            {loading ? (
              <>
                <NotificationSkeleton />
                <NotificationSkeleton />
                <NotificationSkeleton />
              </>
            ) : error && notifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-xs text-muted-foreground">
                  Could not load notifications.
                </p>
                <button
                  type="button"
                  onClick={refresh}
                  className="mt-2 text-[11px] font-medium text-foreground underline-offset-2 hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <BellOff className="h-6 w-6 text-muted-foreground" />
                <p className="text-xs font-medium text-foreground">
                  No new notifications
                </p>
                <p className="text-[10px] text-muted-foreground">
                  New orders, acceptance reminders and refund requests will
                  appear here.
                </p>
              </div>
            ) : (
              notifications.map((notification) => {
                const Icon =
                  notification.type === "REFUND"
                    ? RotateCcw
                    : notification.type === "ORDER_ACCEPTANCE_REMINDER"
                      ? Clock3
                      : notification.type === "ORDER_AUTO_CANCELLED"
                        ? PackageX
                        : Package;
                const iconTone =
                  notification.type === "REFUND" ||
                  notification.type === "ORDER_ACCEPTANCE_REMINDER"
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : notification.type === "ORDER_AUTO_CANCELLED"
                      ? "bg-red-500/15 text-red-700 dark:text-red-300"
                      : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";

                return (
                  <div
                    key={notification.id}
                    className="group relative border-b border-border/60 last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => openNotification(notification)}
                      className="flex w-full items-start gap-3 px-4 py-3 pr-10 text-left transition hover:bg-muted/50"
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${iconTone}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {notification.title}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {formatRelativeTime(notification.createdAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                          {notification.description}
                        </span>
                        <span className="mt-1 block text-[11px] font-semibold text-foreground">
                          {formatCurrency(notification.amount)}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void dismiss(notification);
                      }}
                      aria-label={`Dismiss ${notification.title}`}
                      className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground opacity-0 shadow-sm transition hover:text-foreground group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>

      {selectedRefund && (
        <ReturnDetailDialog
          row={selectedRefund}
          open={Boolean(selectedRefund)}
          onOpenChange={(next) => {
            if (!next) setSelectedRefund(null);
          }}
        />
      )}
    </>
  );
}
