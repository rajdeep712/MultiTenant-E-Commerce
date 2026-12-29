"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  TicketPercent,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  formatAddress,
  type Address,
} from "@/lib/addresses";
import {
  cartLineKey,
  cartSubtotal,
  type CartLine,
} from "@/lib/cart-types";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";
import { useStoreCartStore } from "@/stores/store-cart-store";
import { useStoreById } from "@/hooks/use-storefront";
import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import { StoreScopedHeader } from "@/components/store-scoped-header";
import { AddressFormDialog } from "@/components/address/address-form-dialog";
import { CheckoutAddressSection } from "@/components/checkout/checkout-address-section";
import {
  CheckoutDeliveryOptions,
  formatCheckoutMoney,
  type DeliveryOption,
  type StoreDelivery,
} from "@/components/checkout/checkout-delivery-options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";

interface CheckoutCouponItemAllocation {
  variantId: string;
  sizeLabel?: string | null;
  eligible: boolean;
  discountAmount: number;
}

interface CheckoutCouponOffer {
  couponId: string;
  storeId: string;
  storeName: string;
  code: string;
  name: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  maxDiscountAmount: number | null;
  scope: "ALL" | "CATEGORIES" | "VARIANTS";
  eligibleSubtotal: number;
  eligibleItemCount: number;
  discountAmount: number;
  itemAllocations: CheckoutCouponItemAllocation[];
  endsAt: string | null;
}

const couponValueLabel = (offer: CheckoutCouponOffer): string =>
  offer.discountType === "PERCENTAGE"
    ? `${offer.discountValue}% off${
        offer.maxDiscountAmount != null
          ? ` upto ${formatINR(offer.maxDiscountAmount)}`
          : ""
      }`
    : `${formatINR(offer.discountValue)} off`;

function CheckoutSkeleton({ tenant = false }: { tenant?: boolean }) {
  return (
    <main
      className={cn(
        "mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8",
        tenant ? "pt-8" : "pt-28",
      )}
    >
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-3 h-4 w-80" />
      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </main>
  );
}

function EmptyCart({
  tenant = false,
  storeName,
  storeHref = "/marketplace",
}: {
  tenant?: boolean;
  storeName?: string;
  storeHref?: string;
}) {
  return (
    <main
      className={cn(
        "mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8",
        tenant ? "pt-8" : "pt-28",
      )}
    >
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-border bg-card p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <ShoppingBag className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="mt-5 font-display text-2xl">
          {tenant
            ? `Your ${storeName ?? "store"} cart is empty`
            : "Your cart is empty"}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          {tenant
            ? `Add a few products from ${storeName ?? "this store"} before heading to checkout.`
            : "Add a few products to your cart before heading to checkout."}
        </p>
        <Button asChild className="mt-5 cursor-pointer">
          <Link href={tenant ? storeHref : "/marketplace"}>
            {tenant ? "Continue shopping" : "Browse marketplace"}
          </Link>
        </Button>
      </div>
    </main>
  );
}

function SignInGate({
  checkoutPath,
  tenant = false,
  storeName,
  storeHref = "/marketplace",
}: {
  checkoutPath: string;
  tenant?: boolean;
  storeName?: string;
  storeHref?: string;
}) {
  return (
    <main
      className={cn(
        "mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8",
        tenant ? "pt-8" : "pt-28",
      )}
    >
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-border bg-card p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <Lock className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="mt-5 font-display text-2xl">
          {tenant ? `Sign in to checkout with ${storeName ?? "this store"}` : "Sign in to checkout"}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          {tenant
            ? "Your store cart is saved to your Marketly account. Sign in to choose a delivery address and review your order before payment."
            : "Your cart is saved. Sign in to choose a delivery address and review your order before payment."}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button asChild className="cursor-pointer">
            <Link
              href={`/login?redirect_url=${encodeURIComponent(
                checkoutPath,
              )}&reason=checkout`}
            >
              Sign in
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="cursor-pointer"
          >
            <Link href={tenant ? storeHref : "/marketplace"}>
              Continue shopping
            </Link>
          </Button>
        </div>
        <p className="mx-auto mt-5 max-w-xs text-[11px] text-muted-foreground">
          This will take you to Marketly Secured Authentication.
        </p>
      </div>
    </main>
  );
}

function StoreCheckoutUnavailable() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-border bg-card p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <ShoppingBag className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="mt-5 font-display text-2xl">Store not available</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          This checkout link is invalid or the store is no longer available.
        </p>
        <Button asChild className="mt-5 cursor-pointer">
          <Link href="/marketplace">Browse marketplace</Link>
        </Button>
      </div>
    </main>
  );
}

