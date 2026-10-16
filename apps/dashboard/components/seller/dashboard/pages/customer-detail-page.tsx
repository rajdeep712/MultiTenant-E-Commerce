"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CreditCard,
  IndianRupee,
  Mail,
  MapPin,
  Package,
  Phone,
  ShoppingCart,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { OrderStatusBadge } from "@/temp/seller-dashboard-data";
import { PaymentStatusBadge } from "@/components/seller/dashboard/payment-status-badge";
import { OrdersTable } from "@/components/seller/dashboard/orders-table";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { usePaginatedOrders } from "@/hooks/use-orders";
import { useOrderActions } from "@/hooks/use-order-actions";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  getInitials,
  titleCase,
} from "@/lib/format";
import type { CustomerDetail } from "@/lib/dashboard-types";

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-6 w-40" />
      <Card className="border-border shadow-sm">
        <CardContent className="flex items-center gap-4 p-4">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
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

function InfoRow({
  icon: Icon,
  children,
}: {
  icon: typeof Mail;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2 text-xs text-muted-foreground">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span className="text-foreground">{children}</span>
    </div>
  );
}

function BreakdownRow({
  count,
  badge,
}: {
  count: number;
  badge: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between text-xs">
      {badge}
      <span className="font-semibold text-foreground">{count}</span>
    </div>
  );
}

export function CustomerDetailPage({ customerId }: { customerId: string }) {
  const customer = useWidget<CustomerDetail>(`/dashboard/customers/${customerId}`);
  const orders = usePaginatedOrders("all", customerId);

  const handleActionDone = () => {
    orders.refresh();
    customer.retry();
  };
  const { run, isBusy, busyAction } = useOrderActions(handleActionDone);

  const backLink = (
    <Link
      href="/customers"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="h-3.5 w-3.5" /> Back to customers
    </Link>
  );

  if (customer.loading) return <DetailSkeleton />;

  if (customer.error || !customer.data) {
    return (
      <div className="space-y-4">
        {backLink}
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <WidgetError label="customer" onRetry={customer.retry} />
          </CardContent>
        </Card>
      </div>
    );
  }

  const data = customer.data;
  const { stats, shippingAddress } = data;

  const { current, loading, error, total, totalPages, page, limit } = orders;
  const rows = current?.orders ?? [];
  const statusEntries = Object.entries(stats.byStatus);
  const paymentEntries = Object.entries(stats.byPayment);

  return (
    <div className="space-y-6">
      {backLink}

      <Card className="border-border shadow-sm">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar size="lg">
              <AvatarFallback className="text-sm font-semibold text-foreground">
                {getInitials(data.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-foreground">{data.name}</h1>
                {data.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                    <BadgeCheck className="h-3 w-3" /> Verified
                  </span>
                )}
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {titleCase(data.platformRole)}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                <InfoRow icon={Mail}>{data.email}</InfoRow>
                {data.phone && <InfoRow icon={Phone}>{data.phone}</InfoRow>}
                <InfoRow icon={CalendarDays}>
                  Joined {formatDate(data.joinedAt)}
                </InfoRow>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          label="Total Orders"
          value={formatNumber(stats.orders)}
          icon={ShoppingCart}
        />
        <StatsCard
          label="Gross Spent"
          value={formatCurrency(stats.grossSpent)}
          icon={IndianRupee}
        />
        <StatsCard
          label="Net Spent"
          value={formatCurrency(stats.netSpent)}
          icon={IndianRupee}
        />
        <StatsCard
          label="Avg Order Value"
          value={formatCurrency(stats.averageOrderValue)}
          icon={CreditCard}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShoppingCart className="h-4 w-4" /> Order status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {statusEntries.length === 0 ? (
              <p className="text-xs text-muted-foreground">No orders yet.</p>
            ) : (
              statusEntries.map(([status, count]) => (
                <BreakdownRow
                  key={status}
                  count={count}
                  badge={<OrderStatusBadge status={titleCase(status)} />}
                />
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <CreditCard className="h-4 w-4" /> Payments
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {paymentEntries.length === 0 ? (
              <p className="text-xs text-muted-foreground">No payments yet.</p>
            ) : (
              paymentEntries.map(([status, count]) => (
                <BreakdownRow
                  key={status}
                  count={count}
                  badge={<PaymentStatusBadge status={status} />}
                />
              ))
            )}
            <div className="flex items-center justify-between border-t border-border pt-2 text-xs">
              <span className="text-muted-foreground">First order</span>
              <span className="text-foreground">
                {stats.firstOrderAt ? formatDate(stats.firstOrderAt) : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Last order</span>
              <span className="text-foreground">
                {stats.lastOrderAt ? formatDate(stats.lastOrderAt) : "—"}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4" /> Shipping address
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            {shippingAddress && (shippingAddress.name || shippingAddress.line1) ? (
              <>
                {shippingAddress.name && (
                  <p className="font-medium text-foreground">
                    {shippingAddress.name}
                  </p>
                )}
                {shippingAddress.line1 && <p>{shippingAddress.line1}</p>}
                <p>
                  {[
                    shippingAddress.city,
                    shippingAddress.state,
                    shippingAddress.pincode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {shippingAddress.country && <p>{shippingAddress.country}</p>}
                {shippingAddress.phone && (
                  <p className="pt-1">Phone: {shippingAddress.phone}</p>
                )}
              </>
            ) : (
              <p>No address on file.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
          <Package className="h-4 w-4" /> Orders
        </h2>
        <Card className="border-border shadow-sm">
          <CardContent className="p-0">
            {error ? (
              <WidgetError label="orders" onRetry={orders.retry} />
            ) : (
              <OrdersTable
                rows={rows}
                loading={loading}
                limit={limit}
                actions={{ busy: isBusy, busyAction, run }}
              />
            )}
            <PaginationBar
              label="orders"
              page={page}
              limit={limit}
              total={total}
              totalPages={totalPages}
              onPageChange={orders.setPage}
              onLimitChange={orders.setLimit}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
