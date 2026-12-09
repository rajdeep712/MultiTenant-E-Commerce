"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { ALLOWED_PAGE_SIZES } from "@/lib/pagination";
import { useDashboard } from "@/stores/dashboard-store";
import type { CustomersPage } from "@/lib/dashboard-types";

export { ALLOWED_PAGE_SIZES };

/**
 * Page-based customers pagination with an in-memory cache keyed by
 * `${search}:${limit}:${page}`. A page is fetched only once; revisiting a
 * previously loaded page renders instantly (until the whole page is refreshed).
 */
export function usePaginatedCustomers(search: string) {
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(10);
  const [cache, setCache] = useState<Record<string, CustomersPage>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const activeStore = useDashboard((state) => state.activeStore);

  const cacheRef = useRef(cache);
  cacheRef.current = cache;

  const key = `${activeStore}:${search}:${limit}:${page}`;
  const current = cache[key] ?? null;

  useEffect(() => {
    if (cacheRef.current[key]) return;

    let active = true;
    setLoading(true);
    setError(false);

    api
      .get("/dashboard/customers", {
        params: {
          page,
          limit,
          ...(search ? { search } : {}),
        },
      })
      .then((res) => {
        setCache((prev) => ({ ...prev, [key]: res.data.data as CustomersPage }));
        if (active) setLoading(false);
      })
      .catch(() => {
        if (active) {
          setError(true);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [key, page, limit, search, reloadKey, activeStore]);

  const setLimit = useCallback((next: number) => {
    setLimitState(ALLOWED_PAGE_SIZES.includes(next) ? next : 10);
    setPage(1);
  }, []);

  const goToPage = useCallback(
    (next: number) => setPage((prev) => Math.max(next, 1)),
    [],
  );

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  /** Drop all cached pages and refetch the current one (after a mutation). */
  const refresh = useCallback(() => {
    setCache({});
    setReloadKey((key) => key + 1);
  }, []);

  return {
    page,
    limit,
    current,
    loading: loading && !current,
    error: error && !current,
    total: current?.total ?? 0,
    totalPages: current?.totalPages ?? 0,
    setLimit,
    setPage: goToPage,
    retry,
    refresh,
  };
}
