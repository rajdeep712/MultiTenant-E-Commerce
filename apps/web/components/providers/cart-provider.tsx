"use client";

import { useEffect, useRef } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { hasGuestCart, useCartStore } from "@/stores/cart-store";
import { CartSheet } from "@/components/cart/cart-sheet";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const isLoading = useAuthStore((s) => s.isLoading);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id ?? null);

  const hydrateGuest = useCartStore((s) => s.hydrateGuest);
  const mergeGuestIntoServer = useCartStore((s) => s.mergeGuestIntoServer);
  const loadCart = useCartStore((s) => s.loadCart);

  // Only initialize the cart once per auth identity so token refreshes
  // (which toggle isLoading) never clobber an already-loaded cart.
  const handledRef = useRef<string | null>(null);
  const sessionKey = isAuthenticated ? `user:${userId ?? "unknown"}` : "guest";

  useEffect(() => {
    if (isLoading) return;
    if (handledRef.current === sessionKey) return;
    handledRef.current = sessionKey;

    if (isAuthenticated) {
      if (hasGuestCart()) {
        // Merge the guest cart, which also loads the server cart.
        void mergeGuestIntoServer();
      } else if (!useCartStore.getState().serverLoaded) {
        // The auth response normally seeds the cart (badge resolves with the
        // navbar). This is the fallback for logins without a reload and for
        // the rare token-refresh race.
        void loadCart();
      }
    } else {
      hydrateGuest();
    }
  }, [
    isLoading,
    sessionKey,
    isAuthenticated,
    hydrateGuest,
    mergeGuestIntoServer,
    loadCart,
  ]);

  return (
    <>
      {children}
      <CartSheet />
    </>
  );
}