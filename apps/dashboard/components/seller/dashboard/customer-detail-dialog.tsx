"use client";

import {
  BadgeCheck,
  CalendarDays,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  getInitials,
  titleCase,
} from "@/lib/format";
import type { CustomerDetail, CustomerListItem } from "@/lib/dashboard-types";

function DetailSkeleton() {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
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
      <span className="min-w-0 text-foreground">{children}</span>
    </div>
  );
}

function StatBox({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Mail;
}) {
  return (
    <div className="rounded-xl border border-border bg-muted/20 p-2.5">
      <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <p className="mt-1 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

export function CustomerDetailDialog({
  customer,
  open,
  onOpenChange,
}: {
  customer: CustomerListItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const detail = useWidget<CustomerDetail>(
    `/dashboard/customers/${customer.id}`,
  );
  const data = detail.data;
  const address = data?.shippingAddress;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserRound className="h-4 w-4" />
            Customer details
          </DialogTitle>
          <DialogDescription>
            Orders and refund activity for this customer in your store.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">
          <Avatar size="lg">
            <AvatarFallback className="text-sm font-semibold text-foreground">
              {getInitials(customer.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold text-foreground">
                {customer.name}
              </p>
              {data?.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                  <BadgeCheck className="h-3 w-3" /> Verified
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              {customer.email}
            </p>
          </div>
        </div>

        {detail.loading ? (
          <DetailSkeleton />
        ) : detail.error || !data ? (
          <WidgetError label="customer" onRetry={detail.retry} />
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatBox
                label="Orders"
                value={formatNumber(data.stats.orders)}
                icon={ShoppingCart}
              />
              <StatBox
                label="Returns"
                value={formatNumber(data.stats.returns)}
                icon={RotateCcw}
              />
              <StatBox
                label="Gross spent"
                value={formatCurrency(data.stats.grossSpent)}
                icon={IndianRupee}
              />
              <StatBox
                label="Net spent"
                value={formatCurrency(data.stats.netSpent)}
                icon={IndianRupee}
              />
            </div>

            <div className="rounded-xl border border-border p-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <InfoRow icon={Mail}>{data.email}</InfoRow>
                {data.phone && <InfoRow icon={Phone}>{data.phone}</InfoRow>}
                <InfoRow icon={CalendarDays}>
                  Joined {formatDate(data.joinedAt)}
                </InfoRow>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {titleCase(data.platformRole)}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
                <span>
                  Last order:{" "}
                  {data.stats.lastOrderAt
                    ? formatDateTime(data.stats.lastOrderAt)
                    : "—"}
                </span>
                <span>
                  First order:{" "}
                  {data.stats.firstOrderAt
                    ? formatDate(data.stats.firstOrderAt)
                    : "—"}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-border p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                <MapPin className="h-3 w-3" /> Shipping address
              </div>
              {address && (address.name || address.line1) ? (
                <div className="mt-1 space-y-0.5 text-[11px] text-muted-foreground">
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
                  {address.phone && <p>Phone: {address.phone}</p>}
                </div>
              ) : (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  No address on file.
                </p>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
