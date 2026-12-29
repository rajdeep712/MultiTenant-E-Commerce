"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  Star,
} from "lucide-react";

import { api } from "@/lib/api";
import { formatINR, toHttps } from "@/lib/format";
import { useAuthStore } from "@/stores/auth-store";
import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import { StoreScopedHeader } from "@/components/store-scoped-header";
import { Button } from "@/components/ui/button";
import { useAccountOrdersCache } from "./account-orders-cache";

const DAY_MS = 24 * 60 * 60 * 1000;

interface BuyerRefund {
  status: string;
  amount: number;
  reference: string | null;
  requestedAt: string | null;
  completedAt: string | null;
  reason: string | null;
}

interface BuyerOrderItem {
  id: string;
  name: string;
  variantName: string | null;
  sizeLabel: string | null;
  image: string | null;
  quantity: number;
  total: number;
  returnPeriodDays: number;
  returnDeadline: string | null;
  canReturn: boolean;
  refund: BuyerRefund | null;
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
  cancelledBy: string | null;
  refund: BuyerRefund | null;
  store: { name: string; slug: string; logo: string | null };
  items: BuyerOrderItem[];
}

interface BuyerOrdersPage {
  orders: BuyerOrder[];
  store: { id: string; name: string; slug: string; logo: string | null } | null;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface AccountOrdersListSnapshot {
  data: BuyerOrdersPage;
  page: number;
  storeId: string | null;
  scrollY: number;
}

const ordersCacheKey = (storeId: string | null, page: number) =>
  `${storeId ?? ""}:${page}`;

const STATUS_COPY: Record<string, string> = {
  PENDING: "Order placed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled by seller",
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

const TIME_ZONE = "Asia/Kolkata";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TIME_ZONE,
  });

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });

const paymentCopy = (order: BuyerOrder) => {
  if (order.refund?.status === "SUCCESS") return "Refunded";
  if (order.refund?.status === "FAILED") return "Refund failed";
  if (order.refund?.status === "CANCELLED") return "Refund cancelled";
  if (order.refund) return "Refund in progress";
  if (order.paymentStatus === "REFUNDED") return "Refunded";
  if (order.paymentStatus === "REFUND_FAILED") return "Refund failed";
  if (order.paymentStatus === "REFUND_PENDING") return "Refund in progress";
  return null;
};