function ItemsSection({
  items,
  onEditCart,
  appliedCoupons,
  storefrontSlug,
  deliveryByStore,
  selectedDelivery,
  deliveryLoading,
  hasAddress,
  paying,
  onSelectDelivery,
  onRetryDelivery,
}: {
  items: CartLine[];
  onEditCart: () => void;
  appliedCoupons: CheckoutCouponOffer[];
  storefrontSlug?: string | null;
  deliveryByStore: Map<string, StoreDelivery>;
  selectedDelivery: Map<string, DeliveryOption>;
  deliveryLoading: boolean;
  hasAddress: boolean;
  paying: boolean;
  onSelectDelivery: (storeId: string, service: DeliveryOption["service"]) => void;
  onRetryDelivery: () => void;
}) {
  const groupedItems = useMemo(() => {
    const groups = new Map<string, CartLine[]>();

    for (const item of items) {
      const existing = groups.get(item.group.storeId);
      if (existing) existing.push(item);
      else groups.set(item.group.storeId, [item]);
    }

    return Array.from(groups.entries());
  }, [items]);

  const itemDiscounts = useMemo(() => {
    const discounts = new Map<
      string,
      { code: string; discountAmount: number }
    >();

    for (const offer of appliedCoupons) {
      for (const allocation of offer.itemAllocations ?? []) {
        if (allocation.discountAmount <= 0) continue;
        discounts.set(
          `${offer.storeId}:${cartLineKey(
            allocation.variantId,
            allocation.sizeLabel,
          )}`,
          {
            code: offer.code,
            discountAmount: allocation.discountAmount,
          },
        );
      }
    }

    return discounts;
  }, [appliedCoupons]);

  const count = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <section
      aria-labelledby="items-heading"
      className="rounded-2xl border border-border bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground font-mono text-[10px] text-background">
            02
          </span>
          <div>
            <h2
              id="items-heading"
              className="text-base font-medium tracking-tight"
            >
              Items in your order
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {count} item{count === 1 ? "" : "s"} from{" "}
              {groupedItems.length} store
              {groupedItems.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onEditCart}
          className="cursor-pointer text-muted-foreground"
        >
          Edit cart
        </Button>
      </div>

      <div className="divide-y divide-border">
        {groupedItems.map(([storeId, lines]) => (
          <div key={storeId} className="p-5 sm:p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {lines[0].group.storeName}
            </p>

            <div className="mt-3 space-y-4">
              {lines.map((line) => {
                const couponDiscount = itemDiscounts.get(
                  `${line.group.storeId}:${cartLineKey(
                    line.variantId,
                    line.sizeLabel,
                  )}`,
                );
                const grossTotal =
                  line.variant.sellingPrice * line.quantity;
                const discountedTotal =
                  Math.round(
                    Math.max(
                      0,
                      grossTotal - (couponDiscount?.discountAmount ?? 0),
                    ) * 100,
                  ) / 100;
                const mrpTotal =
                  line.variant.actualPrice > line.variant.sellingPrice
                    ? line.variant.actualPrice * line.quantity
                    : null;
                const showSellingPriceStrike =
                  Boolean(couponDiscount) &&
                  grossTotal > discountedTotal + 0.009;
                const productHref = storefrontSlug
                  ? `/store/${storefrontSlug}/products/${line.group.slug}`
                  : `/products/${line.group.slug}`;

                return (
                  <div
                    key={cartLineKey(line.variantId, line.sizeLabel)}
                    className="flex gap-3.5"
                  >
                    <Link
                      href={productHref}
                      aria-label={`View ${line.group.title}`}
                      className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-muted/40 transition-opacity hover:opacity-85"
                    >
                      {line.variant.image ? (
                        <img
                          src={line.variant.image}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center font-display text-xl text-foreground/20">
                          {line.group.title.charAt(0)}
                        </span>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            href={productHref}
                            className="line-clamp-2 text-sm font-medium leading-snug underline-offset-2 transition-colors hover:text-muted-foreground hover:underline"
                          >
                            {line.group.title}
                          </Link>
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            {line.variant.variantValue || line.variant.name}
                            {line.sizeLabel ? ` · Size: ${line.sizeLabel}` : ""}
                          </p>
                        </div>
                        <div className="shrink-0 text-right leading-tight">
                          <p className="font-display text-sm">
                            {formatINR(discountedTotal)}
                          </p>
                          {(showSellingPriceStrike || mrpTotal !== null) && (
                            <div className="mt-0.5 flex flex-col items-end gap-0.5 text-[11px] text-muted-foreground">
                              {showSellingPriceStrike && (
                                <span className="line-through">
                                  {formatINR(grossTotal)}
                                </span>
                              )}
                              {mrpTotal !== null && (
                                <span className="line-through">
                                  {formatINR(mrpTotal)}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <p className="mt-1.5 text-[11px] text-muted-foreground">
                        Qty {line.quantity}
                        {line.quantity > 1
                          ? ` · ${formatINR(line.variant.sellingPrice)} each`
                          : ""}
                      </p>

                      {couponDiscount && (
                        <p className="mt-1.5 flex items-start gap-1 text-[10px] font-medium leading-relaxed text-emerald-600">
                          <TicketPercent className="mt-0.5 h-3 w-3 shrink-0" />
                          <span>
                            {`Coupon ${couponDiscount.code}: −${formatINR(couponDiscount.discountAmount)} on this item`}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <CheckoutDeliveryOptions
              storeId={storeId}
              storeName={lines[0].group.storeName}
              delivery={deliveryByStore.get(storeId)}
              selected={selectedDelivery.get(storeId)}
              loading={deliveryLoading}
              hasAddress={hasAddress}
              disabled={paying}
              onSelect={(service) => onSelectDelivery(storeId, service)}
              onRetry={onRetryDelivery}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function CouponSection({
  offers,
  loading,
  error,
  selectedCoupons,
  onToggle,
  onApplyCode,
  onRetry,
  tenant,
}: {
  offers: CheckoutCouponOffer[];
  loading: boolean;
  error: string | null;
  selectedCoupons: Record<string, string>;
  onToggle: (offer: CheckoutCouponOffer) => void;
  onApplyCode: (offers: CheckoutCouponOffer[]) => void;
  onRetry: () => void;
  tenant: boolean;
}) {
  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  useEffect(() => {
    setCodeError(null);
  }, [offers]);

  const grouped = new Map<
    string,
    { storeName: string; offers: CheckoutCouponOffer[] }
  >();

  for (const offer of offers) {
    const existing = grouped.get(offer.storeId);
    if (existing) {
      existing.offers.push(offer);
    } else {
      grouped.set(offer.storeId, {
        storeName: offer.storeName,
        offers: [offer],
      });
    }
  }

  const groups = [...grouped.values()];

  const handleApplyCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = codeInput.trim().toUpperCase();
    if (!normalized) {
      setCodeError("Enter a coupon code.");
      return;
    }

    const matchingOffers = offers.filter(
      (offer) => offer.code.toUpperCase() === normalized,
    );
    if (matchingOffers.length === 0) {
      setCodeError("This coupon code isn't available for your cart.");
      return;
    }

    onApplyCode(matchingOffers);
    setCodeInput("");
    setCodeError(null);
    toast.success(`Coupon ${normalized} applied.`);
  };

  return (
    <section
      aria-labelledby="coupon-heading"
      className="rounded-2xl border border-border bg-card"
    >
      <div className="flex items-start gap-3 border-b border-border p-5 sm:p-6">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground font-mono text-[10px] text-background">
          03
        </span>
        <div>
          <h2
            id="coupon-heading"
            className="text-base font-medium tracking-tight"
          >
            Coupons &amp; offers
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Available offers for the items in your cart.
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {!loading && !error && (
          <div className="mb-4">
            <form onSubmit={handleApplyCode} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  value={codeInput}
                  onChange={(event) => {
                    setCodeInput(
                      event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9_-]/g, "")
                        .slice(0, 30),
                    );
                    if (codeError) setCodeError(null);
                  }}
                  placeholder="Enter coupon code"
                  aria-label="Coupon code"
                  aria-invalid={Boolean(codeError)}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={30}
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="h-9 shrink-0 cursor-pointer"
              >
                Apply code
              </Button>
            </form>
            {codeError && (
              <p className="mt-1.5 text-[11px] text-destructive">{codeError}</p>
            )}
          </div>
        )}

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        ) : error ? (
          <div className="rounded-xl border border-dashed border-border px-4 py-5 text-center">
            <p className="text-xs text-muted-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="mt-3 cursor-pointer"
            >
              Try again
            </Button>
          </div>
        ) : groups.length === 0 ? (
          <div className="flex items-start gap-3 rounded-xl border border-dashed border-border px-4 py-5">
            <TicketPercent className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">
              No coupons are available for this cart right now.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map((group, groupIndex) => (
              <div key={`${group.offers[0]?.storeId ?? groupIndex}`}>
                {!tenant && groups.length > 1 && (
                  <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                    {group.storeName}
                  </p>
                )}
                <div className="space-y-2">
                  {group.offers.map((offer) => {
                    const applied =
                      selectedCoupons[offer.storeId] === offer.code;

                    return (
                      <div
                        key={offer.couponId}
                        className={cn(
                          "rounded-xl border p-3.5 transition-colors",
                          applied
                            ? "border-emerald-500/40 bg-emerald-500/[0.06]"
                            : "border-border bg-background/40",
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md border border-dashed border-foreground/30 bg-background px-2 py-0.5 font-mono text-[10px] font-medium tracking-wide">
                                {offer.code}
                              </span>
                              {applied && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600">
                                  <Check className="h-3 w-3" />
                                  Applied
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-sm font-medium">
                              {offer.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {couponValueLabel(offer)} · Save{" "}
                              {formatINR(offer.discountAmount)} on{" "}
                              {offer.eligibleItemCount} eligible item
                              {offer.eligibleItemCount === 1 ? "" : "s"}
                            </p>
                            {offer.description && (
                              <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                                {offer.description}
                              </p>
                            )}
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant={applied ? "secondary" : "outline"}
                            onClick={() => onToggle(offer)}
                            className="mt-0.5 cursor-pointer"
                          >
                            {applied ? "Remove" : "Apply"}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function OrderSummaryCard({
  itemCount,
  subtotal,
  savings,
  coupons,
  paymentBlocked,
  deliveryLoading,
  shipping,
  total,
  selectedAddress,
  onSelectAddress,
  onPay,
  paying,
  paymentError,
}: {
  itemCount: number;
  subtotal: number;
  savings: number;
  coupons: CheckoutCouponOffer[];
  paymentBlocked: boolean;
  deliveryLoading: boolean;
  shipping: number | null;
  total: number | null;
  selectedAddress: Address | null;
  onSelectAddress: () => void;
  onPay: () => void;
  paying: boolean;
  paymentError: string | null;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-medium tracking-tight">Order summary</h2>
        <span className="text-[11px] text-muted-foreground">
          {itemCount} item{itemCount === 1 ? "" : "s"}
        </span>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-muted/25 p-3.5">
        {selectedAddress ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                Deliver to
              </p>
              <button
                type="button"
                onClick={onSelectAddress}
                className="cursor-pointer text-[11px] font-medium underline-offset-4 hover:underline"
              >
                Change
              </button>
            </div>
            <p className="mt-2 text-sm font-medium">{selectedAddress.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {selectedAddress.phone}
            </p>
            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
              {formatAddress(selectedAddress)}
            </p>
          </>
        ) : (
          <button
            type="button"
            onClick={onSelectAddress}
            className="flex w-full cursor-pointer items-center gap-2.5 text-left"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background">
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">
                Select a delivery address
              </span>
              <span className="mt-0.5 block text-[11px] text-muted-foreground">
                Choose a saved address or add a new one.
              </span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </button>
        )}
      </div>

      <div className="mt-5 space-y-2 text-sm">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-muted-foreground">Total undiscounted</span>
          <span
            className={cn(
              "text-muted-foreground",
              savings > 0 && "line-through",
            )}
          >
            {formatINR(subtotal + savings)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">
            Subtotal ({itemCount} item{itemCount === 1 ? "" : "s"})
          </span>
          <span>{formatCheckoutMoney(subtotal)}</span>
        </div>
        {savings > 0 && (
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-muted-foreground">You save</span>
            <span className="font-medium text-emerald-600">
              {formatINR(savings)}
            </span>
          </div>
        )}
        {coupons.map((offer) => (
          <div
            key={offer.couponId}
            className="flex items-center justify-between gap-3 text-xs"
          >
            <span className="min-w-0 text-muted-foreground">
              Additional discount{" "}
              <span className="font-mono text-[10px]">
                using code {offer.code}
              </span>
            </span>
            <span className="font-medium text-emerald-600">
              -{formatCheckoutMoney(offer.discountAmount)}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Delivery</span>
          {deliveryLoading ? <Skeleton className="h-4 w-16" /> : (
            <span>{shipping === null ? "—" : formatCheckoutMoney(shipping)}</span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
        <span className="text-sm font-medium">Total payable</span>
        {deliveryLoading ? <Skeleton className="h-6 w-24" /> : (
          <span className="font-display text-xl">{total === null ? "—" : formatCheckoutMoney(total)}</span>
        )}
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">
        * Prices include all taxes.
      </p>

      <Button
        type="button"
        onClick={onPay}
        disabled={paymentBlocked}
        className="mt-5 h-11 w-full cursor-pointer rounded-full text-sm disabled:cursor-not-allowed"
      >
        {paying ? (
          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
        ) : (
          <Lock className="mr-1.5 h-4 w-4" />
        )}
        {paying ? "Starting payment…" : deliveryLoading ? "Checking delivery…" : total === null ? "Continue to payment" : `Pay ${formatCheckoutMoney(total)}`}
        {!paying && <ArrowRight className="ml-1.5 h-4 w-4" />}
      </Button>

      {!selectedAddress && (
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Select a delivery address to continue.
        </p>
      )}

      {paymentError && (
        <p className="mt-2 rounded-lg bg-destructive/10 px-3 py-2 text-center text-[11px] text-destructive">
          {paymentError}
        </p>
      )}

      <div className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground">
        <Lock className="h-3 w-3" />
        Secure checkout · Your details are protected
      </div>
    </div>
  );
}

export function CheckoutPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const storeId = searchParams.get("storeId")?.trim() || null;
  const isTenant = Boolean(storeId);
  const checkoutPath = storeId
    ? `/checkout?storeId=${encodeURIComponent(storeId)}`
    : "/checkout";

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.isLoading);
  const cartItems = useCartStore((s) => s.items);
  const cartStatus = useCartStore((s) => s.status);
  const cartUpdating = useCartStore((s) => s.clearing || Object.values(s.busy).some(Boolean));
  const openCart = useCartStore((s) => s.openCart);

  const {
    store: tenantStore,
    loading: tenantStoreLoading,
    notFound: tenantStoreNotFound,
    error: tenantStoreError,
  } = useStoreById(storeId);

  const storeCartStoreId = useStoreCartStore((s) => s.storeId);
  const storeCartItems = useStoreCartStore((s) => s.items);
  const storeCartStatus = useStoreCartStore((s) => s.status);
  const storeCartUpdating = useStoreCartStore((s) => s.clearing || Object.values(s.busy).some(Boolean));
  const loadStoreCart = useStoreCartStore((s) => s.load);

  const items = useMemo(
    () =>
      isTenant
        ? storeCartStoreId === storeId
          ? storeCartItems
          : []
        : cartItems,
    [cartItems, isTenant, storeCartItems, storeCartStoreId, storeId],
  );
  const subtotal = useMemo(() => cartSubtotal(items), [items]);
  const cartKey = useMemo(
    () =>
      items
        .map(
          (item) =>
            `${cartLineKey(item.variantId, item.sizeLabel)}:${item.quantity}`,
        )
        .sort()
        .join("|"),
    [items],
  );

  const storeName = tenantStore?.name ?? "this store";
  const storeHref = tenantStore ? `/store/${tenantStore.slug}` : "/marketplace";

  useEffect(() => {
    if (!storeId || authLoading || !isAuthenticated) return;
    void loadStoreCart(storeId);
  }, [authLoading, isAuthenticated, loadStoreCart, storeId]);

  const goBackToCart = () => {
    if (isTenant) {
      if (tenantStore) {
        router.push(`/store/${tenantStore.slug}?cart=1`);
      } else {
        router.push("/marketplace");
      }
      return;
    }

    openCart();
  };

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addressesError, setAddressesError] = useState<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  );

  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Address | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deliveryAttempt, setDeliveryAttempt] = useState(0);
  const [deliveryState, setDeliveryState] = useState<{ key: string; stores: StoreDelivery[] } | null>(null);
  const [deliveryChoices, setDeliveryChoices] = useState<Record<string, DeliveryOption["service"]>>({});

  const [couponOffers, setCouponOffers] = useState<CheckoutCouponOffer[]>([]);
  const [couponsLoading, setCouponsLoading] = useState(true);
  const [couponsError, setCouponsError] = useState<string | null>(null);
  const [selectedCoupons, setSelectedCoupons] = useState<
    Record<string, string>
  >({});
  const couponsRequestRef = useRef(0);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const checkoutKeyRef = useRef<string | null>(null);

  const appliedCoupons = useMemo(
    () =>
      couponOffers.filter(
        (offer) => selectedCoupons[offer.storeId] === offer.code,
      ),
    [couponOffers, selectedCoupons],
  );

  const loadCoupons = useCallback(async () => {
    const requestId = couponsRequestRef.current + 1;
    couponsRequestRef.current = requestId;
    setCouponsLoading(true);
    setCouponsError(null);

    try {
      const response = await api.get("/checkout/coupons", {
        params: storeId ? { storeId } : undefined,
      });
      if (requestId !== couponsRequestRef.current) return;

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Could not load available coupons.",
        );
      }

      const offers = response.data.data?.coupons;
      setCouponOffers(Array.isArray(offers) ? offers : []);
    } catch (error: any) {
      if (requestId !== couponsRequestRef.current) return;
      setCouponOffers([]);
      setCouponsError(
        error?.response?.data?.message ||
          error?.message ||
          "Could not load available coupons.",
      );
    } finally {
      if (requestId === couponsRequestRef.current) {
        setCouponsLoading(false);
      }
    }
  }, [storeId]);

  useEffect(() => {
    setSelectedCoupons({});
  }, [cartKey, isAuthenticated, storeId]);

  useEffect(() => {
    if (!isAuthenticated || items.length === 0) {
      couponsRequestRef.current += 1;
      setCouponOffers([]);
      setCouponsError(null);
      setCouponsLoading(false);
      return;
    }

    void loadCoupons();
  }, [cartKey, isAuthenticated, items.length, loadCoupons]);

  useEffect(() => {
    setSelectedCoupons((previous) => {
      const entries = Object.entries(previous).filter(([storeId, code]) =>
        couponOffers.some(
          (offer) => offer.storeId === storeId && offer.code === code,
        ),
      );

      return entries.length === Object.keys(previous).length
        ? previous
        : Object.fromEntries(entries);
    });
  }, [couponOffers]);

  const loadAddresses = useCallback(
    async (silent = false) => {
      if (!isAuthenticated) return;

      setAddressesLoading(true);
      if (!silent) setAddressesError(null);

      try {
        const response = await api.get("/addresses");
        setAddresses(response.data.data || []);
        setAddressesError(null);
      } catch (error: any) {
        if (!silent) {
          setAddressesError(
            error?.response?.data?.message ||
              "Could not load your saved addresses.",
          );
        }
      } finally {
        setAddressesLoading(false);
      }
    },
    [isAuthenticated],
  );

  useEffect(() => {
    if (!isAuthenticated) {
      setAddresses([]);
      setSelectedAddressId(null);
      return;
    }

    void loadAddresses();
  }, [isAuthenticated, loadAddresses]);

  useEffect(() => {
    if (addresses.length === 0) {
      setSelectedAddressId(null);
      return;
    }

    setSelectedAddressId((current) => {
      if (current && addresses.some((address) => address.id === current)) {
        return current;
      }

      return (
        addresses.find((address) => address.isDefault)?.id ?? addresses[0].id
      );
    });
  }, [addresses]);

  const selectedAddress =
    addresses.find((address) => address.id === selectedAddressId) ?? null;
  const deliveryAddressId = selectedAddress?.id;
  const deliveryPincode = selectedAddress?.pincode;
  const deliveryKey = deliveryAddressId && isAuthenticated && items.length
    ? JSON.stringify([storeId, deliveryAddressId, deliveryPincode, cartKey, deliveryAttempt])
    : null;

  useEffect(() => {
    if (!deliveryKey || !deliveryAddressId) return;
    const request = new AbortController();
    void api.post("/checkout/shipping", { addressId: deliveryAddressId, storeId: storeId ?? undefined },
      { signal: request.signal }).then((response) => {
      if (!response.data.success || !Array.isArray(response.data.data?.stores)) {
        throw new Error("Could not load delivery options.");
      }
      if (!request.signal.aborted) setDeliveryState({ key: deliveryKey, stores: response.data.data.stores });
    }).catch(() => {
      if (!request.signal.aborted) setDeliveryState({ key: deliveryKey, stores: [] });
    });
    return () => request.abort();
  }, [deliveryAddressId, deliveryKey, storeId]);

  const deliveryLoading = Boolean(deliveryKey && deliveryState?.key !== deliveryKey);
  const deliveryByStore = new Map(
    (deliveryKey && deliveryState?.key === deliveryKey ? deliveryState.stores : []).map((quote) => [quote.storeId, quote]),
  );
  const cartStoreIds = new Set(items.map((item) => item.group.storeId));
  const selectedDelivery = new Map<string, DeliveryOption>();
  for (const id of cartStoreIds) {
    const rates = deliveryByStore.get(id)?.rates ?? [];
    const selected = rates.find((rate) => rate.service === deliveryChoices[id])
      ?? rates.find((rate) => rate.service === "standard")
      ?? rates[0];
    if (selected) selectedDelivery.set(id, selected);
  }
  const shippingSelections = [...selectedDelivery].map(([storeId, rate]) => ({
    storeId, service: rate.service, expectedAmountPaise: rate.amountPaise,
  })).sort((a, b) => a.storeId.localeCompare(b.storeId));
  const checkoutFingerprint = JSON.stringify([
    storeId, deliveryAddressId, deliveryPincode, cartKey, shippingSelections,
    appliedCoupons.map(({ storeId, code }) => [storeId, code]).sort(),
  ]);
  useEffect(() => { checkoutKeyRef.current = null; }, [checkoutFingerprint]);

  const deliveryReady = cartStoreIds.size > 0 && selectedDelivery.size === cartStoreIds.size;
  const shipping = deliveryReady
    ? shippingSelections.reduce((sum, selection) => sum + selection.expectedAmountPaise, 0) / 100
    : null;
  const retryDelivery = () => setDeliveryAttempt((value) => value + 1);

  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const savings = items.reduce(
    (total, line) =>
      line.variant.actualPrice > line.variant.sellingPrice
        ? total +
          (line.variant.actualPrice - line.variant.sellingPrice) *
            line.quantity
        : total,
    0,
  );
  const couponDiscount =
    Math.round(
      appliedCoupons.reduce((sum, offer) => sum + offer.discountAmount, 0) *
        100,
    ) / 100;
  const quotedSubtotal = deliveryReady
    ? [...cartStoreIds].reduce((sum, id) => sum + deliveryByStore.get(id)!.subtotal, 0)
    : subtotal;
  const total = shipping === null ? null : Math.round((quotedSubtotal + shipping - couponDiscount) * 100) / 100;

  const focusAddressSelection = () => {
    const section = document.getElementById("delivery-address");
    if (!section) return;

    section.scrollIntoView({ behavior: "smooth", block: "start" });
    section.focus({ preventScroll: true });
  };

  const handleAddressSaved = (savedAddress: Address) => {
    setAddresses((previous) => {
      const withoutSaved = previous.filter(
        (address) => address.id !== savedAddress.id,
      );
      const nextAddresses = savedAddress.isDefault
        ? withoutSaved.map((address) => ({ ...address, isDefault: false }))
        : withoutSaved;

      return [...nextAddresses, savedAddress];
    });
    setSelectedAddressId(savedAddress.id);
    void loadAddresses(true);
  };

  const handleDeleteAddress = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      const response = await api.delete(`/addresses/${deleteTarget.id}`);
      if (!response.data.success) {
        toast.error(response.data.message || "Could not delete the address.");
        return;
      }

      toast.success("Address deleted.");
      setAddresses((previous) =>
        previous.filter((address) => address.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      await loadAddresses(true);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Could not delete the address.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleCoupon = (offer: CheckoutCouponOffer) => {
    setSelectedCoupons((previous) => {
      if (previous[offer.storeId] === offer.code) {
        const next = { ...previous };
        delete next[offer.storeId];
        return next;
      }

      return { ...previous, [offer.storeId]: offer.code };
    });
    setPaymentError(null);
  };

  const handleApplyCouponCode = (matchingOffers: CheckoutCouponOffer[]) => {
    setSelectedCoupons((previous) => {
      const next = { ...previous };
      for (const offer of matchingOffers) {
        next[offer.storeId] = offer.code;
      }
      return next;
    });
    setPaymentError(null);
  };

  const handlePay = async () => {
    if (!selectedAddress || paymentBlocked) return;

    setPaying(true);
    setPaymentError(null);

    let checkoutCreated = false;

    try {
      const createCheckoutIntent = async (freshIntent = false) => {
        if (freshIntent) checkoutKeyRef.current = null;

        const idempotencyKey =
          checkoutKeyRef.current ??
          (checkoutKeyRef.current =
            globalThis.crypto?.randomUUID?.() ??
            `${Date.now()}-${Math.random().toString(36).slice(2)}`);

        const response = await api.post(
          "/checkout",
          {
            addressId: selectedAddress.id,
            shippingSelections,
            ...(storeId ? { storeId } : {}),
            ...(appliedCoupons.length > 0
              ? {
                  coupons: appliedCoupons.map((offer) => ({
                    storeId: offer.storeId,
                    code: offer.code,
                  })),
                }
              : {}),
          },
          { headers: { "Idempotency-Key": idempotencyKey } },
        );

        if (!response.data.success) {
          throw new Error(
            response.data.message || "Could not start the payment.",
          );
        }

        return response.data.data as {
          checkoutId: string;
          status: string;
        };
      };

      let checkout = await createCheckoutIntent();

      if (["FAILED", "EXPIRED", "CANCELLED"].includes(checkout.status)) {
        checkout = await createCheckoutIntent(true);
      }

      checkoutCreated = true;
      window.location.assign(`/checkout/verify?checkout_id=${encodeURIComponent(checkout.checkoutId)}`);
    } catch (error: any) {
      // If the server rejected the checkout, use a fresh intent on retry. For a
      // network failure keep the key so a retried request cannot create a
      // second payable checkout for the same cart.
      if (
        !checkoutCreated &&
        error?.response &&
        error.response.data?.errorCode !== "CHECKOUT_IN_PROGRESS"
      ) {
        checkoutKeyRef.current = null;
      }

      if (error?.response?.data?.errorCode === "COUPON_NOT_AVAILABLE") {
        setSelectedCoupons({});
        void loadCoupons();
      }
      if (error?.response?.data?.errorCode === "SHIPPING_RATE_CHANGED") retryDelivery();

      setPaymentError(
        error?.response?.data?.message ||
          error?.message ||
          "Could not start the payment. Please try again.",
      );
      setPaying(false);
    }
  };

  const cartLoading = isTenant
    ? authLoading ||
      (isAuthenticated &&
        (storeCartStatus === "idle" || storeCartStatus === "loading"))
    : authLoading || cartStatus === "loading" || cartStatus === "idle";
  const storeLoading = isTenant && tenantStoreLoading;
  const paymentBlocked = !selectedAddress || !deliveryReady || deliveryLoading ||
    paying || cartLoading || storeLoading || addressesLoading || couponsLoading || deleting || addressDialogOpen ||
    (isTenant ? storeCartUpdating : cartUpdating) ||
    (isTenant && storeCartStatus === "error");

  if (storeLoading || cartLoading) {
    return (
      <div className="min-h-screen bg-background">
        {isTenant ? (
          <StoreScopedHeader
            store={tenantStore}
            title="Checkout"
            backHref={storeHref}
            backLabel="Back to store"
          />
        ) : (
          <MarketplaceNavigation />
        )}
        <CheckoutSkeleton tenant={isTenant} />
      </div>
    );
  }

  if (isTenant && (tenantStoreNotFound || tenantStoreError)) {
    return (
      <div className="min-h-screen bg-background">
        <StoreScopedHeader
          store={null}
          title="Checkout"
          backHref="/marketplace"
          backLabel="Back to marketplace"
        />
        <StoreCheckoutUnavailable />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {isTenant ? (
        <StoreScopedHeader
          store={tenantStore}
          title="Checkout"
          backHref={storeHref}
          backLabel="Back to store"
        />
      ) : (
        <MarketplaceNavigation />
      )}

      {!isAuthenticated && (isTenant || items.length > 0) ? (
        <SignInGate
          checkoutPath={checkoutPath}
          tenant={isTenant}
          storeName={tenantStore?.name}
          storeHref={storeHref}
        />
      ) : items.length === 0 ? (
        <EmptyCart
          tenant={isTenant}
          storeName={tenantStore?.name}
          storeHref={storeHref}
        />
      ) : (
        <main
          className={cn(
            "mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8",
            isTenant ? "pt-8" : "pt-28",
          )}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <button
                type="button"
                onClick={goBackToCart}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {isTenant ? "Back to store cart" : "Back to cart"}
              </button>
              <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight">
                Checkout
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
                {isTenant
                  ? `Review your items from ${storeName} and choose a delivery address before payment.`
                  : "Choose a delivery address and review your order before the payment step."}
              </p>
              {isTenant && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] text-muted-foreground">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Shopping from{" "}
                  <span className="font-medium text-foreground">
                    {storeName}
                  </span>
                </div>
              )}
            </div>

            <div className="hidden items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[11px] text-muted-foreground sm:flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isTenant ? "Secured by Marketly" : "Secure checkout"}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-6">
              <CheckoutAddressSection
                addresses={addresses}
                selectedAddressId={selectedAddressId}
                loading={addressesLoading}
                error={addressesError}
                onSelect={setSelectedAddressId}
                onAdd={() => {
                  setEditingAddress(null);
                  setAddressDialogOpen(true);
                }}
                onEdit={(address) => {
                  setEditingAddress(address);
                  setAddressDialogOpen(true);
                }}
                onDelete={setDeleteTarget}
                onRetry={() => void loadAddresses()}
              />

              <ItemsSection
                items={items}
                onEditCart={goBackToCart}
                appliedCoupons={appliedCoupons}
                storefrontSlug={isTenant ? tenantStore?.slug : null}
                deliveryByStore={deliveryByStore}
                selectedDelivery={selectedDelivery}
                deliveryLoading={deliveryLoading}
                hasAddress={Boolean(selectedAddress)}
                paying={paying}
                onSelectDelivery={(id, service) => {
                  setPaymentError(null);
                  setDeliveryChoices((current) => ({ ...current, [id]: service }));
                }}
                onRetryDelivery={retryDelivery}
              />
            </div>

            <aside
              className={cn(
                "space-y-4 lg:sticky lg:self-start",
                isTenant ? "lg:top-24" : "lg:top-28",
              )}
            >
              <CouponSection
                offers={couponOffers}
                loading={couponsLoading}
                error={couponsError}
                selectedCoupons={selectedCoupons}
                onToggle={handleToggleCoupon}
                onApplyCode={handleApplyCouponCode}
                onRetry={() => void loadCoupons()}
                tenant={isTenant}
              />

              <OrderSummaryCard
                itemCount={itemCount}
                subtotal={quotedSubtotal}
                savings={savings}
                coupons={appliedCoupons}
                paymentBlocked={paymentBlocked}
                deliveryLoading={deliveryLoading}
                shipping={shipping}
                total={total}
                selectedAddress={selectedAddress}
                onSelectAddress={focusAddressSelection}
                onPay={() => void handlePay()}
                paying={paying}
                paymentError={paymentError}
              />
            </aside>
          </div>
        </main>
      )}

      <AddressFormDialog
        open={addressDialogOpen}
        onOpenChange={setAddressDialogOpen}
        initialAddress={editingAddress}
        onSaved={handleAddressSaved}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this address?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `"${deleteTarget.name}" at ${deleteTarget.area} will be removed from your saved addresses.`
                : "This address will be removed from your saved addresses."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deleting}
              className="cursor-pointer disabled:cursor-not-allowed"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleDeleteAddress();
              }}
              disabled={deleting}
              className="cursor-pointer bg-destructive text-white hover:bg-destructive/90 disabled:cursor-not-allowed"
            >
              {deleting && (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              )}
              {deleting ? "Deleting..." : "Delete address"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
