"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { fetchStorefrontProductsByIds } from "@/lib/catalog-client";
import type {
  StorefrontData,
  StorefrontProductDetail,
  StorefrontProductIds,
  StorefrontProductList,
  StorefrontStore,
} from "@/lib/storefront-types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export function useStorefront(
  slug: string,
  initialData: StorefrontData | null = null,
) {
  const [data, setData] = useState<StorefrontData | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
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

  const initialConsumedRef = useRef(Boolean(initialData));

  useEffect(() => {
    if (initialConsumedRef.current) {
      initialConsumedRef.current = false;
      return;
    }
    void load();
  }, [load]);

  return { data, loading, notFound, error, reload: load };
}

export function useStoreById(storeId: string | null | undefined) {
  const [store, setStore] = useState<StorefrontStore | null>(null);
  const [loading, setLoading] = useState(Boolean(storeId));
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!storeId) {
      setStore(null);
      setLoading(false);
      setNotFound(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<ApiEnvelope<{ store: StorefrontStore }>>(
        `/marketplace/stores/by-id/${encodeURIComponent(storeId)}`,
      );
      setStore(res.data.data.store);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) {
        setNotFound(true);
      } else {
        setError("We couldn't load this store right now.");
      }
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { store, loading, notFound, error, reload: load };
}

export function useStoreProducts(
  slug: string,
  initialData: StorefrontProductList | null = null,
) {
  const [data, setData] = useState<StorefrontProductList | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<ApiEnvelope<StorefrontProductIds>>(
        `/marketplace/stores/${encodeURIComponent(slug)}/products`,
      );
      const list = res.data.data;
      const products = await fetchStorefrontProductsByIds(
        slug,
        list.productIds,
      );
      setData({ store: list.store, products });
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

  const initialConsumedRef = useRef(Boolean(initialData));

  useEffect(() => {
    if (initialConsumedRef.current) {
      initialConsumedRef.current = false;
      return;
    }
    void load();
  }, [load]);

  return { data, loading, notFound, error, reload: load };
}

export function useStoreProduct(
  slug: string,
  productSlug: string,
  initialData: StorefrontProductDetail | null = null,
) {
  const [data, setData] = useState<StorefrontProductDetail | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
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

  const initialConsumedRef = useRef(Boolean(initialData));

  useEffect(() => {
    if (initialConsumedRef.current) {
      initialConsumedRef.current = false;
      return;
    }
    void load();
  }, [load]);

  return { data, loading, notFound, error, reload: load };
}
