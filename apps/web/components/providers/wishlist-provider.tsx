"use client";

import { useEffect, useRef } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { useWishlistStore } from "@/stores/wishlist-store";

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const loadIds = useWishlistStore((state) => state.loadIds);
  const reset = useWishlistStore((state) => state.reset);
  const handledSessionRef = useRef<string | null>(null);
  const previousSessionRef = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading) return;

    const sessionKey = isAuthenticated
      ? `user:${userId ?? "unknown"}`
      : "guest";

    if (handledSessionRef.current === sessionKey) return;

    const previous = previousSessionRef.current;
    handledSessionRef.current = sessionKey;
    previousSessionRef.current = sessionKey;

    if (!isAuthenticated) {
      reset();
      return;
    }

    if (previous && previous !== sessionKey) {
      reset();
    }

    if (useWishlistStore.getState().status === "idle") {
      void loadIds();
    }
  }, [isAuthenticated, isLoading, loadIds, reset, userId]);

  return <>{children}</>;
}
