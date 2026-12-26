"use client";

import { useCallback } from "react";
import useSWR from "swr";
import { useDashboard } from "@/stores/dashboard-store";
import {
  dashboardKey,
  fetchDashboard,
  isGlobalDashboardPath,
} from "@/lib/dashboard-cache";

export function useWidget<T>(path: string) {
  const activeStore = useDashboard((state) => state.activeStore);
  const isGlobal = isGlobalDashboardPath(path);
  const key = dashboardKey(activeStore, path);
  const storeId = isGlobal ? null : activeStore;

  const { data, error, isLoading, mutate } = useSWR<T>(key, () =>
    fetchDashboard<T>(path, { storeId }),
  );

  const retry = useCallback(() => {
    void mutate();
  }, [mutate]);

  return {
    data: data ?? null,
    loading: !key || isLoading,
    error: Boolean(error),
    retry,
  };
}
