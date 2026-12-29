"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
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
  RotateCcw,
  Star,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { formatINR, toHttps } from "@/lib/format";
import { useAuthStore } from "@/stores/auth-store";
import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import { StoreScopedHeader } from "@/components/store-scoped-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAccountOrdersCache } from "./account-orders-cache";

const DAY_MS = 24 * 60 * 60 * 1000;

const RETURN_REASON_GROUPS = [
  {
    label: "Something wrong with the item",
    options: [
      { code: "DAMAGED", label: "Item arrived damaged" },
      { code: "DEFECTIVE", label: "Item is defective or not working" },
      { code: "WRONG_ITEM", label: "Wrong item or size received" },
      { code: "NOT_AS_DESCRIBED", label: "Item does not match description" },
      { code: "MISSING_PARTS", label: "Parts or accessories are missing" },
    ],
  },
  {
    label: "Something else",
    options: [
      { code: "CHANGED_MIND", label: "Changed my mind" },
      { code: "ORDERED_WRONG", label: "Ordered wrong item or size" },
    ],
  },
] as const;

type ReturnReasonCode =
  (typeof RETURN_REASON_GROUPS)[number]["options"][number]["code"];

const DEFAULT_RETURN_REASON: ReturnReasonCode = "DAMAGED";

interface TimelineStep {
  key: string;
  label: string;
  detail: string | null;
  at: string | null;
  state: "DONE" | "CURRENT" | "UPCOMING";
}

interface BuyerRefund {
  status: string;
  amount: number;
  reference: string | null;
  requestedAt: string | null;
  completedAt: string | null;
  reason: string | null;
}

interface OrderItemLine {
  id: string;
  name: string;
  variantName: string | null;
  sizeLabel: string | null;
  sku: string | null;
  image: string | null;
  quantity: number;
  unitPrice: number;
  actualPrice: number;
  total: number;
  discountAmount: number;
  returnPeriodDays: number;
  returnDeadline: string | null;
  canReturn: boolean;
  slug: string | null;
  reviewed: boolean;
  refund: BuyerRefund | null;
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
  cancelledBy: string | null;
  returnPeriodDays: number;
  returnDeadline: string | null;
  canReturn: boolean;
  canCancel: boolean;
  notes: string | null;
  couponCode: string | null;
  store: { name: string; slug: string; logo: string | null };
  items: OrderItemLine[];
  refund: BuyerRefund | null;
  timeline: TimelineStep[];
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
  CANCELLED: "Cancelled by seller",
  RETURNED: "Return requested",
};

const orderStatusCopy = (status: string, cancelledBy: string | null) =>
  status === "CANCELLED" && cancelledBy === "BUYER"
    ? "Cancelled by you"
    : (STATUS_COPY[status] ?? status);

const cancelBlockedReason = (status: string) =>
  status === "SHIPPED"
    ? "This order is shipped and can no longer be cancelled."
    : "This order is past shipping and can no longer be cancelled.";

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

const roundMoney = (value: number) => Math.round(value * 100) / 100;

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