export function AccountOrdersPage() {
  const searchParams = useSearchParams();
  const storeId = searchParams.get("storeId")?.trim() || null;
  const isTenant = Boolean(storeId);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.isLoading);

  const cache = useAccountOrdersCache<AccountOrdersListSnapshot>();
  const [restoredSnapshot] = useState<AccountOrdersListSnapshot | null>(() => {
    const snapshot = cache.get();
    return snapshot && snapshot.storeId === storeId ? snapshot : null;
  });

  const [data, setData] = useState<BuyerOrdersPage | null>(
    restoredSnapshot?.data ?? null,
  );
  const [page, setPage] = useState(restoredSnapshot?.page ?? 1);
  const [loading, setLoading] = useState(!restoredSnapshot);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);

  const pageKey = ordersCacheKey(storeId, page);
  const loadedKeyRef = useRef<string | null>(
    restoredSnapshot
      ? ordersCacheKey(restoredSnapshot.storeId, restoredSnapshot.page)
      : null,
  );
  const restoredScrollRef = useRef(restoredSnapshot?.scrollY ?? 0);
  const scrollRestoreDoneRef = useRef(false);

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
        params: {
          page,
          limit: 10,
          ...(storeId ? { storeId } : {}),
        },
      });
      if (response.data.success) {
        const nextData = response.data.data as BuyerOrdersPage;
        const previous = cache.get();
        const scrollY =
          previous &&
          previous.storeId === storeId &&
          previous.page === nextData.page
            ? previous.scrollY
            : window.scrollY;
        cache.set({
          data: nextData,
          page: nextData.page,
          storeId,
          scrollY,
        });
        setData(nextData);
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
  }, [cache, isAuthenticated, page, storeId]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (loadedKeyRef.current === pageKey) return;
    loadedKeyRef.current = pageKey;
    void load();
  }, [isAuthenticated, load, pageKey]);

  useEffect(() => {
    if (scrollRestoreDoneRef.current || loading || !data) return;
    const target = restoredScrollRef.current;
    if (target <= 0) {
      scrollRestoreDoneRef.current = true;
      return;
    }

    let cancelled = false;
    let frame = 0;
    let timer = 0;
    let attempts = 0;

    const apply = () => {
      if (cancelled) return;
      window.scrollTo(0, target);
      attempts += 1;
      if (attempts < 3) {
        timer = window.setTimeout(apply, 80);
      } else {
        scrollRestoreDoneRef.current = true;
      }
    };

    frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(() => {
        timer = window.setTimeout(apply, 0);
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [data, loading]);

  const handleOrdersClickCapture = (event: MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const href = target.closest("a")?.getAttribute("href");
    if (!href || !href.startsWith("/account/orders/")) return;

    const snapshot = cache.get();
    if (
      !snapshot ||
      snapshot.storeId !== storeId ||
      snapshot.page !== page
    ) {
      return;
    }
    cache.set({ ...snapshot, scrollY: window.scrollY });
  };

  const ordersBase = storeId
    ? `/account/orders?storeId=${encodeURIComponent(storeId)}`
    : "/account/orders";
  const loginRedirect = ordersBase;
  const storeHref = data?.store
    ? `/store/${data.store.slug}`
    : "/marketplace";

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

  const itemReturnable = (item: BuyerOrderItem) => {
    if (!item.canReturn) return false;
    if (!item.returnDeadline || now === null) return true;
    return now < new Date(item.returnDeadline).getTime();
  };

  const daysLeftUntil = (deadline: string | null) => {
    if (!deadline || now === null) return null;
    return Math.max(
      0,
      Math.ceil((new Date(deadline).getTime() - now) / DAY_MS),
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {isTenant ? (
        <StoreScopedHeader
          store={data?.store ?? null}
          title="Orders"
          backHref={storeHref}
          backLabel="Back to store"
        />
      ) : (
        <MarketplaceNavigation />
      )}

      <main
        onClickCapture={handleOrdersClickCapture}
        className={
          isTenant
            ? "mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6"
            : "mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6"
        }
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
              {isTenant
                ? `Orders from ${data?.store?.name ?? "this store"}`
                : "My orders"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isTenant
                ? "These are only your orders from this store."
                : "Each store confirms, ships and settles its own items."}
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
              <Link
                href={`/login?redirect_url=${encodeURIComponent(loginRedirect)}`}
              >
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
            <h2 className="mt-4 text-lg font-medium">
              {isTenant
                ? `No orders from ${data?.store?.name ?? "this store"} yet`
                : "No orders yet"}
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              {isTenant
                ? "Orders you place with this store will appear here."
                : "Your order history will appear here after your first purchase."}
            </p>
            <Button asChild className="mt-5 cursor-pointer rounded-full">
              <Link href={isTenant ? storeHref : "/marketplace"}>
                {isTenant ? "Back to store" : "Browse marketplace"}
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
                      const orderHref = `/account/orders/${order.orderNumber}${
                        storeId
                          ? `?storeId=${encodeURIComponent(storeId)}`
                          : ""
                      }`;
                      const returnableItems = order.items.filter(
                        itemReturnable,
                      );
                      const nextReturnDeadline =
                        returnableItems
                          .map((item) => item.returnDeadline)
                          .filter((value): value is string => Boolean(value))
                          .sort()[0] ?? null;
                      const remaining = daysLeftUntil(nextReturnDeadline);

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
                              <div className="min-w-0">
                                <Link
                                  href={`/store/${order.store.slug}`}
                                  className="block truncate text-sm font-medium hover:underline"
                                >
                                  {order.store.name}
                                </Link>
                                <Link
                                  href={orderHref}
                                  className="mt-0.5 block truncate font-mono text-[10px] text-muted-foreground transition hover:text-foreground hover:underline"
                                >
                                  {order.orderNumber}
                                </Link>
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-1.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                                    STATUS_STYLES[order.status] ??
                                    "bg-muted text-muted-foreground"
                                  }`}
                                >
                                  {order.status === "RETURNED" && refundLabel
                                    ? refundLabel
                                    : order.status === "CANCELLED" &&
                                        order.cancelledBy === "BUYER"
                                      ? "Cancelled by you"
                                      : (STATUS_COPY[order.status] ??
                                        order.status)}
                                </span>
                                <span className="text-sm font-semibold">
                                  {formatINR(order.totalAmount)}
                                </span>
                              </div>
                              <Link
                                href={orderHref}
                                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                              >
                                View order details
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                              {order.status === "DELIVERED" && (
                                <Link
                                  href={orderHref}
                                  className="mt-1 inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-medium transition hover:border-foreground/40 hover:text-foreground"
                                >
                                  <Star className="h-3 w-3" />
                                  Rate this order
                                </Link>
                              )}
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
                                  {(item.variantName || item.sizeLabel) && (
                                    <p className="max-w-[180px] truncate text-[10px] text-muted-foreground">
                                      {item.variantName}
                                      {item.variantName && item.sizeLabel
                                        ? " · "
                                        : ""}
                                      {item.sizeLabel
                                        ? `Size: ${item.sizeLabel}`
                                        : ""}
                                    </p>
                                  )}
                                  <p className="text-[10px] text-muted-foreground">
                                    Qty {item.quantity} · {formatINR(item.total)}
                                  </p>
                                  <p
                                    className={`text-[9px] ${
                                      item.refund
                                        ? item.refund.status === "SUCCESS"
                                          ? "text-emerald-700"
                                          : item.refund.status === "FAILED" ||
                                              item.refund.status ===
                                                "CANCELLED"
                                            ? "text-destructive"
                                            : "text-amber-700"
                                        : "text-muted-foreground"
                                    }`}
                                  >
                                    {item.refund
                                      ? (REFUND_COPY[item.refund.status] ??
                                        item.refund.status)
                                      : item.returnPeriodDays > 0
                                        ? item.returnDeadline
                                          ? `Return by ${formatDate(item.returnDeadline)}`
                                          : `${item.returnPeriodDays}-day return period`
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
                          ) : null}

                          {returnableItems.length > 0 ? (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                              <div className="flex items-start gap-2 text-[11px] text-muted-foreground">
                                <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <div>
                                  <p className="font-medium text-foreground">
                                    {returnableItems.length} item
                                    {returnableItems.length === 1 ? "" : "s"} can
                                    still be returned
                                  </p>
                                  {nextReturnDeadline && (
                                    <p>
                                      Return by{" "}
                                      {formatDate(nextReturnDeadline)}
                                      {remaining !== null
                                        ? ` · ${remaining} day${remaining === 1 ? "" : "s"} left`
                                        : ""}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="cursor-pointer rounded-full"
                              >
                                <Link href={orderHref}>
                                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                  Return items
                                </Link>
                              </Button>
                            </div>
                          ) : !order.refund &&
                            !order.items.some((item) => item.refund) ? (
                            <div className="mt-4 flex items-start gap-2 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
                              <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              <div>
                                {order.status === "DELIVERED" &&
                                order.returnDeadline ? (
                                  <>
                                    <p className="font-medium text-foreground">
                                      Return window closed
                                    </p>
                                    <p>
                                      Closed on{" "}
                                      {formatDate(order.returnDeadline)}.
                                    </p>
                                  </>
                                ) : order.returnPeriodDays > 0 ? (
                                  <p>
                                    The {order.returnPeriodDays}-day return
                                    window starts after delivery.
                                  </p>
                                ) : (
                                  <p>
                                    This order is not eligible for returns.
                                  </p>
                                )}
                              </div>
                            </div>
                          ) : null}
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
    </div>
  );
}
