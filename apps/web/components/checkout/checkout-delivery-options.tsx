"use client";

import { Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface DeliveryOption {
  service: "standard" | "express";
  amountPaise: number;
  deliveryEstimate: { earliestAt: string; latestAt: string };
}

export interface StoreDelivery {
  storeId: string;
  subtotal: number;
  rates: DeliveryOption[];
  chargeableGrams: number | null;
  error: string | null;
}

const deliveryDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", timeZone: "Asia/Kolkata",
});
const checkoutMoney = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export const formatCheckoutMoney = (amount: number) => checkoutMoney.format(amount);

export function CheckoutDeliveryOptions({
  storeId, storeName, delivery, selected, loading, hasAddress,
  disabled, onSelect, onRetry,
}: {
  storeId: string;
  storeName: string;
  delivery?: StoreDelivery;
  selected?: DeliveryOption;
  loading: boolean;
  hasAddress: boolean;
  disabled: boolean;
  onSelect: (service: DeliveryOption["service"]) => void;
  onRetry: () => void;
}) {
  return (
    <div className="mt-5 rounded-xl border border-border bg-muted/25 p-3.5 sm:p-4" aria-busy={loading}>
      <fieldset className="min-w-0" disabled={disabled}>
        <legend className="mb-2 flex items-center gap-2 text-sm font-medium">
          <Truck className="size-4 text-muted-foreground" /> Delivery from {storeName}
        </legend>
        {loading ? (
          <div className="grid gap-2 sm:grid-cols-2" role="status" aria-label="Loading delivery options">
            <Skeleton className="h-[68px] rounded-lg" />
            <Skeleton className="h-[68px] rounded-lg" />
          </div>
        ) : !hasAddress ? (
          <p className="text-xs text-muted-foreground">Select an address to see delivery options.</p>
        ) : delivery?.rates.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {delivery.rates.map((rate) => {
              const start = new Date(rate.deliveryEstimate.earliestAt);
              const end = new Date(rate.deliveryEstimate.latestAt);
              const arrival = deliveryDate.format(start) === deliveryDate.format(end)
                ? deliveryDate.format(start)
                : deliveryDate.formatRange(start, end);
              return (
                <label key={rate.service} className={cn(
                  "flex cursor-pointer items-start gap-2 rounded-lg border bg-card p-3",
                  selected?.service === rate.service ? "border-foreground/60" : "border-border",
                )}>
                  <input
                    className="mt-0.5 size-4 shrink-0 accent-foreground"
                    type="radio"
                    name={`delivery-${storeId}`}
                    checked={selected?.service === rate.service}
                    onChange={() => onSelect(rate.service)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap justify-between gap-x-2 text-xs font-medium">
                      <span className="capitalize">{rate.service}</span>
                      <span>+{formatCheckoutMoney(rate.amountPaise / 100)}</span>
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">Estimated {arrival}</span>
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-destructive" role="status">{delivery?.error || "Delivery options couldn’t be loaded."}</p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>Retry</Button>
          </div>
        )}
      </fieldset>
    </div>
  );
}
