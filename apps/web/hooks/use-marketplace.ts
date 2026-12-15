"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { fetchMarketplaceGroupsByIds } from "@/lib/catalog-client";
import type {
  MarketplaceGroup,
  MarketplaceHome,
  MarketplaceProductDetail,
  MarketplaceProductsInitialData,
  MarketplaceProductsPage,
  MarketplaceProductsState,
} from "@/lib/marketplace-types";
import type { MarketplaceQuery } from "@/lib/marketplace-query";
import { matchesQuery, queryKey, sortGroups } from "@/lib/marketplace-query";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export function useMarketplaceProducts(
  query: MarketplaceQuery,
  initialData: MarketplaceProductsInitialData | null = null,
): MarketplaceProductsState {
  const [pool, setPool] = useState<MarketplaceGroup[]>(
    initialData?.groups ?? [],
  );
  const [total, setTotal] = useState(initialData?.total ?? 0);
  const [hasMore, setHasMore] = useState(initialData?.hasMore ?? true);
  const [loading, setLoading] = useState(!initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const cursorRef = useRef<string | null>(initialData?.nextCursor ?? null);
  const hasMoreRef = useRef(initialData?.hasMore ?? true);
  const inFlight = useRef(false);
  const seenRef = useRef<Set<string>>(
    new Set(initialData?.groups.map((group) => group.groupId) ?? []),
  );
  const initializedRef = useRef(Boolean(initialData));
  const initialConsumedRef = useRef(Boolean(initialData));
  const queryRef = useRef(query);
  queryRef.current = query;

  const key = queryKey(query);

  const fetchPage = useCallback(async (current: MarketplaceQuery, cursor: string | null) => {
    const params: Record<string, string> = { sort: current.sort };
    if (cursor) params.cursor = cursor;
    if (current.category) params.category = current.category;
    if (current.brands.length > 0) params.brands = current.brands.join(",");
    if (current.minPrice != null)
      params.minPrice = String(current.minPrice);
    if (current.maxPrice != null)
      params.maxPrice = String(current.maxPrice);
    if (current.rating != null) params.rating = String(current.rating);
    if (current.sale) params.sale = "true";
    if (current.verified) params.verified = "true";

    const res = await api.get<ApiEnvelope<MarketplaceProductsPage>>(
      "/marketplace/products",
      { params },
    );
    const data = res.data.data;
    const groups = await fetchMarketplaceGroupsByIds(data.groupIds);
    return { groups, ...data };
  }, []);

  const merge = useCallback((incoming: MarketplaceGroup[]): number => {
    const added = incoming.filter(
      (group) => !seenRef.current.has(group.groupId),
    );
    if (added.length > 0) {
      for (const group of added) seenRef.current.add(group.groupId);
      setPool((prev) => [...prev, ...added]);
    }
    return added.length;
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (initialConsumedRef.current) {
      initialConsumedRef.current = false;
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
        const data = await fetchPage(query, null);
        if (cancelled) return;
        if (!initializedRef.current) seenRef.current.clear();
        merge(data.groups);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reloadToken]);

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
        const data = await fetchPage(queryRef.current, cursor);
        cursor = data.nextCursor;
        more = data.hasMore;
        const added = merge(data.groups);
        guard += 1;
        if (added > 0 || !more) break;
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
  }, [fetchPage, merge, loading, refreshing, loadingMore]);

  const retry = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  const groups = useMemo(() => {
    if (loading && pool.length === 0) return pool;
    return sortGroups(pool.filter((group) => matchesQuery(group, query)), query.sort);
  }, [pool, loading, query]);

  return {
    groups,
    total,
    hasMore,
    loading: loading && pool.length === 0,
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

  const initialConsumedRef = useRef(Boolean(initialData));

  useEffect(() => {
    if (initialConsumedRef.current) {
      initialConsumedRef.current = false;
      return;
    }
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

  const initialConsumedRef = useRef(Boolean(initialData));

  useEffect(() => {
    if (initialConsumedRef.current) {
      initialConsumedRef.current = false;
      return;
    }
    void load();
  }, [load]);

  return { data, loading, notFound, error, reload: load };
}
