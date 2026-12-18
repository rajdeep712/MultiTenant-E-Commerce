"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";

import { api } from "@/lib/api";
import type {
  MarketplaceGroup,
  MarketplaceProductsState,
} from "@/lib/marketplace-types";
import {
  SEARCH_QUERY_EVENT,
  parseSearchState,
  searchStateToApiParams,
  serializeSearchState,
} from "@/lib/search-query";
import type { SearchResponse, SearchState } from "@/lib/search-types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

interface SearchPayload {
  key: string;
  response: SearchResponse;
}

const EMPTY_PAGES: SearchResponse[] = [];

const fetchSearchPage = async (
  state: SearchState,
  cursor: string | null = null,
): Promise<SearchResponse> => {
  const res = await api.get<ApiEnvelope<SearchResponse>>(
    "/marketplace/search-results",
    { params: searchStateToApiParams(state, cursor) },
  );
  return res.data.data;
};

const toErrorMessage = (error: unknown): string => {
  if (error && typeof error === "object" && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (response?.data?.message) return response.data.message;
  }
  return "We couldn't load search results right now. Please try again.";
};

export interface SearchResultsState extends MarketplaceProductsState {
  state: SearchState;
  response: SearchResponse | null;
  facets: SearchResponse["facets"] | null;
  updateState: (patch: Partial<SearchState>) => void;
}

