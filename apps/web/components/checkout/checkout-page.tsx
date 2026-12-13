"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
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
import { cartSubtotal, type CartLine } from "@/lib/cart-types";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";
import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import { AddressFormDialog } from "@/components/address/address-form-dialog";
import { CheckoutAddressSection } from "@/components/checkout/checkout-address-section";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const FREE_SHIPPING_THRESHOLD = 499;

function CheckoutSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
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

function EmptyCart() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-border bg-card p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <ShoppingBag className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="mt-5 font-display text-2xl">Your cart is empty</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Add a few products to your cart before heading to checkout.
        </p>
        <Button asChild className="mt-5 cursor-pointer">
          <Link href="/marketplace">Browse marketplace</Link>
        </Button>
      </div>
    </main>
  );
}

function SignInGate({ checkoutPath }: { checkoutPath: string }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-border bg-card p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <Lock className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="mt-5 font-display text-2xl">Sign in to checkout</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Your cart is saved. Sign in to choose a delivery address and review
          your order before payment.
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
            <Link href="/marketplace">Continue shopping</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

function ItemsSection({
  items,
  onEditCart,
}: {
  items: CartLine[];
  onEditCart: () => void;
}) {
  const groupedItems = useMemo(() => {
    const groups = new Map<string, CartLine[]>();

    for (const item of items) {
      const existing = groups.get(item.group.storeName);
      if (existing) existing.push(item);
      else groups.set(item.group.storeName, [item]);
    }

    return Array.from(groups.entries());
  }, [items]);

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
        {groupedItems.map(([storeName, lines]) => (
          <div key={storeName} className="p-5 sm:p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {storeName}
            </p>

            <div className="mt-3 space-y-4">
              {lines.map((line) => (
                <div key={line.variantId} className="flex gap-3.5">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-muted/40">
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
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-sm font-medium leading-snug">
                          {line.group.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {line.variant.variantValue || line.variant.name}
                        </p>
                      </div>
                      <div className="shrink-0 text-right leading-tight">
                        <p className="font-display text-sm">
                          {formatINR(
                            line.variant.sellingPrice * line.quantity,
                          )}
                        </p>
                        {line.variant.actualPrice >
                          line.variant.sellingPrice && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground line-through">
                            {formatINR(
                              line.variant.actualPrice * line.quantity,
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      Qty {line.quantity}
                      {line.quantity > 1
                        ? ` · ${formatINR(line.variant.sellingPrice)} each`
                        : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function CouponSection({
  couponCode,
  onCouponCodeChange,
  onApply,
}: {
  couponCode: string;
  onCouponCodeChange: (value: string) => void;
  onApply: () => void;
}) {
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
            Add a coupon
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Have an offer code? Apply it before payment.
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <TicketPercent className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={couponCode}
              onChange={(event) =>
                onCouponCodeChange(event.target.value.toUpperCase())
              }
              placeholder="Enter coupon code"
              aria-label="Coupon code"
              autoComplete="off"
              className="h-10 pl-9"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={onApply}
            disabled={!couponCode.trim()}
            className="h-10 cursor-pointer px-5 disabled:cursor-not-allowed"
          >
            Apply
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Coupon support is coming soon. No discount will be applied yet.
        </p>
      </div>
    </section>
  );
}

function OrderSummaryCard({
  itemCount,
  subtotal,
  savings,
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
  shipping: number;
  total: number;
  selectedAddress: Address | null;
  onSelectAddress: () => void;
  onPay: () => void;
  paying: boolean;
  paymentError: string | null;
}) {
  const freeDelivery = shipping === 0;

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
          <span>{formatINR(subtotal)}</span>
        </div>
        {savings > 0 && (
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-muted-foreground">You save</span>
            <span className="font-medium text-emerald-600">
              {formatINR(savings)}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Delivery</span>
          <span>{freeDelivery ? "Free" : formatINR(shipping)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Taxes</span>
          <span>{formatINR(0)}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
        <span className="text-sm font-medium">Total payable</span>
        <span className="font-display text-xl">{formatINR(total)}</span>
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">
        Free delivery on orders over ₹{FREE_SHIPPING_THRESHOLD}. You will pay
        securely through Cashfree.
      </p>

      <Button
        type="button"
        onClick={onPay}
        disabled={!selectedAddress || paying}
        className="mt-5 h-11 w-full cursor-pointer rounded-full text-sm disabled:cursor-not-allowed"
      >
        {paying ? (
          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
        ) : (
          <Lock className="mr-1.5 h-4 w-4" />
        )}
        {paying ? "Starting payment…" : `Pay ${formatINR(total)}`}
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
  const searchParams = useSearchParams();
  const storeSlug = searchParams.get("storeSlug")?.trim() || null;
  const checkoutPath = storeSlug
    ? `/checkout?storeSlug=${encodeURIComponent(storeSlug)}`
    : "/checkout";

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.isLoading);
  const cartItems = useCartStore((s) => s.items);
  const cartStatus = useCartStore((s) => s.status);
  const items = useMemo(
    () =>
      storeSlug
        ? cartItems.filter((line) => line.group.storeSlug === storeSlug)
        : cartItems,
    [cartItems, storeSlug],
  );
  const subtotal = useMemo(() => cartSubtotal(items), [items]);
  const openCart = useCartStore((s) => s.openCart);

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

  const [couponCode, setCouponCode] = useState("");
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const checkoutKeyRef = useRef<string | null>(null);

  const checkoutFingerprint = useMemo(
    () =>
      `${storeSlug ?? ""}|${selectedAddressId ?? ""}|${items
        .map((item) => `${item.variantId}:${item.quantity}`)
        .sort()
        .join("|")}`,
    [items, selectedAddressId, storeSlug],
  );

  useEffect(() => {
    // A different cart or address is a new checkout intent. Reusing the old
    // idempotency key would return the previous total/address snapshot.
    checkoutKeyRef.current = null;
  }, [checkoutFingerprint]);

  const loadAddresses = useCallback(
    async (silent = false) => {
      if (!isAuthenticated) return;

      if (!silent) {
        setAddressesLoading(true);
        setAddressesError(null);
      }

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
        if (!silent) setAddressesLoading(false);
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
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 49;
  const total = Math.round((subtotal + shipping) * 100) / 100;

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

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) return;

    toast.info("Coupon support is coming soon. No discount was applied.");
  };

  const handlePay = async () => {
    if (!selectedAddress || paying) return;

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
          storeSlug
            ? { addressId: selectedAddress.id, storeSlug }
            : { addressId: selectedAddress.id },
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
          paymentSessionId: string | null;
          cashfreeEnv: string | null;
        };
      };

      let checkout = await createCheckoutIntent();

      if (checkout.status === "FAILED" || checkout.status === "EXPIRED") {
        checkout = await createCheckoutIntent(true);
      }

      if (checkout.status === "PAID") {
        window.location.assign(
          `/checkout/verify?checkout_id=${checkout.checkoutId}`,
        );
        return;
      }

      if (!checkout.paymentSessionId) {
        checkoutKeyRef.current = null;
        throw new Error("Payment session was not created. Please try again.");
      }

      checkoutCreated = true;

      const { load } = await import("@cashfreepayments/cashfree-js");
      const cashfree = await load({
        mode:
          checkout.cashfreeEnv === "PRODUCTION" ? "production" : "sandbox",
      });

      const result = await cashfree.checkout({
        paymentSessionId: checkout.paymentSessionId,
        redirectTarget: "_modal",
        returnUrl: `${window.location.origin}/checkout/verify?checkout_id=${checkout.checkoutId}`,
      });

      if (result?.redirect) {
        // Cashfree is handling the redirect (for example, an in-app browser).
        return;
      }

      if (result?.error) {
        // The modal was closed or the SDK failed. Cashfree can still report a
        // successful payment after an error, so verify once before deciding.
        let verifiedStatus: string | null = null;
        try {
          const verification = await api.get("/checkout/verify", {
            params: { checkout_id: checkout.checkoutId },
          });
          if (verification.data.success) {
            verifiedStatus =
              (verification.data.data as { status?: string } | undefined)
                ?.status ?? null;
          }
        } catch {
          setPaymentError(
            "We could not confirm the payment. Check your orders before trying again.",
          );
          setPaying(false);
          return;
        }

        if (verifiedStatus === "PAID") {
          window.location.assign(
            `/checkout/verify?checkout_id=${checkout.checkoutId}`,
          );
          return;
        }

        if (verifiedStatus === "FAILED" || verifiedStatus === "EXPIRED") {
          checkoutKeyRef.current = null;
        }

        setPaymentError(
          verifiedStatus === "EXPIRED"
            ? "This payment session expired. Please try again."
            : verifiedStatus === "FAILED"
              ? "Payment did not complete. Your cart is unchanged. Please try again."
              : "Payment was not completed. Your cart is unchanged. If money was debited, check your orders before trying again.",
        );
        setPaying(false);
        return;
      }

      window.location.assign(
        `/checkout/verify?checkout_id=${checkout.checkoutId}`,
      );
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

      setPaymentError(
        error?.response?.data?.message ||
          error?.message ||
          "Could not start the payment. Please try again.",
      );
      setPaying(false);
    }
  };

  const cartLoading =
    authLoading || cartStatus === "loading" || cartStatus === "idle";

  if (cartLoading) {
    return (
      <div className="min-h-screen bg-background">
        <MarketplaceNavigation />
        <CheckoutSkeleton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <MarketplaceNavigation />

      {items.length === 0 ? (
        <EmptyCart />
      ) : !isAuthenticated ? (
        <SignInGate checkoutPath={checkoutPath} />
      ) : (
        <main className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <button
                type="button"
                onClick={openCart}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to cart
              </button>
              <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight">
                Checkout
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
                Choose a delivery address and review your order before the
                payment step.
              </p>
            </div>

            <div className="hidden items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[11px] text-muted-foreground sm:flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              Secure checkout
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

              <ItemsSection items={items} onEditCart={openCart} />
            </div>

            <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
              <CouponSection
                couponCode={couponCode}
                onCouponCodeChange={setCouponCode}
                onApply={handleApplyCoupon}
              />

              <OrderSummaryCard
                itemCount={itemCount}
                subtotal={subtotal}
                savings={savings}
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
