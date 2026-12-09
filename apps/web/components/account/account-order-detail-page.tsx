"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  Receipt,
  RotateCcw,
  Truck,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { formatINR, toHttps } from "@/lib/format";
import { useAuthStore } from "@/stores/auth-store";
import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import { Button } from "@/components/ui/button";

const DAY_MS = 24 * 60 * 60 * 1000;

interface TimelineStep {
  key: string;
  label: string;
  detail: string | null;
  at: string | null;
  state: "DONE" | "CURRENT" | "UPCOMING";
}

interface OrderItemLine {
  id: string;
  name: string;
  variantName: string | null;
  sku: string | null;
  image: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
  returnPeriodDays: number;
}

interface OrderRefundDetail {
  id: string;
  status: string;
  amount: number;
  currency: string;
  reference: string | null;
  cfOrderId: string | null;
  reason: string | null;
  requestedAt: string | null;
  completedAt: string | null;
}

interface OrderDetail {
  orderNumber: string;
  checkoutId: string | null;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  returnPeriodDays: number;
  returnDeadline: string | null;
  canReturn: boolean;
  notes: string | null;
  store: { name: string; slug: string; logo: string | null };
  items: OrderItemLine[];
  timeline: TimelineStep[];
  refunds: OrderRefundDetail[];
  shippingAddress: Record<string, unknown> | null;
  payment: {
    method: string | null;
    status: string;
    reference: string | null;
    gatewayOrderId: string | null;
    checkoutId: string | null;
    amount: number;
    currency: string;
    capturedAt: string | null;
    checkoutStatus: string | null;
  };
  breakdown: {
    subtotal: number;
    discount: number;
    shipping: number;
    tax: number;
    platformFee: number;
    total: number;
  };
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

const PAYMENT_METHOD_COPY: Record<string, string> = {
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  wallet: "Wallet",
  paylater: "Pay later",
  banktransfer: "Bank transfer",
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

const copyValue = async (value: string) => {
  try {
    await navigator.clipboard.writeText(value);
    toast.success("Copied");
  } catch {
    toast.error("Could not copy.");
  }
};

function DetailRow({
  label,
  value,
  mono = false,
  copy = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  copy?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 py-2 last:border-0">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1.5">
        <span
          className={`text-[11px] font-medium text-foreground ${
            mono ? "font-mono" : ""
          }`}
        >
          {value}
        </span>
        {copy && (
          <button
            type="button"
            onClick={() => void copyValue(value)}
            className="cursor-pointer rounded p-0.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label={`Copy ${label}`}
          >
            <Copy className="h-3 w-3" />
          </button>
        )}
      </span>
    </div>
  );
}

function Timeline({ steps }: { steps: TimelineStep[] }) {
  const doneIndex = steps.reduce(
    (last, step, index) => (step.state === "DONE" ? index : last),
    0,
  );
  const currentIndex = steps.findIndex((step) => step.state === "CURRENT");
  const progressIndex = Math.max(doneIndex, currentIndex === 0 ? 0 : -1);
  const progress =
    steps.length > 1 ? (progressIndex / (steps.length - 1)) * 100 : 100;

  return (
    <div className="relative overflow-x-auto">
      <div className="relative min-w-[560px] px-1 pb-1">
        <div className="absolute left-4 right-4 top-[13px] h-[2px] rounded-full bg-border" />
        <motion.div
          className="absolute left-4 top-[13px] h-[2px] rounded-full bg-foreground"
          initial={{ width: 0 }}
          animate={{ width: `calc((100% - 32px) * ${progress / 100})` }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />

        <ol className="relative flex justify-between gap-2">
          {steps.map((step, index) => {
            const done = step.state === "DONE";
            const current = step.state === "CURRENT";
            return (
              <motion.li
                key={step.key}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * index, duration: 0.35 }}
                className="flex w-full flex-col items-center text-center"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition ${
                    done
                      ? "border-foreground bg-foreground text-background"
                      : current
                        ? "border-foreground bg-background text-foreground"
                        : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : current ? (
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-foreground/60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-foreground" />
                    </span>
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                </span>
                <p
                  className={`mt-2 text-[11px] leading-tight ${
                    done || current
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground"
                  }`}
                >
                  {step.label}
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {step.at ? formatDate(step.at) : "Pending"}
                </p>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export function AccountOrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = params?.orderNumber;

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.isLoading);

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAuthenticated || !orderNumber) return;

    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/orders/${orderNumber}`);
      if (response.data.success) {
        setOrder(response.data.data as OrderDetail);
      } else {
        setError(response.data.message || "Could not load this order.");
      }
    } catch (loadError: any) {
      setError(
        loadError?.response?.data?.message ||
          loadError?.message ||
          "Could not load this order.",
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, orderNumber]);

  useEffect(() => {
    void load();
  }, [load]);

  const latestRefund = order?.refunds[0] ?? null;
  const address = order?.shippingAddress ?? null;
  const addressText = address
    ? [
        address.name,
        address.line1,
        address.area,
        `${address.city ?? ""} ${address.state ?? ""}`.trim(),
        address.pincode,
        address.country,
      ]
        .filter(Boolean)
        .join(", ")
    : null;

  const daysLeft =
    order?.returnDeadline && order.deliveredAt
      ? Math.max(
          0,
          Math.ceil(
            (new Date(order.returnDeadline).getTime() - Date.now()) / DAY_MS,
          ),
        )
      : null;

  return (
    <div className="min-h-screen bg-background">
      <MarketplaceNavigation />

      <main className="mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All orders
        </Link>

        {authLoading || (loading && !order) ? (
          <div className="mt-16 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : !isAuthenticated ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-10 text-center">
            <Package className="mx-auto h-7 w-7 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-medium">Sign in to see this order</h2>
            <Button asChild className="mt-5 cursor-pointer rounded-full">
              <Link
                href={`/login?redirect_url=${encodeURIComponent(
                  `/account/orders/${orderNumber ?? ""}`,
                )}`}
              >
                Sign in
              </Link>
            </Button>
          </div>
        ) : error || !order ? (
          <div className="mt-10 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
            <p className="text-sm text-destructive">
              {error ?? "Could not load this order."}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void load()}
              className="mt-4 cursor-pointer rounded-full"
            >
              Try again
            </Button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <header className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted text-sm font-semibold">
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
                      className="text-sm font-semibold hover:underline"
                    >
                      {order.store.name}
                    </Link>
                    <p className="font-mono text-[10px] text-muted-foreground">
                      {order.orderNumber}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium ${
                      STATUS_STYLES[order.status] ??
                      "bg-muted text-muted-foreground"
                    }`}
                  >
                    {STATUS_COPY[order.status] ?? order.status}
                  </span>
                  <p className="mt-1 text-lg font-semibold">
                    {formatINR(order.totalAmount)}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-border pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-medium">Order timeline</p>
                  <p className="text-[10px] text-muted-foreground">
                    Placed {formatDateTime(order.createdAt)}
                  </p>
                </div>
                <Timeline steps={order.timeline} />
              </div>
            </header>

            <section className="rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
                <Package className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold">
                  Items from {order.store.name}
                </h2>
                <span className="ml-auto text-[10px] text-muted-foreground">
                  {order.items.length} item{order.items.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="divide-y divide-border">
                {order.items.map((item) => (
                  <div key={item.id} className="flex gap-3 p-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                      {item.image ? (
                        <img
                          src={toHttps(item.image) ?? ""}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{item.name}</p>
                      {item.variantName && (
                        <p className="text-[11px] text-muted-foreground">
                          {item.variantName}
                        </p>
                      )}
                      {item.sku && (
                        <p className="font-mono text-[10px] text-muted-foreground">
                          SKU {item.sku}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Qty {item.quantity} × {formatINR(item.unitPrice)}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                        <CalendarClock className="h-3 w-3" />
                        {item.returnPeriodDays > 0
                          ? `${item.returnPeriodDays}-day return period${
                              order.deliveredAt
                                ? ` · return by ${formatDate(
                                    new Date(
                                      new Date(order.deliveredAt).getTime() +
                                        item.returnPeriodDays * DAY_MS,
                                    ).toISOString(),
                                  )}`
                                : ""
                            }`
                          : "Non-returnable"}
                      </p>
                    </div>

                    <p className="text-sm font-semibold">
                      {formatINR(item.total)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 border-t border-border px-5 py-4">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Item subtotal</span>
                  <span>{formatINR(order.breakdown.subtotal)}</span>
                </div>
                {order.breakdown.discount > 0 && (
                  <div className="flex justify-between text-[11px] text-emerald-600">
                    <span>Discount</span>
                    <span>− {formatINR(order.breakdown.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Shipping</span>
                  <span>
                    {order.breakdown.shipping > 0
                      ? formatINR(order.breakdown.shipping)
                      : "Free"}
                  </span>
                </div>
                {order.breakdown.tax > 0 && (
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>Tax</span>
                    <span>{formatINR(order.breakdown.tax)}</span>
                  </div>
                )}
                {order.breakdown.platformFee > 0 && (
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>Platform fee</span>
                    <span>{formatINR(order.breakdown.platformFee)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 text-sm font-semibold">
                  <span>Store total</span>
                  <span>{formatINR(order.breakdown.total)}</span>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-2 flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold">Payment information</h2>
                <span
                  className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    order.paymentStatus === "PAID"
                      ? "bg-emerald-500/10 text-emerald-700"
                      : order.paymentStatus === "REFUNDED"
                        ? "bg-violet-500/10 text-violet-700"
                        : "bg-amber-500/10 text-amber-700"
                  }`}
                >
                  {order.paymentStatus}
                </span>
              </div>

              <DetailRow
                label="Payment reference"
                value={order.payment.reference ?? "—"}
                mono
                copy={Boolean(order.payment.reference)}
              />
              <DetailRow
                label="Cashfree order ID"
                value={order.payment.gatewayOrderId ?? "—"}
                mono
                copy={Boolean(order.payment.gatewayOrderId)}
              />
              <DetailRow
                label="Checkout ID"
                value={order.checkoutId ?? "—"}
                mono
                copy={Boolean(order.checkoutId)}
              />
              <DetailRow
                label="Payment method"
                value={
                  order.payment.method
                    ? (PAYMENT_METHOD_COPY[order.payment.method.toLowerCase()] ??
                      order.payment.method)
                    : "—"
                }
              />
              <DetailRow label="Payment status" value={order.payment.status} />
              <DetailRow
                label="Amount verified"
                value={`${formatINR(order.payment.amount)} ${order.payment.currency}`}
              />
              <DetailRow
                label="Paid on"
                value={
                  order.paidAt
                    ? formatDateTime(order.paidAt)
                    : order.payment.capturedAt
                      ? formatDateTime(order.payment.capturedAt)
                      : "—"
                }
              />

              <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-muted/40 px-3 py-2 text-[10px] text-muted-foreground">
                <Receipt className="mt-0.5 h-3 w-3 shrink-0" />
                The backend matched this payment amount and currency against the
                stored checkout before the order was created.
              </p>
            </section>

            <section
              className={`rounded-2xl border p-5 ${
                latestRefund
                  ? latestRefund.status === "SUCCESS"
                    ? "border-emerald-500/25 bg-emerald-500/5"
                    : latestRefund.status === "FAILED" ||
                        latestRefund.status === "CANCELLED"
                      ? "border-destructive/25 bg-destructive/5"
                      : "border-amber-500/25 bg-amber-500/5"
                  : "border-border bg-card"
              }`}
            >
              <div className="mb-2 flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold">Return and refund</h2>
              </div>

              {latestRefund ? (
                <>
                  <p className="text-[11px] text-muted-foreground">
                    {REFUND_COPY[latestRefund.status] ?? latestRefund.status}
                  </p>
                  <div className="mt-2">
                    <DetailRow
                      label="Refund reference"
                      value={latestRefund.reference ?? "—"}
                      mono
                      copy={Boolean(latestRefund.reference)}
                    />
                    <DetailRow
                      label="Refund amount"
                      value={`${formatINR(latestRefund.amount)} ${latestRefund.currency}`}
                    />
                    <DetailRow
                      label="Return requested"
                      value={
                        latestRefund.requestedAt
                          ? formatDateTime(latestRefund.requestedAt)
                          : "—"
                      }
                    />
                    <DetailRow
                      label="Refund completed"
                      value={
                        latestRefund.completedAt
                          ? formatDateTime(latestRefund.completedAt)
                          : "In progress"
                      }
                    />
                    {latestRefund.reason && (
                      <DetailRow label="Reason" value={latestRefund.reason} />
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-start gap-2 text-[11px] text-muted-foreground">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <div>
                    {order.status === "DELIVERED" && order.returnDeadline ? (
                      order.canReturn ? (
                        <>
                          <p className="font-medium text-foreground">
                            Return window open
                          </p>
                          <p>
                            Return this order by{" "}
                            {formatDate(order.returnDeadline)}
                            {daysLeft !== null
                              ? ` · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left`
                              : ""}
                            . Start the return from the orders list.
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-medium text-foreground">
                            Return window closed
                          </p>
                          <p>
                            Returns closed on {formatDate(order.returnDeadline)}.
                          </p>
                        </>
                      )
                    ) : order.returnPeriodDays > 0 ? (
                      <p>
                        The {order.returnPeriodDays}-day return window starts on
                        delivery.
                      </p>
                    ) : (
                      <p>This order is not eligible for returns.</p>
                    )}
                  </div>
                </div>
              )}
            </section>

            <div className="grid gap-5 sm:grid-cols-2">
              <section className="rounded-2xl border border-border bg-card p-5">
                <div className="mb-2 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <h2 className="text-sm font-semibold">Delivery address</h2>
                </div>
                {addressText ? (
                  <>
                    <p className="text-[11px] font-medium text-foreground">
                      {String(address?.name ?? "")}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      {addressText}
                    </p>
                    {address?.phone ? (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Phone {String(address.phone)}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    No address was saved for this order.
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-border bg-card p-5">
                <div className="mb-2 flex items-center gap-2">
                  <Truck className="h-4 w-4 text-muted-foreground" />
                  <h2 className="text-sm font-semibold">Delivery details</h2>
                </div>
                <DetailRow
                  label="Placed on"
                  value={formatDateTime(order.createdAt)}
                />
                <DetailRow
                  label="Delivered on"
                  value={
                    order.deliveredAt
                      ? formatDateTime(order.deliveredAt)
                      : "Not delivered yet"
                  }
                />
                <DetailRow
                  label="Return deadline"
                  value={
                    order.returnDeadline
                      ? formatDate(order.returnDeadline)
                      : "Starts on delivery"
                  }
                />
              </section>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted/20 px-5 py-3.5">
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Every amount on this page comes from the backend and the
                database.
              </p>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="cursor-pointer rounded-full"
              >
                <Link href="/account/orders">
                  All orders
                  <ChevronRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
