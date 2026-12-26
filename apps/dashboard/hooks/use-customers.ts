"use client";

import { useCallback, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { ALLOWED_PAGE_SIZES } from "@/lib/pagination";
import { useDashboard } from "@/stores/dashboard-store";
import {
  dashboardStoreKey,
  dashboardStorePathMatcher,
  fetchDashboard,
  type DashboardParams,
} from "@/lib/dashboard-cache";
import type { CustomersPage } from "@/lib/dashboard-types";

export { ALLOWED_PAGE_SIZES };

export function usePaginatedCustomers(search: string) {
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(10);
  const activeStore = useDashboard((state) => state.activeStore);
  const { mutate: globalMutate } = useSWRConfig();

  const params: DashboardParams = {
    page,
    limit,
    ...(search ? { search } : {}),
  };
  const key = activeStore
    ? dashboardStoreKey(activeStore, "/dashboard/customers", params)
    : null;

  const { data, error, isLoading, mutate } = useSWR<CustomersPage>(key, () =>
    fetchDashboard<CustomersPage>("/dashboard/customers", {
      storeId: activeStore,
      params,
    }),
  );

  const current = data ?? null;

  const setLimit = useCallback((next: number) => {
    setLimitState(ALLOWED_PAGE_SIZES.includes(next) ? next : 10);
    setPage(1);
  }, []);

  const goToPage = useCallback(
    (next: number) => setPage((prev) => Math.max(next, 1)),
    [],
  );

  const retry = useCallback(() => {
    if (key) void mutate();
  }, [key, mutate]);

  const refresh = useCallback(async () => {
    if (!activeStore) return;

    const matches = dashboardStorePathMatcher(
      activeStore,
      "/dashboard/customers",
    );
    const clearing = globalMutate(
      (cacheKey) => typeof cacheKey === "string" && matches(cacheKey),
      undefined,
      { revalidate: false },
    );
    const refreshing = mutate();
    await Promise.allSettled([clearing, refreshing]);
  }, [activeStore, globalMutate, mutate]);

  return {
    page,
    limit,
    current,
    loading: !key || isLoading,
    error: Boolean(error) && !current,
    total: current?.total ?? 0,
    totalPages: current?.totalPages ?? 0,
    setLimit,
    setPage: goToPage,
    retry,
    refresh,
  };
}
