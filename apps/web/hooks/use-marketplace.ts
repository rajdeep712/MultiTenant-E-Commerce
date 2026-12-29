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

export type MarketplaceProductsController = MarketplaceProductsState & {
  category: string | null;
  setCategory: (category: string | null) => void;
  onProductNavigate: () => void;
};

const PAGE_LIMIT = 16;
const HISTORY_ENTRY_KEY = "__marketlyMarketplaceEntry";
const FEED_STATE_KEY_PREFIX = "marketly:marketplace:feed:";
const SCROLL_STATE_KEY_PREFIX = "marketly:marketplace:scroll:";
const FEED_STATE_VERSION = 1;

interface PersistedMarketplaceFeed {
  version: number;
  groups: MarketplaceGroup[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
  category: string | null;
}

const getOrCreateMarketplaceEntryKey = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    const state = (window.history.state ?? {}) as Record<string, unknown>;
    const existing = state[HISTORY_ENTRY_KEY];
    if (typeof existing === "string" && existing) return existing;
    const entryKey = `${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 10)}`;
    window.history.replaceState(
      { ...state, [HISTORY_ENTRY_KEY]: entryKey },
      document.title,
    );
    return entryKey;
  } catch {
    return null;
  }
};

const readPersistedMarketplaceFeed = (
  entryKey: string,
): PersistedMarketplaceFeed | null => {
  try {
    const raw = window.sessionStorage.getItem(
      `${FEED_STATE_KEY_PREFIX}${entryKey}`,
    );
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const feed = value as Partial<PersistedMarketplaceFeed>;
    const valid =
      feed.version === FEED_STATE_VERSION &&
      Array.isArray(feed.groups) &&
      feed.groups.every(
        (group) =>
          Boolean(group) &&
          typeof group === "object" &&
          typeof (group as { groupId?: unknown }).groupId === "string",
      ) &&
      typeof feed.total === "number" &&
      typeof feed.hasMore === "boolean" &&
      (feed.nextCursor === null || typeof feed.nextCursor === "string") &&
      (feed.category === null || typeof feed.category === "string");
    return valid ? (feed as PersistedMarketplaceFeed) : null;
  } catch {
    return null;
  }
};

const writePersistedMarketplaceFeed = (
  entryKey: string,
  feed: PersistedMarketplaceFeed,
) => {
  try {
    window.sessionStorage.setItem(
      `${FEED_STATE_KEY_PREFIX}${entryKey}`,
      JSON.stringify(feed),
    );
  } catch {
    return;
  }
};

