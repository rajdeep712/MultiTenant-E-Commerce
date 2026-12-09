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
import { Button } from "@/components/ui/button";

interface CheckoutSummary {
  checkoutId: string;
  status: string;
  totalAmount: number;
  currency: string;
  paidAt: string | null;
  orders: {
    orderNumber: string;
    storeId: string;
    storeName: string;
    status: string;
    paymentStatus: string;
    totalAmount: number;
  }[];
}

const MAX_ATTEMPTS = 30;

export function CheckoutVerifyPage() {
  const searchParams = useSearchParams();
  const checkoutId = searchParams.get("checkout_id") ?? "";
  const orderId = searchParams.get("order_id") ?? "";

  const [checkout, setCheckout] = useState<CheckoutSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(true);
  const attemptsRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const loadCart = useCartStore((s) => s.loadCart);

  const verify = useCallback(async () => {
    if (!checkoutId && !orderId) {
      setError("Missing checkout reference.");
      setVerifying(false);
      return;
    }

    try {
      const response = await api.get("/checkout/verify", {
        params: {
          ...(checkoutId ? { checkout_id: checkoutId } : {}),
          ...(orderId ? { order_id: orderId } : {}),
        },
      });

      if (!response.data.success) {
        throw new Error(response.data.message || "Could not verify the payment.");
      }

      const data = response.data.data as CheckoutSummary;
      setCheckout(data);

      if (data.status === "PAID") {
        setVerifying(false);
        void loadCart();
        return;
      }

      if (data.status === "FAILED" || data.status === "EXPIRED") {
        setVerifying(false);
        setError(
          data.status === "EXPIRED"
            ? "This payment session expired before it was completed."
            : "The payment did not complete.",
        );
        return;
      }

      attemptsRef.current += 1;
      if (attemptsRef.current >= MAX_ATTEMPTS) {
        setVerifying(false);
        setError(
          "We are still waiting for Cashfree to confirm this payment. Check your orders in a few minutes.",
        );
        return;
      }

      timerRef.current = window.setTimeout(() => {
        void verify();
      }, 2000);
    } catch (verificationError: any) {
      setError(
        verificationError?.response?.data?.message ||
          verificationError?.message ||
          "Could not verify the payment.",
      );
      setVerifying(false);
    }
  }, [checkoutId, orderId, loadCart]);

  useEffect(() => {
    void verify();

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [verify]);

  useEffect(() => {
    if (!verifying) return;

    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [verifying]);

  const paid = checkout?.status === "PAID";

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
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {paid ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : error ? (
                <XCircle className="h-7 w-7" />
              ) : (
                <Loader2 className="h-7 w-7 animate-spin" />
              )}
            </div>

            <h1 className="mt-5 font-display text-2xl font-semibold">
              {paid
                ? "Payment confirmed"
                : error
                  ? "Payment not confirmed"
                  : "Verifying your payment"}
            </h1>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {paid
                ? "Your orders have been placed. Each store fulfils its own items."
                : error
                  ? error
                  : "Please keep this page open while Cashfree confirms the transaction."}
            </p>

            {verifying && (
              <div className="mt-5 flex items-center gap-2 rounded-full border border-border px-4 py-2 text-[11px] text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5" />
                This usually takes a few seconds
              </div>
            )}
          </div>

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
                  <Link href="/account/orders">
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

          {!paid && error && (
            <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button asChild className="cursor-pointer rounded-full">
                <Link href="/checkout">Return to checkout</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="cursor-pointer rounded-full"
              >
                <Link href="/account/orders">Check my orders</Link>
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
