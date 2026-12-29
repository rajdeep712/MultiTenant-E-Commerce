"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Mail,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  User,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/temp/seller-dashboard-data";
import { PaymentStatusBadge } from "@/components/seller/dashboard/payment-status-badge";
import { OrderActionButtons } from "@/components/seller/dashboard/order-action-buttons";
import { ItemRefundTag } from "@/components/seller/dashboard/refund-state-tag";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { useOrderActions } from "@/hooks/use-order-actions";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  orderStatusLabel,
  titleCase,
} from "@/lib/format";
import type { OrderDetail } from "@/lib/dashboard-types";

const orderMoney = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-6 w-40" />
      <Card className="border-border shadow-sm">
        <CardContent className="space-y-3 p-4">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-72" />
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="border-border shadow-sm">
            <CardContent className="space-y-3 p-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="border-border shadow-sm">
        <CardContent className="space-y-3 p-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

const refundStatusClass = (status: string) => {
  if (status === "SUCCESS") {
    return "bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/40";
  }
  if (status === "PENDING" || status === "PROCESSING") {
    return "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40";
  }
  return "bg-red-500/15 text-red-700 ring-red-500/30 dark:bg-red-500/20 dark:text-red-300 dark:ring-red-500/40";
};

function InfoRow({
  icon: Icon,
  children,
}: {
  icon: typeof User;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2 text-xs text-muted-foreground">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span className="text-foreground">{children}</span>
    </div>
  );
}

