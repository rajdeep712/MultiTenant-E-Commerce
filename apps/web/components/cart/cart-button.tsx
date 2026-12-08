"use client";

import { ShoppingCart } from "lucide-react";

import { cn } from "@/lib/utils";
import { selectCartCount, useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";

export function CartButton({ className }: { className?: string }) {
  const count = useCartStore(selectCartCount);
  const status = useCartStore((s) => s.status);
  const openCart = useCartStore((s) => s.openCart);
  const authLoading = useAuthStore((s) => s.isLoading);
  const loading = authLoading || status === "loading";

  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Open cart${count > 0 ? ` (${count} item${count === 1 ? "" : "s"})` : ""}`}
      className={cn(
        "relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-foreground/5 hover:text-foreground",
        className,
      )}
    >
      <ShoppingCart className="h-5 w-5" />
      {loading ? (
        <span className="absolute -right-0.5 -top-0.5 h-[18px] w-[18px] animate-pulse rounded-full bg-foreground/20" />
      ) : count > 0 ? (
        <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-medium text-background">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </button>
  );
}
