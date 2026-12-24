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
  ProductSizeGuide,
} from "@/lib/marketplace-types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

const PAGE_LIMIT = 16;
const sizeGuideRequests = new Map<
  string,
  Promise<ProductSizeGuide | null>
>();

export function fetchProductSizeGuide(
  slug: string,
): Promise<ProductSizeGuide | null> {
  const existing = sizeGuideRequests.get(slug);
  if (existing) return existing;

  const request = api
    .get<ApiEnvelope<ProductSizeGuide>>(
      `/marketplace/products/${encodeURIComponent(slug)}/size-guide`,
    )
    .then((res) => res.data.data)
    .catch((err) => {
      sizeGuideRequests.delete(slug);
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) return null;
      throw err;
    });

  sizeGuideRequests.set(slug, request);
  void request.then((guide) => {
    if (!guide) sizeGuideRequests.delete(slug);
  });
  return request;
}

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
  category: string | null = null,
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
  const generationRef = useRef(0);

  const fetchPage = useCallback(
    async (cursor: string | null, categorySlug: string | null) => {
      const params: Record<string, string> = { limit: String(PAGE_LIMIT) };
      if (cursor) params.cursor = cursor;
      if (categorySlug) params.category = categorySlug;

      const res = await api.get<ApiEnvelope<MarketplaceProductsPage>>(
        "/marketplace/products",
        { params },
      );
      return res.data.data;
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;

    if (
      skipInitialFetchRef.current &&
      category === null &&
      reloadToken === 0
    ) {
      return () => {
        cancelled = true;
      };
    }

    skipInitialFetchRef.current = false;
    const generation = ++generationRef.current;
    inFlight.current = false;
    setLoadingMore(false);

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
        const data = await fetchPage(null, category);
        if (cancelled || generationRef.current !== generation) return;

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
        if (!cancelled && generationRef.current === generation) {
          setError("We couldn't load products right now. Please try again.");
        }
      } finally {
        if (!cancelled && generationRef.current === generation) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [category, fetchPage, reloadToken]);

  const loadMore = useCallback(async () => {
    if (inFlight.current || loading || refreshing || loadingMore) return;
    if (!hasMoreRef.current) return;

    const generation = generationRef.current;
    inFlight.current = true;
    setLoadingMore(true);
    try {
      let cursor: string | null = cursorRef.current;
      let more: boolean = hasMoreRef.current;
      let guard = 0;

      do {
        const data = await fetchPage(cursor, category);
        if (generationRef.current !== generation) return;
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
      if (generationRef.current === generation) {
        setError("We couldn't load more products right now. Please try again.");
      }
    } finally {
      if (generationRef.current === generation) {
        inFlight.current = false;
        setLoadingMore(false);
      }
    }
  }, [category, fetchPage, loading, refreshing, loadingMore]);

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

export function useProductSizeGuide(slug: string, enabled = true) {
  const [data, setData] = useState<ProductSizeGuide | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedSlugRef = useRef<string | null>(null);
  const activeSlugRef = useRef(slug);
  activeSlugRef.current = slug;

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<ApiEnvelope<ProductSizeGuide>>(
        `/marketplace/products/${encodeURIComponent(slug)}/size-guide`,
      );
      if (activeSlugRef.current !== slug) return;
      setData(res.data.data);
    } catch (err) {
      if (activeSlugRef.current !== slug) return;
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      setData(null);
      if (status === 404) {
        setNotFound(true);
      } else {
        setError("We couldn't load the size guide right now.");
      }
    } finally {
      if (activeSlugRef.current === slug) setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadedSlugRef.current = null;
    setData(null);
    setError(null);
    setNotFound(false);
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    if (!enabled || !slug || loadedSlugRef.current === slug) return;
    loadedSlugRef.current = slug;
    void load();
  }, [enabled, slug, load]);

  const reload = useCallback(() => {
    if (!slug) return;
    loadedSlugRef.current = slug;
    return load();
  }, [slug, load]);

  return { data, loading, error, notFound, reload };
}