function PriceLine({
  label,
  value,
  tone = "default",
  strike = false,
}: {
  label: string;
  value: string;
  tone?: "default" | "muted" | "positive";
  strike?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={`${
          tone === "positive"
            ? "text-emerald-600"
            : tone === "muted"
              ? "text-muted-foreground"
              : "text-foreground"
        } ${strike ? "line-through" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}

function Timeline({ steps }: { steps: TimelineStep[] }) {
  const lastDoneIndex = steps.reduce(
    (last, step, index) => (step.state === "DONE" ? index : last),
    -1,
  );
  const currentIndex = steps.findIndex((step) => step.state === "CURRENT");
  const progressIndex =
    currentIndex >= 0 ? currentIndex : Math.max(lastDoneIndex, 0);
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
                title={step.detail ?? undefined}
                aria-current={current ? "step" : undefined}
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
  const searchParams = useSearchParams();
  const storeId = searchParams.get("storeId")?.trim() || null;
  const isTenant = Boolean(storeId);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.isLoading);
  const ordersCache = useAccountOrdersCache();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [returnTarget, setReturnTarget] = useState<OrderItemLine | null>(null);
  const [returnReason, setReturnReason] =
    useState<ReturnReasonCode>(DEFAULT_RETURN_REASON);
  const [returnNotes, setReturnNotes] = useState("");
  const [returning, setReturning] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    if (!isAuthenticated || !orderNumber) return;

    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/orders/${orderNumber}`, {
        params: storeId ? { storeId } : {},
      });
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
  }, [isAuthenticated, orderNumber, storeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const ordersHref = storeId
    ? `/account/orders?storeId=${encodeURIComponent(storeId)}`
    : "/account/orders";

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

  const openReturn = (item: OrderItemLine) => {
    setReturnReason(DEFAULT_RETURN_REASON);
    setReturnNotes("");
    setReturnTarget(item);
  };

  const submitCancel = async () => {
    if (!order || cancelling) return;

    setCancelling(true);
    try {
      const response = await api.post(
        `/orders/${order.orderNumber}/cancel`,
        {},
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Could not cancel this order.",
        );
      }

      ordersCache.clear();
      toast.success("Order cancelled. Your refund has been started.");
      setCancelOpen(false);
      await load();
    } catch (submitError: any) {
      toast.error(
        submitError?.response?.data?.message ||
          submitError?.message ||
          "Could not cancel this order.",
      );
    } finally {
      setCancelling(false);
    }
  };

  const submitReturn = async () => {
    if (!order || !returnTarget || returning) return;

    setReturning(true);
    try {
      const response = await api.post(
        `/orders/${order.orderNumber}/items/${returnTarget.id}/return`,
        {
          reasonCode: returnReason,
          notes: returnNotes.trim() || undefined,
        },
      );

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Could not request a return.");
      }

      ordersCache.clear();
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

  const itemReturnOpen = (item: OrderItemLine) =>
    item.canReturn &&
    (!item.returnDeadline ||
      Date.now() <= new Date(item.returnDeadline).getTime());

  const itemReturnLabel = (item: OrderItemLine) => {
    if (item.refund) {
      if (
        item.refund.status === "FAILED" ||
        item.refund.status === "CANCELLED"
      ) {
        return itemReturnOpen(item) ? "Retry refund" : "Return closed";
      }
      return REFUND_COPY[item.refund.status] ?? "Refund started";
    }
    if (itemReturnOpen(item)) return "Return item";
    if (item.returnPeriodDays <= 0) return "Non-returnable";
    if (!order?.deliveredAt) return "Return after delivery";
    if (
      item.returnDeadline &&
      Date.now() > new Date(item.returnDeadline).getTime()
    ) {
      return "Return closed";
    }
    return "Return unavailable";
  };

  return (
    <div className="min-h-screen bg-background">
      {isTenant ? (
        <StoreScopedHeader
          store={order?.store ?? null}
          title="Order details"
          backHref={ordersHref}
          backLabel="Back to orders"
        />
      ) : (
        <MarketplaceNavigation />
      )}

      <main
        className={
          isTenant
            ? "mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6"
            : "mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6"
        }
      >
        <Link
          href={ordersHref}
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
                  `/account/orders/${orderNumber ?? ""}${
                    storeId
                      ? `?storeId=${encodeURIComponent(storeId)}`
                      : ""
                  }`,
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
                    {orderStatusCopy(order.status, order.cancelledBy)}
                  </span>
                  <p className="mt-1 text-lg font-semibold">
                    {formatINR(order.totalAmount)}
                  </p>
                </div>
              </div>

              {(order.status === "PENDING" ||
                order.status === "PROCESSING" ||
                order.status === "SHIPPED" ||
                order.status === "DELIVERED") && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                  <span className="mr-auto text-[11px] text-muted-foreground">
                    {order.canCancel
                      ? "You can cancel this order until the store ships it."
                      : cancelBlockedReason(order.status)}
                  </span>
                  <span
                    title={
                      order.canCancel
                        ? undefined
                        : cancelBlockedReason(order.status)
                    }
                    className={
                      order.canCancel ? undefined : "cursor-not-allowed"
                    }
                  >
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!order.canCancel || cancelling}
                      onClick={() => setCancelOpen(true)}
                      className="cursor-pointer rounded-full disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <X className="mr-1.5 h-3.5 w-3.5" />
                      Cancel order
                    </Button>
                  </span>
                </div>
              )}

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

            {order.refund && (
              <section className="rounded-2xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <RotateCcw className="h-4 w-4 text-muted-foreground" />
                  <h2 className="text-sm font-semibold">
                    {order.status === "CANCELLED"
                      ? order.cancelledBy === "BUYER"
                        ? "Cancelled by you"
                        : `Cancelled by ${order.store.name}`
                      : "Refund"}
                  </h2>
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      order.refund.status === "SUCCESS"
                        ? "bg-emerald-500/10 text-emerald-700"
                        : order.refund.status === "FAILED" ||
                            order.refund.status === "CANCELLED"
                          ? "bg-destructive/10 text-destructive"
                          : "bg-amber-500/10 text-amber-700"
                    }`}
                  >
                    {REFUND_COPY[order.refund.status] ?? order.refund.status}
                  </span>
                </div>

                <p className="mt-2 text-[11px] text-muted-foreground">
                  {order.refund.status === "SUCCESS"
                    ? `${formatINR(order.refund.amount)} has been refunded to your original payment method.`
                    : `${formatINR(order.refund.amount)} will go back to your original payment method. This usually takes 5-7 business days.`}
                </p>

                <DetailRow
                  label="Refund amount"
                  value={formatINR(order.refund.amount)}
                />
                {order.cancelledAt && (
                  <DetailRow
                    label="Cancelled on"
                    value={formatDateTime(order.cancelledAt)}
                  />
                )}
                {order.refund.requestedAt && (
                  <DetailRow
                    label="Refund requested"
                    value={formatDateTime(order.refund.requestedAt)}
                  />
                )}
                {order.refund.completedAt && (
                  <DetailRow
                    label="Refund completed"
                    value={formatDateTime(order.refund.completedAt)}
                  />
                )}
                {order.refund.reference && (
                  <DetailRow
                    label="Refund reference"
                    value={order.refund.reference}
                    mono
                    copy
                  />
                )}
                {order.refund.reason && (
                  <DetailRow
                    label={
                      order.cancelledBy === "BUYER"
                        ? "Cancellation reason"
                        : "Seller reason"
                    }
                    value={order.refund.reason}
                  />
                )}
              </section>
            )}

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
                {order.items.map((item) => {
                  const mrpTotal = roundMoney(
                    Math.max(item.actualPrice, item.unitPrice) * item.quantity,
                  );
                  const productDiscount = Math.max(
                    0,
                    roundMoney(mrpTotal - item.total),
                  );
                  const hasProductDiscount = productDiscount > 0.009;
                  const hasCouponDiscount = item.discountAmount > 0.009;
                  const finalTotal = Math.max(
                    0,
                    roundMoney(item.total - item.discountAmount),
                  );

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row"
                    >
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
                        {(item.variantName || item.sizeLabel) && (
                          <p className="text-[11px] text-muted-foreground">
                            {item.variantName}
                            {item.variantName && item.sizeLabel ? " · " : ""}
                            {item.sizeLabel ? `Size: ${item.sizeLabel}` : ""}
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

                        <div className="mt-2 max-w-xs rounded-lg border border-border/60 bg-muted/20 px-2.5 py-1.5 text-[10px]">
                          <PriceLine
                            label="MRP"
                            value={formatINR(mrpTotal)}
                            tone="muted"
                            strike={hasProductDiscount}
                          />
                          {hasProductDiscount && (
                            <PriceLine
                              label="Product discount"
                              value={`− ${formatINR(productDiscount)}`}
                              tone="positive"
                            />
                          )}
                          <PriceLine
                            label={
                              hasCouponDiscount
                                ? "Price before coupon"
                                : "Item subtotal"
                            }
                            value={formatINR(item.total)}
                          />
                          {hasCouponDiscount && (
                            <PriceLine
                              label={`Coupon${
                                order.couponCode ? ` ${order.couponCode}` : ""
                              }`}
                              value={`− ${formatINR(item.discountAmount)}`}
                              tone="positive"
                            />
                          )}
                          <div className="mt-1 flex items-center justify-between gap-4 border-t border-border/60 pt-1">
                            <span className="font-medium text-foreground">
                              Item total
                            </span>
                            <span className="font-semibold text-foreground">
                              {formatINR(finalTotal)}
                            </span>
                          </div>
                        </div>

                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                          <CalendarClock className="h-3 w-3" />
                          {item.returnPeriodDays > 0
                            ? item.returnDeadline
                              ? `${item.returnPeriodDays}-day return period · return by ${formatDate(
                                  item.returnDeadline,
                                )}`
                              : `${item.returnPeriodDays}-day return window starts after delivery`
                            : "Non-returnable"}
                        </p>
                        {item.refund && (
                          <p
                            className={`mt-0.5 flex items-center gap-1 text-[10px] ${
                              item.refund.status === "SUCCESS"
                                ? "text-emerald-700"
                                : item.refund.status === "FAILED" ||
                                    item.refund.status === "CANCELLED"
                                  ? "text-destructive"
                                  : "text-amber-700"
                            }`}
                          >
                            <RotateCcw className="h-3 w-3" />
                            {REFUND_COPY[item.refund.status] ??
                              item.refund.status}
                            {` · ${formatINR(item.refund.amount)}`}
                            {item.refund.completedAt
                              ? ` · ${formatDate(item.refund.completedAt)}`
                              : item.refund.requestedAt
                                ? ` · requested ${formatDate(item.refund.requestedAt)}`
                                : ""}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-end justify-start gap-2">
                        <div className="text-right">
                          <p className="text-sm font-semibold">
                            {formatINR(finalTotal)}
                          </p>
                          {hasCouponDiscount && (
                            <p className="text-[10px] text-muted-foreground line-through">
                              {formatINR(item.total)}
                            </p>
                          )}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={!itemReturnOpen(item) || returning}
                          onClick={() => openReturn(item)}
                          className="cursor-pointer rounded-full disabled:cursor-not-allowed"
                        >
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                          {itemReturnLabel(item)}
                        </Button>
                        {order.status === "DELIVERED" && item.slug &&
                          (item.reviewed ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled
                              className="cursor-not-allowed rounded-full opacity-60"
                            >
                              <Star className="mr-1.5 h-3.5 w-3.5" />
                              Reviewed
                            </Button>
                          ) : (
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="cursor-pointer rounded-full"
                            >
                              <Link
                                href={
                                  isTenant
                                    ? `/store/${order.store.slug}/products/${item.slug}?review=1`
                                    : `/products/${item.slug}?review=1`
                                }
                              >
                                <Star className="mr-1.5 h-3.5 w-3.5" />
                                Rate this
                              </Link>
                            </Button>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5 border-t border-border px-5 py-4">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Item subtotal</span>
                  <span>{formatINR(order.breakdown.subtotal)}</span>
                </div>
                {order.breakdown.discount > 0 && (
                  <div className="flex justify-between text-[11px] text-emerald-600">
                    <span>
                      Coupon discount
                      {order.couponCode ? ` (${order.couponCode})` : ""}
                    </span>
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
                label="Store order ID"
                value={order.orderNumber}
                mono
                copy
              />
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
                label="Checkout status"
                value={order.payment.checkoutStatus ?? "—"}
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
              <DetailRow label="Gateway status" value={order.payment.status} />
              <DetailRow
                label="Order payment status"
                value={order.paymentStatus}
              />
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
              <DetailRow
                label="Captured on"
                value={
                  order.payment.capturedAt
                    ? formatDateTime(order.payment.capturedAt)
                    : "—"
                }
              />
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
                You can come back to this page whenever you need the order
                details.
              </p>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="cursor-pointer rounded-full"
              >
                <Link href={ordersHref}>
                  All orders
                  <ChevronRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        )}
      </main>

      <Dialog
        open={cancelOpen}
        onOpenChange={(open) => {
          if (!open && !cancelling) setCancelOpen(false);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Cancel this order?</DialogTitle>
            <DialogDescription>
              {order?.store.name} · {formatINR(order?.totalAmount ?? 0)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-[11px] text-muted-foreground">
              The full amount goes back to your original payment method. This
              usually takes 5-7 business days. You cannot undo this.
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={cancelling}
              onClick={() => setCancelOpen(false)}
              className="cursor-pointer rounded-full"
            >
              Keep order
            </Button>
            <Button
              type="button"
              disabled={cancelling}
              onClick={() => void submitCancel()}
              className="cursor-pointer rounded-full"
            >
              {cancelling ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <X className="mr-1.5 h-4 w-4" />
              )}
              {cancelling ? "Cancelling…" : "Cancel order & refund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(returnTarget)}
        onOpenChange={(open) => {
          if (!open && !returning) setReturnTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Return {returnTarget?.name}</DialogTitle>
            <DialogDescription>
              {order?.store.name}
              {returnTarget
                ? ` · ${formatINR(returnTarget.total)}`
                : ""}
              {returnTarget?.returnDeadline
                ? ` · return by ${formatDate(returnTarget.returnDeadline)}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-[11px] text-muted-foreground">
              The refund starts right away and goes back to your original
              payment method, usually within 5-7 business days.
            </div>

            <div className="space-y-3">
              <p className="text-xs font-medium text-foreground">
                Why are you returning this item?
              </p>
              {RETURN_REASON_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                    {group.label}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.options.map((option) => (
                      <button
                        key={option.code}
                        type="button"
                        onClick={() => setReturnReason(option.code)}
                        aria-pressed={returnReason === option.code}
                        className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                          returnReason === option.code
                            ? "border-foreground bg-foreground text-background"
                            : "border-border text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="item-return-notes"
                className="text-xs font-medium text-foreground"
              >
                Additional details{" "}
                <span className="text-muted-foreground">(optional)</span>
              </label>
              <textarea
                id="item-return-notes"
                value={returnNotes}
                onChange={(event) => setReturnNotes(event.target.value)}
                rows={3}
                maxLength={500}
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
              Keep item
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
