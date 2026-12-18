"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type {
  MarketplaceGroup,
  MarketplaceHome,
  MarketplaceProductDetail,
  MarketplaceProductsInitialData,
  MarketplaceProductsPage,
  MarketplaceProductsState,
} from "@/lib/marketplace-types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

const PAGE_LIMIT = 16;

const isValidInitialData = (
  value: MarketplaceProductsInitialData | null | undefined,
): value is MarketplaceProductsInitialData =>
  Boolean(
    value &&
      Array.isArray(value.groups) &&
      typeof value.total === "number" &&
      typeof value.hasMore === "boolean" &&
      (value.nextCursor === null || typeof value.nextCursor === "string"),
  );

export function useMarketplaceProducts(
  initialData: MarketplaceProductsInitialData | null = null,
): MarketplaceProductsState {
  const seed = isValidInitialData(initialData) ? initialData : null;
  const [groups, setGroups] = useState<MarketplaceGroup[]>(
    seed?.groups ?? [],
  );
  const [total, setTotal] = useState(seed?.total ?? 0);
  const [hasMore, setHasMore] = useState(seed?.hasMore ?? true);
  const [loading, setLoading] = useState(!seed);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const cursorRef = useRef<string | null>(seed?.nextCursor ?? null);
  const hasMoreRef = useRef(seed?.hasMore ?? true);
  const inFlight = useRef(false);
  const seenRef = useRef<Set<string>>(
    new Set(seed?.groups.map((group) => group.groupId) ?? []),
  );
  const initializedRef = useRef(Boolean(seed));
  const skipInitialFetchRef = useRef(Boolean(seed));

  const fetchPage = useCallback(async (cursor: string | null) => {
    const params: Record<string, string> = { limit: String(PAGE_LIMIT) };
    if (cursor) params.cursor = cursor;

    const res = await api.get<ApiEnvelope<MarketplaceProductsPage>>(
      "/marketplace/products",
      { params },
    );
    return res.data.data;
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (skipInitialFetchRef.current && reloadToken === 0) {
      return () => {
        cancelled = true;
      };
    }

    const run = async () => {
      if (initializedRef.current) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      cursorRef.current = null;
      hasMoreRef.current = true;

      try {
        const data = await fetchPage(null);
        if (cancelled) return;

        seenRef.current = new Set(
          data.groups.map((group) => group.groupId),
        );
        setGroups(data.groups);
        initializedRef.current = true;
        cursorRef.current = data.nextCursor;
        hasMoreRef.current = data.hasMore;
        setHasMore(data.hasMore);
        setTotal(data.total);
      } catch {
        if (!cancelled) {
          setError("We couldn't load products right now. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [fetchPage, reloadToken]);

  const loadMore = useCallback(async () => {
    if (inFlight.current || loading || refreshing || loadingMore) return;
    if (!hasMoreRef.current) return;

    inFlight.current = true;
    setLoadingMore(true);
    try {
      let cursor: string | null = cursorRef.current;
      let more: boolean = hasMoreRef.current;
      let guard = 0;

      do {
        const data = await fetchPage(cursor);
        cursor = data.nextCursor;
        more = data.hasMore;
        const added = data.groups.filter(
          (group) => !seenRef.current.has(group.groupId),
        );
        if (added.length > 0) {
          for (const group of added) seenRef.current.add(group.groupId);
          setGroups((prev) => [...prev, ...added]);
        }
        guard += 1;
        if (added.length > 0 || !more) break;
      } while (guard < 6);

      cursorRef.current = cursor;
      hasMoreRef.current = more;
      setHasMore(more);
      setError(null);
    } catch {
      setError("We couldn't load more products right now. Please try again.");
    } finally {
      inFlight.current = false;
      setLoadingMore(false);
    }
  }, [fetchPage, loading, refreshing, loadingMore]);

  const retry = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  return {
    groups,
    total,
    hasMore,
    loading: loading && groups.length === 0,
    refreshing,
    loadingMore,
    error,
    loadMore,
    retry,
  };
}

export function useMarketplaceHome(initialData: MarketplaceHome | null = null) {
  const [data, setData] = useState<MarketplaceHome | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<ApiEnvelope<MarketplaceHome>>(
        "/marketplace/home",
      );
      setData(res.data.data);
    } catch {
      setError("We couldn't load the marketplace highlights.");
    } finally {
      setLoading(false);
    }
  }, []);

  const hasInitialDataRef = useRef(Boolean(initialData));

  useEffect(() => {
    if (hasInitialDataRef.current) return;
    void load();
  }, [load]);

  return { data, loading, error, reload: load };
}

export function useMarketplaceProduct(
  slug: string,
  initialData: MarketplaceProductDetail | null = null,
) {
  const [data, setData] = useState<MarketplaceProductDetail | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<ApiEnvelope<MarketplaceProductDetail>>(
        `/marketplace/products/${encodeURIComponent(slug)}`,
      );
      setData(res.data.data);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) {
        setNotFound(true);
      } else {
        setError("We couldn't load this product right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  const hasInitialDataRef = useRef(Boolean(initialData));

  useEffect(() => {
    if (hasInitialDataRef.current) return;
    void load();
  }, [load]);

  return { data, loading, notFound, error, reload: load };
}