function BreakdownLine({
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

const roundMoney = (value: number) => Math.round(value * 100) / 100;

export function OrderDetailPage({ orderNumber }: { orderNumber: string }) {
  const order = useWidget<OrderDetail>(`/dashboard/orders/${orderNumber}`);
  const { run, isBusy, busyAction } = useOrderActions();

  const backLink = (
    <Link
      href="/orders"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
    </Link>
  );

  if (order.loading) return <DetailSkeleton />;

  if (order.error || !order.data) {
    return (
      <div className="space-y-4">
        {backLink}
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <WidgetError label="order" onRetry={order.retry} />
          </CardContent>
        </Card>
      </div>
    );
  }

  const data = order.data;
  const address = data.shippingAddress ?? {};
  const delivery = data.shippingQuote;
  const awaitingAcceptance =
    data.status === "PENDING" &&
    data.paymentStatus === "PAID" &&
    !data.confirmedOnceAt &&
    Boolean(data.acceptanceDeadline);
  const acceptanceExpired = data.acceptanceDeadline
    ? new Date(data.acceptanceDeadline).getTime() <= Date.now()
    : false;
  const itemRefunds = data.items.flatMap((item) =>
    item.refund ? [{ item, refund: item.refund }] : [],
  );
  const pendingItemRefunds = itemRefunds.filter(
    ({ refund }) =>
      refund.status === "PENDING" || refund.status === "PROCESSING",
  );
  const completedItemRefunds = itemRefunds.filter(
    ({ refund }) => refund.status === "SUCCESS",
  );
  const itemRefundState =
    pendingItemRefunds.length > 0
      ? "PENDING"
      : completedItemRefunds.length > 0
        ? "REFUNDED"
        : null;
  const itemRefundTotal = completedItemRefunds.reduce(
    (sum, { refund }) => sum + refund.amount,
    0,
  );
  const orderRefundTotal =
    data.refund?.status === "SUCCESS" ? data.refund.amount : 0;
  const totalRefunded = itemRefundTotal + orderRefundTotal;

  const breakdown = [
    { label: "Subtotal", value: data.subtotal },
    { label: "Tax", value: data.taxAmount },
    { label: "Shipping", value: data.shippingAmount },
    ...(data.discountAmount > 0
      ? [
          {
            label: data.couponCode
              ? `Coupon discount (${data.couponCode})`
              : "Coupon discount",
            value: -data.discountAmount,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {backLink}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-foreground">
              {data.orderNumber}
            </h1>
            <OrderStatusBadge
              status={orderStatusLabel(data.status, data.cancelledBy)}
            />
            <PaymentStatusBadge status={data.paymentStatus} />
            {itemRefundState && (
              <ItemRefundTag
                pending={itemRefundState === "PENDING"}
                count={
                  itemRefundState === "PENDING"
                    ? pendingItemRefunds.length
                    : completedItemRefunds.length
                }
              />
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Placed on {formatDateTime(data.createdAt)}
          </p>
        </div>
        <OrderActionButtons
          orderNumber={data.orderNumber}
          actions={data.actions}
          busy={isBusy(data.orderNumber)}
          busyAction={busyAction}
          run={run}
          size="md"
        />
      </div>

      {awaitingAcceptance && data.acceptanceDeadline && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
            data.actions.canConfirm
              ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200"
              : "border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-200"
          }`}
        >
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {data.actions.canConfirm
              ? `Accept this order by ${formatDateTime(data.acceptanceDeadline)}. Orders not accepted within 48 hours are cancelled automatically and refunded in full.`
              : acceptanceExpired
                ? `The acceptance deadline passed on ${formatDateTime(data.acceptanceDeadline)}. This order can no longer be accepted.`
                : "Automatic cancellation is being processed because this order was not accepted within 48 hours."}
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4" /> Customer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs font-medium text-foreground">
              {data.buyer.name}
            </p>
            <InfoRow icon={Mail}>{data.buyer.email}</InfoRow>
            {data.buyer.phone && <InfoRow icon={Phone}>{data.buyer.phone}</InfoRow>}
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4" /> Shipping address
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            {address.name && (
              <p className="font-medium text-foreground">{address.name}</p>
            )}
            {address.line1 && <p>{address.line1}</p>}
            <p>
              {[address.city, address.state, address.pincode]
                .filter(Boolean)
                .join(", ")}
            </p>
            {address.country && <p>{address.country}</p>}
            {address.phone && <p className="pt-1">Phone: {address.phone}</p>}
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <CreditCard className="h-4 w-4" /> Payment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Status</span>
              <PaymentStatusBadge status={data.paymentStatus} />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Method</span>
              <span className="font-medium text-foreground">
                {data.payment.method ?? "—"}
              </span>
            </div>
            {data.payment.reference && (
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="text-muted-foreground">Reference</span>
                <span className="truncate font-mono text-[11px] text-foreground">
                  {data.payment.reference}
                </span>
              </div>
            )}
            {data.payment.paidAt && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Paid at</span>
                <span className="text-foreground">
                  {formatDateTime(data.payment.paidAt)}
                </span>
              </div>
            )}
            {data.payment.refundReference && (
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="text-muted-foreground">Refund</span>
                <span className="truncate font-mono text-[11px] text-foreground">
                  {data.payment.refundReference}
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Package className="h-4 w-4" /> Items ({data.items.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Product
                  </th>
                  <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Price breakdown
                  </th>
                  <th className="p-3 text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Qty
                  </th>
                  <th className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Final total
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => {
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
                    <tr
                      key={item.id}
                      className="border-b border-border/50 last:border-0"
                    >
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                            {item.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="line-clamp-2 text-xs font-medium text-foreground">
                              {item.productTitle ?? item.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {item.brand ? `${item.brand} · ` : ""}
                              {item.sku ?? "—"}
                              {item.sizeLabel ? ` · Size ${item.sizeLabel}` : ""}
                              {item.returnPeriodDays > 0
                                ? ` · ${item.returnPeriodDays}-day return`
                                : " · non-returnable"}
                            </p>
                            {item.refund && (
                              <span
                                className={`mt-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-medium ring-1 ring-inset ${refundStatusClass(item.refund.status)}`}
                              >
                                <RotateCcw className="h-2.5 w-2.5" />
                                {item.refund.status === "SUCCESS"
                                  ? "Refunded"
                                  : titleCase(item.refund.status)}{" "}
                                {formatCurrency(item.refund.amount)}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-[10px]">
                        <div className="min-w-[190px] space-y-0.5">
                          <BreakdownLine
                            label="MRP"
                            value={formatCurrency(mrpTotal)}
                            tone="muted"
                            strike={hasProductDiscount}
                          />
                          {hasProductDiscount && (
                            <BreakdownLine
                              label="Product discount"
                              value={`− ${formatCurrency(productDiscount)}`}
                              tone="positive"
                            />
                          )}
                          <BreakdownLine
                            label={
                              hasCouponDiscount
                                ? "Price before coupon"
                                : "Item subtotal"
                            }
                            value={formatCurrency(item.total)}
                          />
                          {hasCouponDiscount && (
                            <BreakdownLine
                              label={`Coupon${
                                data.couponCode ? ` ${data.couponCode}` : ""
                              }`}
                              value={`− ${formatCurrency(item.discountAmount)}`}
                              tone="positive"
                            />
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-center text-xs text-foreground">
                        {item.quantity}
                      </td>
                      <td className="p-3 text-right">
                        <p className="text-xs font-semibold text-foreground">
                          {formatCurrency(finalTotal)}
                        </p>
                        {hasCouponDiscount && (
                          <p className="text-[10px] text-muted-foreground line-through">
                            {formatCurrency(item.total)}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {delivery && (
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Package className="h-4 w-4" /> Delivery price breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1 text-sm">
              <p className="font-medium capitalize">{delivery.service} delivery</p>
              <p className="text-xs text-muted-foreground">{delivery.originPin} → {delivery.destinationPin} · {delivery.distanceKm.toLocaleString("en-IN", { maximumFractionDigits: 1 })} km</p>
              <p className="text-xs text-muted-foreground">{delivery.weightGrams} g actual · {delivery.chargeableGrams} g billed</p>
              <p className="text-xs text-muted-foreground">
                Estimated {formatDate(delivery.deliveryEstimate.earliestAt)} – {formatDate(delivery.deliveryEstimate.latestAt)}
              </p>
            </div>
            <dl className="space-y-2 text-sm">
              {[
                ["Base rate", delivery.priceBreakdown.basePaise],
                ["Distance charge", delivery.priceBreakdown.distanceSurchargePaise],
                ["Additional weight", delivery.priceBreakdown.weightSurchargePaise],
                ["Total delivery", delivery.amountPaise],
              ].map(([label, amount]) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <dt className={label === "Total delivery" ? "font-medium" : "text-muted-foreground"}>{label}</dt>
                  <dd>{orderMoney.format(Number(amount) / 100)}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      )}

      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <RotateCcw className="h-4 w-4" /> Return &amp; refund
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-muted/20 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                <CalendarClock className="h-3 w-3" /> Return window
              </div>
              <p className="mt-1 text-xs font-medium text-foreground">
                {data.returnPeriodDays > 0
                  ? `${data.returnPeriodDays} days from delivery`
                  : "Returns are not available"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {data.returnDeadline
                  ? `${data.returnWindowExpired ? "Closed" : "Closes"} on ${formatDate(data.returnDeadline)}`
                  : "Starts when the order is marked delivered."}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-muted/20 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                <CreditCard className="h-3 w-3" /> Order-level refund
              </div>
              {data.refund ? (
                <div className="mt-1 space-y-1 text-[11px] text-muted-foreground">
                  <div className="flex items-center justify-between gap-3">
                    <span>Status</span>
                    <span className="font-medium text-foreground">
                      {titleCase(data.refund.status)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Amount</span>
                    <span className="font-medium text-foreground">
                      {formatCurrency(data.refund.amount)}
                    </span>
                  </div>
                  {data.refund.requestedAt && (
                    <div className="flex items-center justify-between gap-3">
                      <span>Requested</span>
                      <span className="text-foreground">
                        {formatDateTime(data.refund.requestedAt)}
                      </span>
                    </div>
                  )}
                  {data.refund.completedAt && (
                    <div className="flex items-center justify-between gap-3">
                      <span>Completed</span>
                      <span className="text-foreground">
                        {formatDateTime(data.refund.completedAt)}
                      </span>
                    </div>
                  )}
                  {data.refund.reference && (
                    <p className="truncate pt-1 font-mono text-[10px] text-muted-foreground">
                      {data.refund.reference}
                    </p>
                  )}
                  {data.refund.reason && (
                    <p className="pt-1 text-[10px] text-muted-foreground">
                      {data.cancelledBy === "SELLER"
                        ? "Seller reason"
                        : data.cancelledBy === "BUYER"
                          ? "Buyer reason"
                          : "Reason"}
                      : {data.refund.reason}
                    </p>
                  )}
                </div>
              ) : itemRefunds.length > 0 ? (
                <div className="mt-1 space-y-1 text-[11px] text-muted-foreground">
                  <p className="text-xs font-medium text-foreground">
                    {pendingItemRefunds.length > 0
                      ? `${pendingItemRefunds.length} item${pendingItemRefunds.length === 1 ? "" : "s"} refund pending`
                      : `${completedItemRefunds.length} item${completedItemRefunds.length === 1 ? "" : "s"} refunded`}
                  </p>
                  {completedItemRefunds.length > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <span>Refunded total</span>
                      <span className="font-medium text-foreground">
                        {formatCurrency(itemRefundTotal)}
                      </span>
                    </div>
                  )}
                  {pendingItemRefunds.length > 0 &&
                    completedItemRefunds.length > 0 && (
                      <div className="flex items-center justify-between gap-3">
                        <span>Pending</span>
                        <span className="font-medium text-foreground">
                          {pendingItemRefunds.length} item
                          {pendingItemRefunds.length === 1 ? "" : "s"}
                        </span>
                      </div>
                    )}
                  <p className="pt-1 text-[10px]">
                    Item-level details are listed below.
                  </p>
                </div>
              ) : (
                <>
                  <p className="mt-1 text-xs font-medium text-foreground">
                    No refund requested
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Refunds and returns initiated by the buyer appear here.
                  </p>
                </>
              )}
            </div>
          </div>

          {itemRefunds.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-border">
              <div className="border-b border-border bg-muted/30 px-3 py-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Item refunds
              </div>
              <div className="divide-y divide-border">
                {itemRefunds.map(({ item, refund }) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 px-3 py-2.5 text-[11px] sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-xs font-medium text-foreground">
                        {item.productTitle ?? item.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {item.sku ?? "—"}
                        {item.sizeLabel ? ` · Size ${item.sizeLabel}` : ""} · Qty{" "}
                        {item.quantity}
                      </p>
                      {refund.reason && (
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          Reason: {refund.reason}
                        </p>
                      )}
                      {refund.reference && (
                        <p className="mt-1 truncate font-mono text-[10px] text-muted-foreground">
                          {refund.reference}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[9px] font-medium ring-1 ring-inset ${refundStatusClass(refund.status)}`}
                      >
                        {refund.status === "SUCCESS"
                          ? "Refunded"
                          : titleCase(refund.status)}
                      </span>
                      <span className="text-xs font-semibold text-foreground">
                        {formatCurrency(refund.amount)}
                      </span>
                      {refund.completedAt && (
                        <span className="text-[10px] text-muted-foreground">
                          {formatDateTime(refund.completedAt)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-border shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4" /> Timeline
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Order placed</span>
              <span className="text-foreground">
                {formatDateTime(data.createdAt)}
              </span>
            </div>
            {data.confirmedAt && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Confirmed</span>
                <span className="text-foreground">
                  {formatDateTime(data.confirmedAt)}
                </span>
              </div>
            )}
            {data.shippedAt && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Shipped</span>
                <span className="text-foreground">
                  {formatDateTime(data.shippedAt)}
                </span>
              </div>
            )}
            {data.deliveredAt && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Delivered</span>
                <span className="text-foreground">
                  {formatDateTime(data.deliveredAt)}
                </span>
              </div>
            )}
            {data.cancelledAt && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  {data.status === "RETURNED"
                    ? "Return requested"
                    : data.cancelledBy === "SELLER"
                      ? data.cancellationSource === "AUTO_ACCEPTANCE_SLA"
                        ? "Auto-cancelled (not accepted in 48 hours)"
                        : "Cancelled by seller"
                      : data.cancelledBy === "BUYER"
                        ? "Cancelled by buyer"
                        : "Cancelled"}
                </span>
                <span className="text-foreground">
                  {formatDateTime(data.cancelledAt)}
                </span>
              </div>
            )}
            {data.payment.refundedAt && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Refunded</span>
                <span className="text-foreground">
                  {formatDateTime(data.payment.refundedAt)}
                </span>
              </div>
            )}
            {data.cancellationReason && (
              <div className="flex items-start justify-between gap-4 border-t border-border pt-2">
                <span className="text-muted-foreground">
                  {data.status === "RETURNED"
                    ? "Return reason"
                    : data.cancelledBy === "SELLER"
                      ? data.cancellationSource === "AUTO_ACCEPTANCE_SLA"
                        ? "Automatic cancellation reason"
                        : "Seller cancellation reason"
                      : data.cancelledBy === "BUYER"
                        ? "Buyer cancellation reason"
                        : "Cancellation reason"}
                </span>
                <span className="text-right text-foreground">
                  {data.cancellationReason}
                </span>
              </div>
            )}
            {data.notes && (
              <div className="flex items-start justify-between gap-4 border-t border-border pt-2">
                <span className="text-muted-foreground">Notes</span>
                <span className="text-right text-foreground">{data.notes}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm">Order summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {breakdown.map((line) => (
              <div key={line.label} className="flex items-center justify-between">
                <span className="text-muted-foreground">{line.label}</span>
                <span className="text-foreground">
                  {orderMoney.format(line.value)}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-border pt-2 text-sm font-semibold text-foreground">
              <span>Total</span>
              <span>{orderMoney.format(data.totalAmount)}</span>
            </div>
            {totalRefunded > 0 && (
              <>
                <div className="flex items-center justify-between text-xs text-sky-700 dark:text-sky-300">
                  <span>Refunds</span>
                  <span>− {orderMoney.format(totalRefunded)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2 text-sm font-semibold text-foreground">
                  <span>Net after refunds</span>
                  <span>
                    {orderMoney.format(data.totalAmount - totalRefunded)}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