export function useSearchResults(
  initialState: SearchState,
  initialData: SearchResponse | null,
): SearchResultsState {
  const initialStateKey = serializeSearchState(initialState);
  const initialKey = initialStateKey;
  const initialPayload = useMemo<SearchPayload | null>(
    () => (initialData ? { key: initialKey, response: initialData } : null),
    [initialData, initialKey],
  );

  const [state, setState] = useState<SearchState>(initialState);
  const [seedPayload, setSeedPayload] = useState<SearchPayload | null>(
    initialPayload,
  );
  const [shownPayload, setShownPayload] = useState<SearchPayload | null>(
    initialPayload,
  );
  const [extraPages, setExtraPages] = useState<{
    key: string;
    pages: SearchResponse[];
  }>({ key: "", pages: [] });
  const [loadingMoreKey, setLoadingMoreKey] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const inFlightKeyRef = useRef<string | null>(null);

  const key = serializeSearchState(state);
  const keyRef = useRef(key);
  keyRef.current = key;
  const stateRef = useRef(state);
  stateRef.current = state;
  const initialStateRef = useRef(initialState);
  initialStateRef.current = initialState;

  useEffect(() => {
    if (!initialPayload) return;
    setSeedPayload(initialPayload);
    setShownPayload((prev) =>
      prev?.key === initialPayload.key &&
      prev.response === initialPayload.response
        ? prev
        : initialPayload,
    );
  }, [initialPayload]);

  useEffect(() => {
    const nextState = initialStateRef.current;
    setState((prev) =>
      serializeSearchState(prev) === initialStateKey ? prev : nextState,
    );
    setExtraPages((prev) =>
      prev.key === "" && prev.pages.length === 0
        ? prev
        : { key: "", pages: [] },
    );
    setLoadMoreError(null);
    setLoadingMoreKey(null);
    inFlightKeyRef.current = null;
  }, [initialStateKey]);

  useEffect(() => {
    const syncFromLocation = () => {
      if (window.location.pathname !== "/search") return;
      const nextState = parseSearchState(
        new URLSearchParams(window.location.search),
      );
      setState((prev) =>
        serializeSearchState(prev) === serializeSearchState(nextState)
          ? prev
          : nextState,
      );
    };

    window.addEventListener("popstate", syncFromLocation);
    window.addEventListener(SEARCH_QUERY_EVENT, syncFromLocation);
    return () => {
      window.removeEventListener("popstate", syncFromLocation);
      window.removeEventListener(SEARCH_QUERY_EVENT, syncFromLocation);
    };
  }, []);

  const {
    data: swrData,
    error: swrError,
    mutate,
  } = useSWR<SearchPayload>(
    ["marketplace-search-results", key],
    async () => ({
      key,
      response: await fetchSearchPage(state),
    }),
    {
      keepPreviousData: true,
      revalidateOnFocus: false,
    },
  );

  const freshPayload =
    swrData?.key === key
      ? swrData
      : seedPayload?.key === key
        ? seedPayload
        : null;
  const activeResponse = freshPayload?.response ?? null;
  const displayPayload = freshPayload ?? shownPayload;
  const displayResponse = displayPayload?.response ?? null;
  const displayKey = displayPayload?.key ?? "";
  const displayExtras =
    displayKey && extraPages.key === displayKey ? extraPages.pages : EMPTY_PAGES;
  const activeExtras = extraPages.key === key ? extraPages.pages : EMPTY_PAGES;

  useEffect(() => {
    if (!freshPayload) return;
    setShownPayload((prev) =>
      prev?.key === freshPayload.key &&
      prev.response === freshPayload.response
        ? prev
        : freshPayload,
    );
  }, [freshPayload]);

  useEffect(() => {
    const qs = serializeSearchState(state);
    const basePath = window.location.pathname || "/search";
    const next = qs ? `${basePath}?${qs}` : basePath;
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== next) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [state]);

  const groups = useMemo<MarketplaceGroup[]>(() => {
    if (!displayResponse) return [];
    const seen = new Set<string>();
    const merged: MarketplaceGroup[] = [];
    for (const page of [displayResponse, ...displayExtras]) {
      for (const group of page.groups) {
        if (seen.has(group.groupId)) continue;
        seen.add(group.groupId);
        merged.push(group);
      }
    }
    return merged;
  }, [displayResponse, displayExtras]);

  const activeLastPage =
    activeExtras.length > 0
      ? activeExtras[activeExtras.length - 1]
      : activeResponse;
  const hasMore = Boolean(
    freshPayload && activeLastPage?.hasMore && activeLastPage.nextCursor,
  );
  const loadingMore = loadingMoreKey === key;
  const loading = !displayPayload && !swrError;
  const refreshing = Boolean(shownPayload && !freshPayload && !swrError);
  const error = swrError
    ? toErrorMessage(swrError)
    : loadMoreError?.key === key
      ? loadMoreError.message
      : null;

  const updateState = useCallback((patch: Partial<SearchState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const loadMore = useCallback(async () => {
    if (inFlightKeyRef.current === key) return;
    if (loading || refreshing || loadingMore || !freshPayload) return;
    if (!activeLastPage?.hasMore || !activeLastPage.nextCursor) return;

    inFlightKeyRef.current = key;
    const requestKey = key;
    const cursor = activeLastPage.nextCursor;
    const requestState = stateRef.current;
    setLoadingMoreKey(requestKey);
    setLoadMoreError(null);

    try {
      const nextPage = await fetchSearchPage(requestState, cursor);
      if (keyRef.current !== requestKey) return;
      setExtraPages((prev) => {
        const base = prev.key === requestKey ? prev.pages : [];
        return { key: requestKey, pages: [...base, nextPage] };
      });
    } catch (err) {
      if (keyRef.current !== requestKey) return;
      setLoadMoreError({ key: requestKey, message: toErrorMessage(err) });
    } finally {
      if (inFlightKeyRef.current === requestKey) {
        inFlightKeyRef.current = null;
      }
      setLoadingMoreKey((prev) => (prev === requestKey ? null : prev));
    }
  }, [
    activeLastPage,
    freshPayload,
    key,
    loading,
    loadingMore,
    refreshing,
  ]);

  const retry = useCallback(() => {
    if (loadMoreError?.key === key) {
      void loadMore();
      return;
    }
    void mutate();
  }, [key, loadMore, loadMoreError, mutate]);

  return {
    state,
    response: activeResponse,
    facets: activeResponse?.facets ?? displayResponse?.facets ?? null,
    groups,
    total: displayResponse?.total ?? 0,
    hasMore,
    loading,
    refreshing,
    loadingMore,
    error,
    loadMore,
    retry,
    updateState,
  };
}
