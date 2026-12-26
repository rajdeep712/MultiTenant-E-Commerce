"use client";

import { useCallback, useEffect, useState } from "react";
import useSWR from "swr";
import { ALLOWED_PAGE_SIZES } from "@/lib/pagination";
import { useDashboard } from "@/stores/dashboard-store";
import {
  dashboardStoreKey,
  fetchDashboard,
} from "@/lib/dashboard-cache";
import { orderListParams } from "@/lib/order-cache";
import type { OrdersPage } from "@/lib/dashboard-types";

export { ALLOWED_PAGE_SIZES };

export function usePaginatedOrders(status: string, customerId?: string) {
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(10);
  const activeStore = useDashboard((state) => state.activeStore);

  const params = orderListParams({
    page,
    limit,
    status,
    customerId,
  });
  const key = activeStore
    ? dashboardStoreKey(activeStore, "/dashboard/orders", params)
    : null;

  const { data, error, isLoading, mutate } = useSWR<OrdersPage>(key, () =>
    fetchDashboard<OrdersPage>("/dashboard/orders", {
      storeId: activeStore,
      params,
    }),
  );

  const current = data ?? null;

  useEffect(() => {
    if (!data) return;
    const lastPage = Math.max(1, data.totalPages);
    if (page > lastPage) {
      setPage(lastPage);
    }
  }, [data, page]);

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
  };
}
