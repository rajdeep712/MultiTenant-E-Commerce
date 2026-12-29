"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import { api } from "@/lib/api";
import { formatINR } from "@/lib/format";
import { useCartStore } from "@/stores/cart-store";
import { useStoreCartStore } from "@/stores/store-cart-store";
import { Button } from "@/components/ui/button";
import { formatCheckoutMoney } from "@/components/checkout/checkout-delivery-options";

type CheckoutOrigin = "MARKETPLACE" | "TENANT";

interface CheckoutSummary {
  checkoutId: string;
  cashfreePaymentReference: string | null;
  paymentSessionId: string | null;
  cashfreeEnv: string | null;
  cancelRequestedAt: string | null;
  status: string;
  origin: CheckoutOrigin;
  totalAmount: number;
  currency: string;
  paidAt: string | null;
  expiresAt: string | null;
  orders: {
    orderNumber: string;
    storeId: string;
    storeName: string;
    status: string;
    paymentStatus: string;
    totalAmount: number;
  }[];
}

const DB_POLL_INTERVAL_MS = 2000;
const DB_POLL_WINDOW_MS = 10000;

export function CheckoutVerifyPage() {
  const searchParams = useSearchParams();
  const checkoutId = searchParams.get("checkout_id") ?? "";
  const orderId = searchParams.get("order_id") ?? "";

  const [checkout, setCheckout] = useState<CheckoutSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(true);
  const [pending, setPending] = useState(false);
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const timerRef = useRef<number | null>(null);
  const pollUntilRef = useRef(0);
  const runIdRef = useRef(0);

  const loadCart = useCartStore((s) => s.loadCart);
  const loadStoreCart = useStoreCartStore((s) => s.load);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const applySummary = useCallback(
    (data: CheckoutSummary): boolean => {
      setCheckout(data);
      setNow(Date.now());

      if (data.status === "PAID") {
        setError(null);
        setPending(false);
        setVerifying(false);

        const paidStoreId =
          data.origin === "TENANT" ? data.orders[0]?.storeId : undefined;
        if (paidStoreId) {
          void loadStoreCart(paidStoreId, { force: true });
        } else {
          void loadCart();
        }

        return true;
      }

      const expired = data.status === "EXPIRED";
      if (data.status === "FAILED" || data.status === "CANCELLED" || expired) {
        setPending(false);
        setVerifying(false);
        setError(
          expired
            ? "This payment session expired before it was completed."
            : data.status === "CANCELLED"
              ? "Payment cancelled. Your stock hold has been released."
              : "The payment did not complete.",
        );
        return true;
      }

      setVerifying(false);
      setPending(true);
      return false;
    },
    [loadCart, loadStoreCart],
  );

  const pollCheckout = useCallback(
    async (id: string, runId: number) => {
      timerRef.current = null;
      if (runIdRef.current !== runId) return;

      if (Date.now() >= pollUntilRef.current) {
        setVerifying(false);
        setPending(true);
        return;
      }

      try {
        const response = await api.get(`/checkout/${id}`);
        if (runIdRef.current !== runId) return;

        if (!response.data.success) {
          throw new Error(
            response.data.message || "Could not verify the payment.",
          );
        }

        const data = response.data.data as CheckoutSummary;
        if (applySummary(data)) return;

        timerRef.current = window.setTimeout(
          () => void pollCheckout(id, runId),
          DB_POLL_INTERVAL_MS,
        );
      } catch {
        if (runIdRef.current !== runId) return;
        setVerifying(false);
        setPending(true);
      }
    },
    [applySummary],
  );

  const verify = useCallback(async () => {
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    clearTimer();

    if (!checkoutId && !orderId) {
      setError("Missing checkout reference.");
      setVerifying(false);
      setPending(false);
      return;
    }

    setVerifying(true);
    setPending(false);
    setError(null);

    try {
      const response = await api.get("/checkout/verify", {
        params: {
          ...(checkoutId ? { checkout_id: checkoutId } : {}),
          ...(orderId ? { order_id: orderId } : {}),
        },
      });

      if (runIdRef.current !== runId) return;

      if (!response.data.success) {
        throw new Error(response.data.message || "Could not verify the payment.");
      }

      const data = response.data.data as CheckoutSummary;
      if (applySummary(data)) return;

      pollUntilRef.current = Date.now() + (data.cancelRequestedAt ? 120_000 : DB_POLL_WINDOW_MS);
      timerRef.current = window.setTimeout(
        () => void pollCheckout(data.checkoutId, runId),
        DB_POLL_INTERVAL_MS,
      );
    } catch (verificationError: any) {
      if (runIdRef.current !== runId) return;
      if (checkoutId) {
        try {
          const snapshot = await api.get(`/checkout/${encodeURIComponent(checkoutId)}`);
          if (runIdRef.current !== runId) return;
          if (snapshot.data.success) {
            const data = snapshot.data.data as CheckoutSummary;
            if (!applySummary(data)) {
              setActionError("Cashfree status is temporarily unavailable. You can check again or cancel the transaction.");
            }
            return;
          }
        } catch {
          if (runIdRef.current !== runId) return;
        }
      }
      setError(
        verificationError?.response?.data?.message ||
          verificationError?.message ||
          "Could not verify the payment.",
      );
      setVerifying(false);
      setPending(false);
    }
  }, [applySummary, checkoutId, orderId, clearTimer, pollCheckout]);

  useEffect(() => {
    setCheckout(null);
    void verify();

    return () => {
      runIdRef.current += 1;
      clearTimer();
    };
  }, [verify, clearTimer]);

  const paid = checkout?.status === "PAID";
  const awaitingPayment = checkout?.status === "PENDING";
  const remainingSeconds = checkout?.expiresAt
    ? Math.max(0, Math.ceil((Date.parse(checkout.expiresAt) - now) / 1000))
    : 0;
  useEffect(() => {
    if (!awaitingPayment) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [awaitingPayment]);
  useEffect(() => {
    if (!awaitingPayment || !checkout?.expiresAt) return;
    const delay = Date.parse(checkout.expiresAt) - Date.now();
    if (delay <= 0) return;
    const timer = window.setTimeout(() => void verify(), delay);
    return () => window.clearTimeout(timer);
  }, [awaitingPayment, checkout?.expiresAt, verify]);

  const openPayment = async () => {
    if (!checkout?.paymentSessionId || !remainingSeconds || paying || cancelling || checkout.cancelRequestedAt) return;
    setPaying(true);
    setActionError(null);
    try {
      const { load } = await import("@cashfreepayments/cashfree-js");
      const cashfree = await load({ mode: checkout.cashfreeEnv === "PRODUCTION" ? "production" : "sandbox" });
      const result = await cashfree.checkout({
        paymentSessionId: checkout.paymentSessionId,
        redirectTarget: "_modal",
        returnUrl: window.location.href,
      });
      if (!result?.redirect) await verify();
    } catch {
      setActionError("Could not open Cashfree. Try again or cancel the transaction.");
    } finally {
      setPaying(false);
    }
  };

  const cancelPayment = async () => {
    if (!checkout || !awaitingPayment || paying || cancelling) return;
    setCancelling(true);
    setActionError(null);
    try {
      const response = await api.post(`/checkout/${encodeURIComponent(checkout.checkoutId)}/cancel`);
      if (response.data.success) {
        const done = applySummary(response.data.data);
        if (!done) void verify();
      } else setActionError("Could not cancel the transaction. Please retry.");
    } catch {
      setActionError("Cancellation could not be confirmed. Check the transaction status and try again.");
    } finally {
      setCancelling(false);
    }
  };
  const paidStoreId =
    checkout?.origin === "TENANT" ? checkout.orders[0]?.storeId : undefined;
  const ordersHref = paidStoreId
    ? `/account/orders?storeId=${encodeURIComponent(paidStoreId)}`
    : "/account/orders";
  const checkoutHref = paidStoreId
    ? `/checkout?storeId=${encodeURIComponent(paidStoreId)}`
    : "/checkout";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12 sm:px-6">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-amber-300/10 blur-3xl" />
      </div>

      <main className="relative w-full max-w-3xl">
        <div className="rounded-3xl border border-border bg-card/80 p-7 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-full ${
                paid
                  ? "bg-emerald-500/10 text-emerald-600"
                  : error
                    ? "bg-destructive/10 text-destructive"
                    : pending
                      ? "bg-amber-500/10 text-amber-600"
                      : "bg-muted text-muted-foreground"
              }`}
            >
              {paid ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : error ? (
                <XCircle className="h-7 w-7" />
              ) : pending ? (
                <Clock3 className="h-7 w-7" />
              ) : (
                <Loader2 className="h-7 w-7 animate-spin" />
              )}
            </div>

            <h1 className="mt-5 font-display text-2xl font-semibold">
              {paid
                ? "Payment confirmed"
                : checkout?.status === "CANCELLED"
                  ? "Transaction cancelled"
                  : checkout?.status === "EXPIRED"
                    ? "Payment window expired"
                    : error
                  ? "Payment not confirmed"
                  : pending
                    ? checkout?.cancelRequestedAt ? "Cancelling payment" : "Complete your payment"
                    : "Verifying your payment"}
            </h1>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {paid
                ? "Your orders have been placed. Each store fulfils its own items."
                : error
                  ? error
                  : pending
                    ? checkout?.cancelRequestedAt || !remainingSeconds
                      ? "We’re checking Cashfree before releasing your stock hold."
                      : "Your items are held while you complete payment."
                    : "Please keep this page open while Cashfree confirms the transaction."}
            </p>

            {verifying && (
              <div className="mt-5 flex items-center gap-2 rounded-full border border-border px-4 py-2 text-[11px] text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5" />
                This usually takes a few seconds
              </div>
            )}
          </div>

          {checkout && (
            <dl aria-label="Checkout references" className="mt-6 grid gap-3 rounded-2xl border border-border bg-background p-4 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Checkout ID</dt>
                <dd className="mt-1 select-all break-all font-mono text-sm">{checkout.checkoutId}</dd>
              </div>
              {paid && checkout.cashfreePaymentReference && (
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Cashfree payment reference</dt>
                  <dd className="mt-1 select-all break-all font-mono text-sm">{checkout.cashfreePaymentReference}</dd>
                </div>
              )}
            </dl>
          )}

          {awaitingPayment && (
            <div className="mt-5 text-center">
              {remainingSeconds > 0 && !checkout.cancelRequestedAt && (
                <p className="text-sm font-medium tabular-nums" role="timer">
                  Hold expires in {Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, "0")}
                </p>
              )}
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {checkout.paymentSessionId && !checkout.cancelRequestedAt && remainingSeconds > 0 && (
                  <Button onClick={() => void openPayment()} disabled={paying || cancelling}>
                    {paying ? "Opening Cashfree…" : `Pay ${formatCheckoutMoney(checkout.totalAmount)}`}
                  </Button>
                )}
                {!checkout.cancelRequestedAt && (
                  <Button variant="outline" onClick={() => void cancelPayment()} disabled={paying || cancelling}>
                    {cancelling ? "Cancelling…" : "Cancel transaction"}
                  </Button>
                )}
              </div>
              {actionError && <p className="mt-2 text-sm text-destructive" role="alert">{actionError}</p>}
            </div>
          )}

          {paid && checkout && (
            <div className="mt-8 space-y-3">
              {checkout.orders.map((order) => (
                <div
                  key={order.orderNumber}
                  className="rounded-2xl border border-border bg-background p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        {order.storeName}
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {order.orderNumber}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">
                        {formatINR(order.totalAmount)}
                      </p>
                      <span className="mt-1 inline-flex rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                        Pending
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Payment received. The seller will confirm and ship this
                    order.
                  </p>
                </div>
              ))}

              <div className="flex flex-col gap-2 pt-3 sm:flex-row sm:justify-center">
                <Button asChild className="cursor-pointer rounded-full">
                  <Link href={ordersHref}>
                    View my orders
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="cursor-pointer rounded-full"
                >
                  <Link href="/marketplace">Continue shopping</Link>
                </Button>
              </div>
            </div>
          )}

          {!paid && (error || pending) && (
            <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
              {pending && (
                <Button
                  type="button"
                  onClick={() => void verify()}
                  className="cursor-pointer rounded-full"
                >
                  Check again
                </Button>
              )}
              <Button
                asChild
                variant={pending ? "outline" : "default"}
                className="cursor-pointer rounded-full"
              >
                <Link href={checkoutHref}>Return to checkout</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="cursor-pointer rounded-full"
              >
                <Link href={ordersHref}>Check my orders</Link>
              </Button>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" />
          Verified server-side with Cashfree
        </div>
      </main>
    </div>
  );
}
