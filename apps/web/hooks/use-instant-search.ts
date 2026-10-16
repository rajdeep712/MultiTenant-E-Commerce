"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { MarketplaceSearchResults } from "@/lib/marketplace-types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

interface InstantSearchState {
  groups: MarketplaceSearchResults["groups"];
  stores: MarketplaceSearchResults["stores"];
  loading: boolean;
  error: string | null;
}

interface InstantSearchResult extends InstantSearchState {
  retry: () => void;
}

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_DELAY = 300;
const SEARCH_LIMIT = 6;

export function useDebouncedValue<T>(value: T, delay = DEBOUNCE_DELAY): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

export function useInstantSearch(term: string): InstantSearchResult {
  const debouncedTerm = useDebouncedValue(term.trim());
  const [state, setState] = useState<InstantSearchState>({
    groups: [],
    stores: [],
    loading: false,
    error: null,
  });
  const [nonce, setNonce] = useState(0);
  const requestIdRef = useRef(0);
  const activeRef = useRef(false);

  const trimmed = debouncedTerm.trim();

  useEffect(() => {
    if (trimmed.length < MIN_QUERY_LENGTH) {
      requestIdRef.current += 1;
      activeRef.current = false;
      setState({ groups: [], stores: [], loading: false, error: null });
      return;
    }

    const requestId = ++requestIdRef.current;
    activeRef.current = true;
    setState((prev) => ({ ...prev, loading: true, error: null }));

    const run = async () => {
      try {
        const res = await api.get<ApiEnvelope<MarketplaceSearchResults>>(
          "/marketplace/search",
          { params: { q: trimmed, limit: SEARCH_LIMIT } },
        );
        if (requestId !== requestIdRef.current) return;
        const data = res.data.data;
        setState({
          groups: data.groups,
          stores: data.stores,
          loading: false,
          error: null,
        });
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          error:
            err instanceof Error ? err.message : "Search failed. Try again.",
        }));
      }
    };

    void run();

    return () => {
      if (requestId === requestIdRef.current) requestIdRef.current += 1;
    };
  }, [trimmed, nonce]);

  return {
    groups: activeRef.current ? state.groups : [],
    stores: activeRef.current ? state.stores : [],
    loading: activeRef.current && state.loading,
    error: activeRef.current ? state.error : null,
    retry: () => setNonce((n) => n + 1),
  };
}