const readPersistedMarketplaceScroll = (entryKey: string): number => {
  try {
    const raw = window.sessionStorage.getItem(
      `${SCROLL_STATE_KEY_PREFIX}${entryKey}`,
    );
    if (!raw) return 0;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
};

const writePersistedMarketplaceScroll = (
  entryKey: string,
  scrollY: number,
) => {
  try {
    window.sessionStorage.setItem(
      `${SCROLL_STATE_KEY_PREFIX}${entryKey}`,
      String(Math.max(0, Math.round(scrollY))),
    );
  } catch {
    return;
  }
};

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
): MarketplaceProductsController {
  const seed = isValidInitialData(initialData) ? initialData : null;
  const [category, setCategoryState] = useState<string | null>(null);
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
  const [ready, setReady] = useState(false);
  const [persistRevision, setPersistRevision] = useState(0);

  const cursorRef = useRef<string | null>(seed?.nextCursor ?? null);
  const hasMoreRef = useRef(seed?.hasMore ?? true);
  const inFlight = useRef(false);
  const seenRef = useRef<Set<string>>(
    new Set(seed?.groups.map((group) => group.groupId) ?? []),
  );
  const initializedRef = useRef(Boolean(seed));
  const skipInitialFetchRef = useRef(Boolean(seed));
  const generationRef = useRef(0);
  const entryKeyRef = useRef<string | null>(null);
  const snapshotCategoryRef = useRef<string | null>(null);
  const skipFetchForRestoreRef = useRef(false);
  const restoredCategoryRef = useRef<string | null>(null);
  const pendingScrollRef = useRef(0);
  const scrollRestoreDoneRef = useRef(false);
  const ignoreScrollPersistRef = useRef(false);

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
    const entryKey = getOrCreateMarketplaceEntryKey();
    entryKeyRef.current = entryKey;
    const persisted = entryKey
      ? readPersistedMarketplaceFeed(entryKey)
      : null;

    if (persisted) {
      seenRef.current = new Set(
        persisted.groups.map((group) => group.groupId),
      );
      initializedRef.current = true;
      cursorRef.current = persisted.nextCursor;
      hasMoreRef.current = persisted.hasMore;
      skipInitialFetchRef.current = true;
      skipFetchForRestoreRef.current = true;
      restoredCategoryRef.current = persisted.category;
      snapshotCategoryRef.current = persisted.category;
      pendingScrollRef.current = entryKey
        ? readPersistedMarketplaceScroll(entryKey)
        : 0;
      setGroups(persisted.groups);
      setTotal(persisted.total);
      setHasMore(persisted.hasMore);
      setCategoryState(persisted.category);
      setLoading(false);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (skipFetchForRestoreRef.current) {
      if (category !== restoredCategoryRef.current) {
        return () => {
          cancelled = true;
        };
      }
      skipFetchForRestoreRef.current = false;
      return () => {
        cancelled = true;
      };
    }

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
        snapshotCategoryRef.current = category;
        cursorRef.current = data.nextCursor;
        hasMoreRef.current = data.hasMore;
        setHasMore(data.hasMore);
        setTotal(data.total);
        setPersistRevision((value) => value + 1);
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

  useEffect(() => {
    if (!ready || loading || refreshing || loadingMore) return;
    const entryKey = entryKeyRef.current;
    if (!entryKey || category !== snapshotCategoryRef.current) return;
    writePersistedMarketplaceFeed(entryKey, {
      version: FEED_STATE_VERSION,
      groups,
      nextCursor: cursorRef.current,
      hasMore: hasMoreRef.current,
      total,
      category,
    });
  }, [
    ready,
    loading,
    refreshing,
    loadingMore,
    groups,
    total,
    hasMore,
    category,
    persistRevision,
  ]);

  useEffect(() => {
    if (!ready || scrollRestoreDoneRef.current) return;
    const target = pendingScrollRef.current;
    if (target <= 0) {
      scrollRestoreDoneRef.current = true;
      return;
    }

    let cancelled = false;
    let frame = 0;
    let timer = 0;
    let attempts = 0;

    const apply = () => {
      if (cancelled) return;
      window.scrollTo(0, target);
      attempts += 1;
      if (attempts < 3) {
        timer = window.setTimeout(apply, 80);
      } else {
        scrollRestoreDoneRef.current = true;
      }
    };

    frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(() => {
        timer = window.setTimeout(apply, 0);
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const handlePageHide = () => {
      const entryKey = entryKeyRef.current;
      if (!entryKey || ignoreScrollPersistRef.current) return;
      writePersistedMarketplaceScroll(entryKey, window.scrollY);
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => window.removeEventListener("pagehide", handlePageHide);
  }, [ready]);

  const setCategory = useCallback((nextCategory: string | null) => {
    ignoreScrollPersistRef.current = false;
    setCategoryState(nextCategory);
  }, []);

  const onProductNavigate = useCallback(() => {
    const entryKey = entryKeyRef.current;
    if (!entryKey) return;
    ignoreScrollPersistRef.current = true;
    writePersistedMarketplaceScroll(entryKey, window.scrollY);
  }, []);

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
      setPersistRevision((value) => value + 1);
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
    category,
    setCategory,
    onProductNavigate,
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
