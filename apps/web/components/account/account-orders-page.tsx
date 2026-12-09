"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Package,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { formatINR, toHttps } from "@/lib/format";
import { useAuthStore } from "@/stores/auth-store";
import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const DAY_MS = 24 * 60 * 60 * 1000;

const RETURN_REASONS = [
  "Changed my mind",
  "Item is damaged",
  "Wrong item received",
  "Item does not match description",
] as const;

interface BuyerOrderItem {
  id: string;
  name: string;
  variantName: string | null;
  image: string | null;
  quantity: number;
  total: number;
  returnPeriodDays: number;
}

interface BuyerRefund {
  status: string;
  amount: number;
  reference: string | null;
  requestedAt: string | null;
  completedAt: string | null;
  reason: string | null;
}

interface BuyerOrder {
  orderNumber: string;
  checkoutId: string | null;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
  returnPeriodDays: number;
  returnDeadline: string | null;
  canReturn: boolean;
  refund: BuyerRefund | null;
  store: { name: string; slug: string; logo: string | null };
  items: BuyerOrderItem[];
}

interface BuyerOrdersPage {
  orders: BuyerOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const STATUS_COPY: Record<string, string> = {
  PENDING: "Order placed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURNED: "Return requested",
};

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-500/10 text-amber-700",
  PROCESSING: "bg-sky-500/10 text-sky-700",
  SHIPPED: "bg-indigo-500/10 text-indigo-700",
  DELIVERED: "bg-emerald-500/10 text-emerald-700",
  CANCELLED: "bg-destructive/10 text-destructive",
  RETURNED: "bg-violet-500/10 text-violet-700",
};

