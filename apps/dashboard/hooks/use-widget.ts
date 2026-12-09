"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";

interface WidgetState<T> {
  data: T | null;
  loading: boolean;
  error: boolean;
}

/**
 * Fetches a single dashboard widget endpoint with its own isolated
 * loading/error state, so one failed request never affects the others.
 */
export function useWidget<T>(path: string) {
  const [state, setState] = useState<WidgetState<T>>({
    data: null,
    loading: true,
    error: false,
  });
  const [reloadKey, setReloadKey] = useState(0);
  const activeStore = useDashboard((state) => state.activeStore);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    setState({ data: null, loading: true, error: false });

    api
      .get(path)
      .then((res) => {
        if (!active) return;
        setState({ data: res.data.data as T, loading: false, error: false });
      })
      .catch(() => {
        if (!active) return;
        setState({ data: null, loading: false, error: true });
      });

    return () => {
      active = false;
    };
  }, [path, reloadKey, activeStore]);

  return { ...state, retry };
}
