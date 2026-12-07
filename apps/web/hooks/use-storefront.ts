"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type {
  StorefrontData,
  StorefrontProductDetail,
  StorefrontProductList,
} from "@/lib/storefront-types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export function useStorefront(slug: string) {
  const [data, setData] = useState<StorefrontData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<ApiEnvelope<StorefrontData>>(
        `/marketplace/stores/${encodeURIComponent(slug)}`,
      );
      setData(res.data.data);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) {
        setNotFound(true);
      } else {
        setError("We couldn't load this store right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, notFound, error, reload: load };
}

export function useStoreProducts(slug: string) {
  const [data, setData] = useState<StorefrontProductList | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<ApiEnvelope<StorefrontProductList>>(
        `/marketplace/stores/${encodeURIComponent(slug)}/products`,
      );
      setData(res.data.data);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) {
        setNotFound(true);
      } else {
        setError("We couldn't load this store's products right now.");
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, notFound, error, reload: load };
}

export function useStoreProduct(slug: string, productSlug: string) {
  const [data, setData] = useState<StorefrontProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug || !productSlug) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<ApiEnvelope<StorefrontProductDetail>>(
        `/marketplace/stores/${encodeURIComponent(slug)}/products/${encodeURIComponent(productSlug)}`,
      );
      setData(res.data.data);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) {
        setNotFound(true);
      } else {
        setError("We couldn't load this product right now.");
      }
    } finally {
      setLoading(false);
    }
  }, [slug, productSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, notFound, error, reload: load };
}
