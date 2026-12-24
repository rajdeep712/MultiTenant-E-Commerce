"use client";

import { create } from "zustand";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import {
  cartCount,
  cartLineKey,
  cartSubtotal,
  normalizeSizeLabel,
  withSizeLabelQuery,
  type AddCartItemInput,
  type CartApiResponse,
  type CartLine,
  type CartSnapshot,
  type MergeCartItem,
} from "@/lib/cart-types";

const GUEST_KEY = "marketly.cart.v1";

export type CartStatus = "idle" | "loading" | "ready";

const readLocal = (): CartLine[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartLine[]) : [];
  } catch {
    return [];
  }
};

const writeLocal = (items: CartLine[]): void => {
  if (typeof window === "undefined") return;
  try {
    if (items.length > 0) {
      window.localStorage.setItem(GUEST_KEY, JSON.stringify(items));
    } else {
      window.localStorage.removeItem(GUEST_KEY);
    }
  } catch {
    // Ignore quota / privacy-mode failures.
  }
};

const isAuthenticated = (): boolean =>
  useAuthStore.getState().isAuthenticated;

const clamp = (value: number, max: number): number =>
  Math.max(1, Math.min(value, max > 0 ? max : value));

/** True when a guest (signed-out) cart exists in localStorage. */
export const hasGuestCart = (): boolean => readLocal().length > 0;

interface CartState {
  items: CartLine[];
  isOpen: boolean;
  /** Lifecycle of the *initial* cart fetch. Drives the first-open skeleton. */
  status: CartStatus;
  /** True once the server cart has been loaded for the current session. */
  serverLoaded: boolean;
  /** Per variant+size in-flight flags for add / quantity / remove. */
  busy: Record<string, boolean>;
  /** True while the whole cart is being cleared. */
  clearing: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  hydrateGuest: () => void;
  /** Seed the cart from an auth response (e.g. `/auth/me` includes `cart`). */
  seedFromServer: (cart?: CartSnapshot | null) => void;
  loadCart: () => Promise<void>;
  addItem: (input: AddCartItemInput) => Promise<void>;
  updateQuantity: (
    variantId: string,
    sizeLabel: string | null | undefined,
    quantity: number,
  ) => Promise<void>;
  removeItem: (
    variantId: string,
    sizeLabel?: string | null,
  ) => Promise<void>;
  clear: () => Promise<void>;
  mergeGuestIntoServer: () => Promise<void>;
}

