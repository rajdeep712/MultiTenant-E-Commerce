"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import type { MarketplaceCategoryNavigation } from "@/lib/marketplace-types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export function useMarketplaceCategories(
  initialData: MarketplaceCategoryNavigation | null = null,
) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const [data, setData] = useState<MarketplaceCategoryNavigation | null>(
    initialData,
  );
  const [loading, setLoading] = useState(!initialData);
  const loadedAudienceRef = useRef<MarketplaceCategoryNavigation["audience"] | null>(
    initialData?.audience ?? null,
  );

  useEffect(() => {
    if (isLoading) return;

    const audience = isAuthenticated ? "authenticated" : "guest";
    if (loadedAudienceRef.current === audience) return;

    let cancelled = false;
    setLoading(true);

    api
      .get<ApiEnvelope<MarketplaceCategoryNavigation>>(
        "/marketplace/categories",
      )
      .then((response) => {
        if (cancelled) return;
        const next = response.data.data;
        loadedAudienceRef.current = next.audience;
        setData(next);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isLoading]);

  return { data, loading };
}
