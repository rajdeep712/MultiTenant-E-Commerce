"use client";

import { create } from "zustand";

import { api } from "@/lib/api";
import type { CartLine } from "@/lib/cart-types";
import type { StorefrontStore } from "@/lib/storefront-types";

export type StoreCartStatus = "idle" | "loading" | "ready" | "error";

interface StoreCartPayload {
  store: StorefrontStore;
  items: CartLine[];
  count: number;
  subtotal: number;
}

interface StoreCartEnvelope {
  success: boolean;
  message: string;
  data: StoreCartPayload;
}

interface StoreCartState {
  storeId: string | null;
  store: StorefrontStore | null;
  items: CartLine[];
  status: StoreCartStatus;
  error: string | null;
  busy: Record<string, boolean>;
  clearing: boolean;
  load: (storeId: string, options?: { force?: boolean }) => Promise<void>;
  addItem: (
    storeId: string,
    variantId: string,
    quantity: number,
  ) => Promise<void>;
  updateQuantity: (
    storeId: string,
    variantId: string,
    quantity: number,
  ) => Promise<void>;
  removeItem: (storeId: string, variantId: string) => Promise<void>;
  clear: (storeId: string) => Promise<void>;
  reset: () => void;
}

const emptyState = {
  storeId: null,
  store: null,
  items: [] as CartLine[],
  status: "idle" as StoreCartStatus,
  error: null,
  busy: {},
  clearing: false,
};

export const useStoreCartStore = create<StoreCartState>((set, get) => {
  let loadToken = 0;

  const setBusy = (variantId: string, value: boolean) =>
    set((state) => ({ busy: { ...state.busy, [variantId]: value } }));

  const apply = (storeId: string, payload: StoreCartPayload) => {
    if (get().storeId !== storeId) return;
    set({
      store: payload.store,
      items: payload.items,
      status: "ready",
      error: null,
    });
  };

  return {
    ...emptyState,

    load: async (storeId, options) => {
      const state = get();
      if (
        !options?.force &&
        state.storeId === storeId &&
        state.status === "ready"
      ) {
        return;
      }

      const token = ++loadToken;
      set({
        storeId,
        status: "loading",
        error: null,
        items: state.storeId === storeId ? state.items : [],
        store: state.storeId === storeId ? state.store : null,
      });

      try {
        const res = await api.get<StoreCartEnvelope>(
          `/store-carts/${encodeURIComponent(storeId)}`,
        );
        if (token !== loadToken) return;
        if (res.data.success) apply(storeId, res.data.data);
      } catch {
        if (token !== loadToken) return;
        if (get().storeId === storeId) {
          set({
            status: "error",
            error: "We couldn't load this store's cart right now.",
          });
        }
      }
    },

    addItem: async (storeId, variantId, quantity) => {
      setBusy(variantId, true);
      try {
        const res = await api.post<StoreCartEnvelope>(
          `/store-carts/${encodeURIComponent(storeId)}/items`,
          { variantId, quantity },
        );
        if (res.data.success) apply(storeId, res.data.data);
      } finally {
        setBusy(variantId, false);
      }
    },

    updateQuantity: async (storeId, variantId, quantity) => {
      setBusy(variantId, true);
      try {
        const res = await api.patch<StoreCartEnvelope>(
          `/store-carts/${encodeURIComponent(storeId)}/items/${encodeURIComponent(variantId)}`,
          { quantity },
        );
        if (res.data.success) apply(storeId, res.data.data);
      } finally {
        setBusy(variantId, false);
      }
    },

    removeItem: async (storeId, variantId) => {
      setBusy(variantId, true);
      try {
        const res = await api.delete<StoreCartEnvelope>(
          `/store-carts/${encodeURIComponent(storeId)}/items/${encodeURIComponent(variantId)}`,
        );
        if (res.data.success) apply(storeId, res.data.data);
      } finally {
        setBusy(variantId, false);
      }
    },

    clear: async (storeId) => {
      set({ clearing: true });
      try {
        const res = await api.delete<StoreCartEnvelope>(
          `/store-carts/${encodeURIComponent(storeId)}`,
        );
        if (res.data.success) apply(storeId, res.data.data);
      } finally {
        set({ clearing: false });
      }
    },

    reset: () => {
      loadToken += 1;
      set({ ...emptyState });
    },
  };
});
