"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { api } from "@/lib/api";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, clearUser } = useAuthStore();

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/auth/me");

        const data = res.data.data;

        // Seed the cart from the auth response so the cart badge resolves at
        // the same time as the navbar (single request loads user + cart).
        // Must run before setUser so the cart is ready before isLoading flips.
        if (data && "cart" in data) {
          useCartStore.getState().seedFromServer(data.cart);
        }

        if (data && "wishlistIds" in data) {
          useWishlistStore.getState().seedFromServer(data.wishlistIds);
        }

        // The interceptor returns the /auth/refresh response directly for /auth/me
        // requests. The refresh response includes `refresh: true` as a marker
        // so we know the interceptor already called setUser — skip it here.
        if (!data?.refresh) {
          setUser({
            id: data.id,
            name: data.name,
            email: data.email,
            phone: data.phone ?? null,
            avatar: data.avatar ?? null,
            platformRole: data.platformRole,
            createdAt: data.createdAt,
            own_dashboard: data.own_dashboard ?? false,
            onboardingStatus: data.onboardingStatus ?? null,
          });
        }
      } catch {
        // The interceptor calls clearUser() before rejecting when the token
        // refresh fails. We call it here too as a safety net to guarantee
        // isLoading is always set to false (clearUser is idempotent).
        clearUser();
      }
    })();
  }, [setUser, clearUser]);

  return <>{children}</>;
}
