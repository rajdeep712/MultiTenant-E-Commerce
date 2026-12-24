"use client";

import { useState } from "react";
import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Check,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/format";
import {
  selectCartCount,
  selectCartSubtotal,
  useCartStore,
} from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import { cartLineKey, type CartLine } from "@/lib/cart-types";

const FREE_SHIPPING_THRESHOLD = 499;

export function CartSheet() {
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const items = useCartStore((s) => s.items);
  const status = useCartStore((s) => s.status);
  const count = useCartStore(selectCartCount);
  const subtotal = useCartStore(selectCartSubtotal);
  const clearing = useCartStore((s) => s.clearing);
  const clear = useCartStore((s) => s.clear);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const checkoutHref = isAuthenticated
    ? "/checkout"
    : "/login?redirect_url=%2Fcheckout&reason=checkout";

  const loading = status === "loading" && items.length === 0;
  const showItems = !loading && items.length > 0;

  const savings = items.reduce(
    (total, line) =>
      line.variant.actualPrice > line.variant.sellingPrice
        ? total +
          (line.variant.actualPrice - line.variant.sellingPrice) *
            line.quantity
        : total,
    0,
  );

  return (
    <>
      <DialogPrimitive.Root
        open={isOpen}
      onOpenChange={(open) => (open ? undefined : closeCart())}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          data-lenis-prevent
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        />
        <DialogPrimitive.Content
          data-lenis-prevent
          className={cn(
            "fixed z-[60] flex flex-col bg-background shadow-2xl outline-none",
            "transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[80dvh] max-md:rounded-t-3xl max-md:border-t max-md:border-foreground/10",
            "max-md:data-[state=closed]:slide-out-to-bottom max-md:data-[state=open]:slide-in-from-bottom",
            "md:inset-y-0 md:right-0 md:h-full md:w-[420px] md:border-l md:border-foreground/10",
            "md:data-[state=closed]:slide-out-to-right md:data-[state=open]:slide-in-from-right",
          )}
        >
          {/* Mobile grab handle */}
          <div className="md:hidden flex justify-center pt-2.5">
            <span className="h-1 w-10 rounded-full bg-foreground/15" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-foreground/10">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-foreground/[0.06] flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <DialogPrimitive.Title className="text-base font-display">
                  Your cart
                </DialogPrimitive.Title>
                <p className="text-[11px] text-muted-foreground">
                  {count === 0
                    ? "No items yet"
                    : `${count} item${count > 1 ? "s" : ""}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {showItems && (
                <button
                  type="button"
                  onClick={() => setClearConfirmOpen(true)}
                  disabled={clearing}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground px-2.5 py-1.5 rounded-full disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {clearing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Clear
                </button>
              )}
              <DialogPrimitive.Close
                className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors"
                aria-label="Close cart"
              >
                <X className="w-4 h-4" />
              </DialogPrimitive.Close>
            </div>
          </div>

          <DialogPrimitive.Description className="sr-only">
            Review the items in your cart and adjust quantities.
          </DialogPrimitive.Description>

          {/* Body */}
          {loading ? (
            <CartSkeleton />
          ) : items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8 text-center">
              <div className="w-16 h-16 rounded-full bg-foreground/[0.05] flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Your cart is empty</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[220px]">
                  Browse the marketplace and add products you love.
                </p>
              </div>
              <Button
                asChild
                size="sm"
                className="rounded-full mt-1"
                onClick={closeCart}
              >
                <Link href="/marketplace">Browse marketplace</Link>
              </Button>
            </div>
          ) : (
            <div
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2"
            >
              {items.map((line) => (
                <CartRow
                  key={cartLineKey(line.variantId, line.sizeLabel)}
                  line={line}
                  onNavigate={closeCart}
                />
              ))}
            </div>
          )}

          {/* Footer */}
          {showItems && (
            <div className="border-t border-foreground/10 px-5 pt-4 pb-5 space-y-4 bg-foreground/[0.015]">
              {/* Free shipping progress */}
              <FreeShipping subtotal={subtotal} />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-display text-lg">
                    {formatINR(subtotal)}
                  </span>
                </div>
                {savings > 0 && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">You save</span>
                    <span className="text-emerald-600 font-medium">
                      {formatINR(savings)}
                    </span>
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Shipping &amp; taxes calculated at checkout.
                </p>
              </div>

              <div className="space-y-2">
                <Button
                  asChild
                  className="w-full h-11 rounded-full text-sm"
                >
                  <Link href={checkoutHref} onClick={closeCart}>
                    Checkout
                  </Link>
                </Button>
                <DialogPrimitive.Close asChild>
                  <button
                    type="button"
                    className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
                  >
                    Continue shopping
                  </button>
                </DialogPrimitive.Close>
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>

    <AlertDialog open={clearConfirmOpen} onOpenChange={setClearConfirmOpen}>
      <AlertDialogContent overlayClassName="z-[70]" className="z-[70]">
        <AlertDialogHeader>
          <AlertDialogTitle>Clear your cart?</AlertDialogTitle>
          <AlertDialogDescription>
            This will remove all {count} item{count === 1 ? "" : "s"} from your
            cart. This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={clearing}
            className="cursor-pointer disabled:cursor-not-allowed"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              void clear()
                .catch(() => toast.error("Could not clear your cart."))
                .finally(() => setClearConfirmOpen(false));
            }}
            disabled={clearing}
            className="cursor-pointer bg-destructive text-white hover:bg-destructive/90 disabled:cursor-not-allowed"
          >
            {clearing && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {clearing ? "Clearing..." : "Clear cart"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}

function FreeShipping({ subtotal }: { subtotal: number }) {
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const qualified = remaining === 0;

  return (
    <div className="rounded-xl border border-foreground/10 bg-background px-3.5 py-3">
      <div className="flex items-center gap-2 text-xs">
        {qualified ? (
          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        ) : (
          <Truck className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        )}
        <span className={qualified ? "text-emerald-600" : "text-muted-foreground"}>
          {qualified
            ? "You've unlocked free delivery!"
            : `Add ${formatINR(remaining)} more for free delivery`}
        </span>
      </div>
      <div className="mt-2.5 h-1.5 rounded-full bg-foreground/10 overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            qualified ? "bg-emerald-500" : "bg-foreground",
          )}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="flex-1 overflow-hidden px-4 py-2">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex gap-3.5 py-4">
          <Skeleton className="w-20 h-20 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-2.5 py-0.5">
            <Skeleton className="h-3.5 w-4/5 rounded-full" />
            <Skeleton className="h-3 w-1/2 rounded-full" />
            <div className="flex items-center justify-between pt-2">
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-4 w-14 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CartRow({
  line,
  onNavigate,
}: {
  line: CartLine;
  onNavigate: () => void;
}) {
  const lineKey = cartLineKey(line.variantId, line.sizeLabel);
  const busy = useCartStore((s) => s.busy[lineKey] ?? false);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const unavailable = line.variantStatus === "OUT_OF_STOCK";
  const atMax = line.quantity >= line.maxQuantity;
  const discounted = line.variant.actualPrice > line.variant.sellingPrice;

  return (
    <div
      className={cn(
        "group/row flex gap-3.5 py-4 border-b border-foreground/5 last:border-b-0 transition-opacity",
        busy && "opacity-70",
      )}
    >
      <Link
        href={`/products/${line.group.slug}`}
        onClick={onNavigate}
        className="relative w-20 h-20 rounded-2xl overflow-hidden border border-foreground/10 bg-foreground/[0.03] shrink-0"
      >
        {line.variant.image ? (
          <img
            src={line.variant.image}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center font-display text-2xl text-foreground/15">
            {line.group.title.charAt(0)}
          </span>
        )}
      </Link>

      <div className="flex flex-col min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/products/${line.group.slug}`}
              onClick={onNavigate}
              className="text-sm font-medium leading-snug line-clamp-2 hover:opacity-80 transition-opacity"
            >
              {line.group.title}
            </Link>
            <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {line.group.storeName}
              {line.variant.variantValue
                ? ` · ${line.variant.variantValue}`
                : ""}
              {line.sizeLabel ? ` · Size: ${line.sizeLabel}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              void removeItem(line.variantId, line.sizeLabel)
            }
            disabled={busy}
            className="w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors shrink-0 disabled:opacity-50"
            aria-label={`Remove ${line.group.title}`}
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {unavailable && (
          <p className="text-[11px] text-red-600 mt-1">Out of stock</p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-2.5">
          <div className="flex items-center border border-foreground/15 rounded-full bg-background">
            <button
              type="button"
              onClick={() =>
                void updateQuantity(
                  line.variantId,
                  line.sizeLabel,
                  line.quantity - 1,
                )
              }
              disabled={busy}
              className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="w-7 text-center text-xs tabular-nums">
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" />
              ) : (
                line.quantity
              )}
            </span>
            <button
              type="button"
              onClick={() =>
                void updateQuantity(
                  line.variantId,
                  line.sizeLabel,
                  line.quantity + 1,
                )
              }
              disabled={busy || unavailable || atMax}
              className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
              aria-label="Increase quantity"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <div className="text-right leading-tight">
            <span className="text-sm font-display">
              {formatINR(line.variant.sellingPrice * line.quantity)}
            </span>
            <div className="flex items-center justify-end gap-1.5">
              {line.quantity > 1 && (
                <span className="text-[10px] text-muted-foreground">
                  {formatINR(line.variant.sellingPrice)} each
                </span>
              )}
              {discounted && (
                <span className="text-[10px] text-muted-foreground line-through">
                  {formatINR(line.variant.actualPrice * line.quantity)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}