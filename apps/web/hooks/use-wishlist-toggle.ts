"use client";

import { useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth-store";
import { useWishlistStore } from "@/stores/wishlist-store";

type ToggleEvent = {
  preventDefault?: () => void;
  stopPropagation?: () => void;
};

export function useWishlistToggle(productGroupId?: string | null) {
  const router = useRouter();
  const pathname = usePathname();
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isWishlisted = useWishlistStore((state) =>
    productGroupId ? state.ids.includes(productGroupId) : false,
  );
  const isBusy = useWishlistStore((state) =>
    productGroupId ? Boolean(state.busy[productGroupId]) : false,
  );
  const wishlistStatus = useWishlistStore((state) => state.status);
  const toggle = useWishlistStore((state) => state.toggle);

  const toggleWishlist = useCallback(
    async (event?: ToggleEvent) => {
      event?.preventDefault?.();
      event?.stopPropagation?.();

      if (!productGroupId || isLoading) return;

      if (!isAuthenticated) {
        const search =
          typeof window !== "undefined" ? window.location.search : "";
        const redirect = `${pathname}${search}`;
        router.push(
          `/login?redirect_url=${encodeURIComponent(redirect)}&reason=wishlist`,
        );
        return;
      }

      if (wishlistStatus === "loading" || isBusy) return;

      try {
        await toggle(productGroupId);
      } catch {
        toast.error("Couldn't update your wishlist. Please try again.");
      }
    },
    [
      isAuthenticated,
      isBusy,
      isLoading,
      pathname,
      productGroupId,
      router,
      toggle,
      wishlistStatus,
    ],
  );

  return { isWishlisted, isBusy, toggleWishlist };
}