export const useCartStore = create<CartState>((set, get) => {
  const setBusy = (lineKey: string, value: boolean) =>
    set((state) => ({ busy: { ...state.busy, [lineKey]: value } }));

  return {
    items: [],
    isOpen: false,
    status: "idle",
    serverLoaded: false,
    busy: {},
    clearing: false,

    openCart: () => {
      set({ isOpen: true });
      if (get().status === "idle") {
        void get().loadCart();
      }
    },
    closeCart: () => set({ isOpen: false }),
    toggleCart: () => {
      const next = !get().isOpen;
      set({ isOpen: next });
      if (next && get().status === "idle") {
        void get().loadCart();
      }
    },

    hydrateGuest: () =>
      set({ items: readLocal(), status: "ready", serverLoaded: false }),

    seedFromServer: (cart) =>
      set({
        items: cart?.items ?? [],
        status: "ready",
        serverLoaded: true,
      }),

    loadCart: async () => {
      if (!isAuthenticated()) {
        set({ items: readLocal(), status: "ready", serverLoaded: false });
        return;
      }

      set({ status: "loading" });
      try {
        const res = await api.get<CartApiResponse>("/cart");
        if (res.data.success) {
          set({
            items: res.data.data.items,
            status: "ready",
            serverLoaded: true,
          });
          return;
        }
        set({ status: "ready" });
      } catch {
        set({ status: "ready" });
      }
    },

    addItem: async (input) => {
      const quantity = Math.max(1, Math.floor(input.quantity ?? 1));
      const sizeLabel = normalizeSizeLabel(input.sizeLabel);
      const lineKey = cartLineKey(input.variantId, sizeLabel);

      if (isAuthenticated()) {
        setBusy(lineKey, true);
        try {
          const res = await api.post<CartApiResponse>("/cart/items", {
            variantId: input.variantId,
            sizeLabel: sizeLabel || undefined,
            quantity,
          });
          if (res.data.success) {
            set({
              items: res.data.data.items,
              status: "ready",
              serverLoaded: true,
            });
          }
        } finally {
          setBusy(lineKey, false);
        }
        return;
      }

      const maxQuantity = input.maxQuantity > 0 ? input.maxQuantity : quantity;
      const line: CartLine = {
        ...input,
        sizeLabel: sizeLabel || null,
        quantity: Math.min(quantity, maxQuantity),
      };

      set((state) => {
        const existing = state.items.find(
          (entry) => cartLineKey(entry.variantId, entry.sizeLabel) === lineKey,
        );
        const items = existing
          ? state.items.map((entry) =>
              cartLineKey(entry.variantId, entry.sizeLabel) === lineKey
                ? { ...entry, quantity: clamp(entry.quantity + quantity, entry.maxQuantity) }
                : entry,
            )
          : [...state.items, line];
        writeLocal(items);
        return { items, status: "ready" };
      });
    },

    updateQuantity: async (variantId, sizeLabel, quantity) => {
      const normalizedSize = normalizeSizeLabel(sizeLabel);
      const lineKey = cartLineKey(variantId, normalizedSize);
      if (isAuthenticated()) {
        setBusy(lineKey, true);
        try {
          const res = await api.patch<CartApiResponse>(
            withSizeLabelQuery(
              `/cart/items/${encodeURIComponent(variantId)}`,
              normalizedSize,
            ),
            { quantity },
          );
          if (res.data.success) {
            set({
              items: res.data.data.items,
              status: "ready",
              serverLoaded: true,
            });
          }
        } finally {
          setBusy(lineKey, false);
        }
        return;
      }

      set((state) => {
        const items =
          quantity <= 0
            ? state.items.filter(
                (entry) =>
                  cartLineKey(entry.variantId, entry.sizeLabel) !== lineKey,
              )
            : state.items.map((entry) =>
                cartLineKey(entry.variantId, entry.sizeLabel) === lineKey
                  ? { ...entry, quantity: clamp(quantity, entry.maxQuantity) }
                  : entry,
              );
        writeLocal(items);
        return { items, status: "ready" };
      });
    },

    removeItem: async (variantId, sizeLabel) => {
      const normalizedSize = normalizeSizeLabel(sizeLabel);
      const lineKey = cartLineKey(variantId, normalizedSize);
      if (isAuthenticated()) {
        setBusy(lineKey, true);
        try {
          const res = await api.delete<CartApiResponse>(
            withSizeLabelQuery(
              `/cart/items/${encodeURIComponent(variantId)}`,
              normalizedSize,
            ),
          );
          if (res.data.success) {
            set({
              items: res.data.data.items,
              status: "ready",
              serverLoaded: true,
            });
          }
        } finally {
          setBusy(lineKey, false);
        }
        return;
      }

      set((state) => {
        const items = state.items.filter(
          (entry) => cartLineKey(entry.variantId, entry.sizeLabel) !== lineKey,
        );
        writeLocal(items);
        return { items, status: "ready" };
      });
    },

    clear: async () => {
      if (isAuthenticated()) {
        set({ clearing: true });
        try {
          const res = await api.delete<CartApiResponse>("/cart");
          if (res.data.success) {
            set({
              items: res.data.data.items,
              status: "ready",
              serverLoaded: true,
            });
          }
        } finally {
          set({ clearing: false });
        }
        return;
      }

      writeLocal([]);
      set({ items: [], status: "ready" });
    },

    mergeGuestIntoServer: async () => {
      const local = readLocal();
      if (local.length === 0) return;

      const items: MergeCartItem[] = local.map((i) => ({
        variantId: i.variantId,
        sizeLabel: i.sizeLabel ?? null,
        quantity: i.quantity,
      }));

      set({ status: "loading" });
      try {
        const res = await api.post<CartApiResponse>("/cart/merge", { items });
        if (res.data.success) {
          writeLocal([]);
          set({
            items: res.data.data.items,
            status: "ready",
            serverLoaded: true,
          });
          return;
        }
      } catch {
        // Fall through to a plain fetch so the cart still loads.
      }

      try {
        const res = await api.get<CartApiResponse>("/cart");
        if (res.data.success) {
          writeLocal([]);
          set({
            items: res.data.data.items,
            status: "ready",
            serverLoaded: true,
          });
          return;
        }
      } catch {
        // ignore
      }
      set({ status: "ready" });
    },
  };
});

export const selectCartCount = (state: CartState): number => cartCount(state.items);
export const selectCartSubtotal = (state: CartState): number =>
  cartSubtotal(state.items);