const REFUND_COPY: Record<string, string> = {
  PENDING: "Refund queued",
  PROCESSING: "Refund processing",
  SUCCESS: "Refund completed",
  FAILED: "Refund failed",
  CANCELLED: "Refund cancelled",
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const paymentCopy = (order: BuyerOrder) => {
  if (order.refund?.status === "SUCCESS") return "Refunded";
  if (order.refund?.status === "FAILED") return "Refund failed";
  if (order.refund?.status === "CANCELLED") return "Refund cancelled";
  if (order.refund) return "Refund in progress";
  return null;
};

export function AccountOrdersPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.isLoading);

  const [data, setData] = useState<BuyerOrdersPage | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [returnTarget, setReturnTarget] = useState<BuyerOrder | null>(null);
  const [returnReason, setReturnReason] = useState<string>(RETURN_REASONS[0]);
  const [returnNotes, setReturnNotes] = useState("");
  const [returning, setReturning] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;

    setLoading(true);
    setError(null);

    try {
      const response = await api.get("/orders", {
        params: { page, limit: 10 },
      });
      if (response.data.success) {
        setData(response.data.data as BuyerOrdersPage);
      } else {
        setError(response.data.message || "Could not load your orders.");
      }
    } catch (loadError: any) {
      setError(
        loadError?.response?.data?.message ||
          loadError?.message ||
          "Could not load your orders.",
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const groups = useMemo(() => {
    const map = new Map<string, BuyerOrder[]>();
    for (const order of data?.orders ?? []) {
      const key = order.checkoutId ?? order.orderNumber;
      const existing = map.get(key);
      if (existing) existing.push(order);
      else map.set(key, [order]);
    }
    return [...map.entries()];
  }, [data]);

  const canReturnNow = (order: BuyerOrder) => {
    if (!order.canReturn || !order.returnDeadline) return false;
    if (now === null) return true;
    return now < new Date(order.returnDeadline).getTime();
  };

  const daysLeft = (order: BuyerOrder) => {
    if (!order.returnDeadline || now === null) return null;
    return Math.max(
      0,
      Math.ceil((new Date(order.returnDeadline).getTime() - now) / DAY_MS),
    );
  };

  const openReturn = (order: BuyerOrder) => {
    setReturnReason(RETURN_REASONS[0]);
    setReturnNotes("");
    setReturnTarget(order);
  };

  const submitReturn = async () => {
    if (!returnTarget || returning) return;

    setReturning(true);
    try {
      const reason = [returnReason, returnNotes.trim()]
        .filter(Boolean)
        .join(" — ");
      const response = await api.post(
        `/orders/${returnTarget.orderNumber}/return`,
        { reason },
      );

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Could not request a return.");
      }

      toast.success("Return requested. Your refund has been started.");
      setReturnTarget(null);
      setReturnNotes("");
      await load();
    } catch (submitError: any) {
      toast.error(
        submitError?.response?.data?.message ||
          submitError?.message ||
          "Could not request a return.",
      );
    } finally {
      setReturning(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <MarketplaceNavigation />

      <main className="mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
              My orders
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Each store confirms, ships and settles its own items.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void load()}
            disabled={loading}
            className="cursor-pointer rounded-full"
          >
            {loading ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            )}
            Refresh
          </Button>
        </div>

        {authLoading ? (
          <div className="mt-10 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : !isAuthenticated ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-10 text-center">
            <ShoppingBag className="mx-auto h-7 w-7 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-medium">Sign in to see your orders</h2>
            <Button asChild className="mt-5 cursor-pointer rounded-full">
              <Link href="/login?redirect_url=%2Faccount%2Forders">
                Sign in
              </Link>
            </Button>
          </div>
        ) : loading && !data ? (
          <div className="mt-8 space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-2xl border border-border bg-muted/30"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void load()}
              className="mt-4 cursor-pointer rounded-full"
            >
              Try again
            </Button>
          </div>
        ) : groups.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-10 text-center">
            <Package className="mx-auto h-7 w-7 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-medium">No orders yet</h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              Your order history will appear here after your first purchase.
            </p>
            <Button asChild className="mt-5 cursor-pointer rounded-full">
              <Link href="/marketplace">
                Browse marketplace
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {groups.map(([groupKey, orders]) => {
              const placedAt = orders[0]?.createdAt;
              const total = orders.reduce(
                (sum, order) => sum + order.totalAmount,
                0,
              );

              return (
                <section
                  key={groupKey}
                  className="overflow-hidden rounded-2xl border border-border bg-card"
                >
                  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/20 px-5 py-3.5">
                    <div>
                      <p className="text-sm font-medium">
                        Placed {placedAt ? formatDate(placedAt) : "—"}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        {orders.length} store{orders.length === 1 ? "" : "s"}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">{formatINR(total)}</p>
                  </header>

                  <div className="divide-y divide-border">
                    {orders.map((order) => {
                      const refundLabel = paymentCopy(order);
                      const remaining = daysLeft(order);
                      const returnable = canReturnNow(order);
                      const expired =
                        Boolean(order.returnDeadline) &&
                        now !== null &&
                        now >= new Date(order.returnDeadline!).getTime();

                      return (
                        <article key={order.orderNumber} className="p-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted text-xs font-semibold">
                                {order.store.logo ? (
                                  <img
                                    src={toHttps(order.store.logo) ?? ""}
                                    alt=""
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  order.store.name.charAt(0)
                                )}
                              </div>
                              <div>
                                <Link
                                  href={`/store/${order.store.slug}`}
                                  className="text-sm font-medium hover:underline"
                                >
                                  {order.store.name}
                                </Link>
                                <p className="font-mono text-[10px] text-muted-foreground">
                                  {order.orderNumber}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                                  STATUS_STYLES[order.status] ??
                                  "bg-muted text-muted-foreground"
                                }`}
                              >
                                {order.status === "RETURNED" && refundLabel
                                  ? refundLabel
                                  : (STATUS_COPY[order.status] ?? order.status)}
                              </span>
                              <span className="text-sm font-semibold">
                                {formatINR(order.totalAmount)}
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            {order.items.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center gap-2 rounded-xl border border-border p-1.5 pr-3"
                              >
                                <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-muted">
                                  {item.image ? (
                                    <img
                                      src={toHttps(item.image) ?? ""}
                                      alt=""
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <Package className="h-3.5 w-3.5 text-muted-foreground" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="max-w-[180px] truncate text-[11px] font-medium">
                                    {item.name}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground">
                                    Qty {item.quantity} · {formatINR(item.total)}
                                  </p>
                                  <p className="text-[9px] text-muted-foreground">
                                    {item.returnPeriodDays > 0
                                      ? `${item.returnPeriodDays}-day return period`
                                      : "Non-returnable"}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>

                          {order.refund ? (
                            <div
                              className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-[11px] ${
                                order.refund.status === "FAILED" ||
                                order.refund.status === "CANCELLED"
                                  ? "border-destructive/25 bg-destructive/5"
                                  : order.refund.status === "SUCCESS"
                                    ? "border-emerald-500/25 bg-emerald-500/5"
                                    : "border-amber-500/25 bg-amber-500/5"
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                {order.refund.status === "SUCCESS" ? (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
                                ) : order.refund.status === "FAILED" ||
                                  order.refund.status === "CANCELLED" ? (
                                  <AlertCircle className="mt-0.5 h-4 w-4 text-destructive" />
                                ) : (
                                  <Loader2 className="mt-0.5 h-4 w-4 animate-spin text-amber-600" />
                                )}
                                <div>
                                  <p className="font-medium text-foreground">
                                    {REFUND_COPY[order.refund.status] ??
                                      order.refund.status}
                                  </p>
                                  <p className="mt-0.5 text-muted-foreground">
                                    {formatINR(order.refund.amount)} to your
                                    original payment method
                                    {order.refund.completedAt
                                      ? ` · ${formatDateTime(order.refund.completedAt)}`
                                      : ""}
                                  </p>
                                  {order.refund.reference && (
                                    <p className="mt-0.5 font-mono text-[9px] text-muted-foreground">
                                      Ref {order.refund.reference}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {order.refund.status !== "SUCCESS" &&
                                order.refund.status !== "FAILED" &&
                                order.refund.status !== "CANCELLED" && (
                                  <span className="text-[10px] text-muted-foreground">
                                    Usually 5–7 business days after approval.
                                  </span>
                                )}
                            </div>
                          ) : (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                              <div className="flex items-start gap-2 text-[11px] text-muted-foreground">
                                <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <div>
                                  {order.status === "DELIVERED" &&
                                  order.returnDeadline ? (
                                    returnable ? (
                                      <>
                                        <p className="font-medium text-foreground">
                                          Return window open
                                        </p>
                                        <p>
                                          Return by{" "}
                                          {formatDate(order.returnDeadline)}
                                          {remaining !== null
                                            ? ` · ${remaining} day${remaining === 1 ? "" : "s"} left`
                                            : ""}
                                        </p>
                                      </>
                                    ) : (
                                      <>
                                        <p className="font-medium text-foreground">
                                          Return window closed
                                        </p>
                                        <p>
                                          Closed on{" "}
                                          {formatDate(order.returnDeadline)}.
                                        </p>
                                      </>
                                    )
                                  ) : order.returnPeriodDays > 0 ? (
                                    <p>
                                      {order.returnPeriodDays}-day return window
                                      starts after delivery.
                                    </p>
                                  ) : (
                                    <p>This order is not eligible for returns.</p>
                                  )}
                                </div>
                              </div>

                              {returnable && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openReturn(order)}
                                  className="cursor-pointer rounded-full"
                                >
                                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                  Return or refund
                                </Button>
                              )}
                            </div>
                          )}

                          {expired && !returnable && !order.refund && (
                            <p className="mt-2 text-[10px] text-muted-foreground">
                              Returns are no longer available for this order.
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {data && data.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="cursor-pointer rounded-full"
            >
              Previous
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {data.page} of {data.totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= data.totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="cursor-pointer rounded-full"
            >
              Next
            </Button>
          </div>
        )}
      </main>

      <Dialog
        open={Boolean(returnTarget)}
        onOpenChange={(open) => {
          if (!open && !returning) setReturnTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Return order {returnTarget?.orderNumber}</DialogTitle>
            <DialogDescription>
              {returnTarget?.store.name} · {returnTarget ? formatINR(returnTarget.totalAmount) : ""}
              {returnTarget?.returnDeadline
                ? ` · return by ${formatDate(returnTarget.returnDeadline)}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-[11px] text-muted-foreground">
              The seller will arrange the return. Once approved, the full order
              amount is refunded to your original payment method, usually within
              5–7 business days.
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-foreground">
                Why are you returning this order?
              </p>
              <div className="flex flex-wrap gap-1.5">
                {RETURN_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setReturnReason(reason)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                      returnReason === reason
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="return-notes"
                className="text-xs font-medium text-foreground"
              >
                Additional details{" "}
                <span className="text-muted-foreground">(optional)</span>
              </label>
              <textarea
                id="return-notes"
                value={returnNotes}
                onChange={(event) => setReturnNotes(event.target.value)}
                rows={3}
                maxLength={350}
                placeholder="Tell the seller what happened so they can process the return quickly."
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={returning}
              onClick={() => setReturnTarget(null)}
              className="cursor-pointer rounded-full"
            >
              Keep order
            </Button>
            <Button
              type="button"
              disabled={returning}
              onClick={() => void submitReturn()}
              className="cursor-pointer rounded-full"
            >
              {returning ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="mr-1.5 h-4 w-4" />
              )}
              {returning ? "Starting refund…" : "Request return & refund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
