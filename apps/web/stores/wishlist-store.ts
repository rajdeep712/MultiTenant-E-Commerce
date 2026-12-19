"use client";

import { create } from "zustand";
import { api } from "@/lib/api";
import type { WishlistIdsResponse } from "@/lib/wishlist-types";

export type WishlistStatus = "idle" | "loading" | "ready" | "error";

interface WishlistState {
  ids: string[];
  status: WishlistStatus;
  busy: Record<string, boolean>;
  seedFromServer: (ids: unknown) => void;
  loadIds: () => Promise<void>;
  reset: () => void;
  toggle: (productGroupId: string) => Promise<boolean>;
}

let loadToken = 0;

const sanitizeIds = (ids: unknown): string[] => {
  if (!Array.isArray(ids)) return [];
  return [
    ...new Set(
      ids.filter(
        (id): id is string => typeof id === "string" && id.trim().length > 0,
      ),
    ),
  ];
};

export const useWishlistStore = create<WishlistState>((set, get) => ({
  ids: [],
  status: "idle",
  busy: {},

  seedFromServer: (ids) => {
    if (!Array.isArray(ids)) return;
    loadToken += 1;
    set({ ids: sanitizeIds(ids), status: "ready", busy: {} });
  },

  loadIds: async () => {
    const token = ++loadToken;
    set({ status: "loading" });

    try {
      const res = await api.get<{ success: boolean; data: WishlistIdsResponse }>(
        "/wishlist/ids",
      );
      if (token !== loadToken) return;

      const serverIds = sanitizeIds(res.data?.data?.productGroupIds);
      set((state) => ({
        ids: [...new Set([...serverIds, ...state.ids])],
        status: "ready",
      }));
    } catch {
      if (token === loadToken) set({ status: "error" });
    }
  },

  reset: () => {
    loadToken += 1;
    set({ ids: [], status: "idle", busy: {} });
  },

  toggle: async (productGroupId) => {
    const id = productGroupId.trim();
    if (!id) throw new Error("Product id is required.");

    if (get().busy[id]) return get().ids.includes(id);

    const wasWishlisted = get().ids.includes(id);
    set((state) => ({
      ids: wasWishlisted
        ? state.ids.filter((item) => item !== id)
        : [id, ...state.ids],
      busy: { ...state.busy, [id]: true },
    }));

    try {
      if (wasWishlisted) {
        await api.delete(`/wishlist/items/${encodeURIComponent(id)}`);
      } else {
        await api.post("/wishlist/items", { productGroupId: id });
      }
      return !wasWishlisted;
    } catch (error) {
      set((state) => ({
        ids: wasWishlisted
          ? state.ids.includes(id)
            ? state.ids
            : [id, ...state.ids]
          : state.ids.filter((item) => item !== id),
      }));
      throw error;
    } finally {
      set((state) => {
        if (!state.busy[id]) return state;
        const nextBusy = { ...state.busy };
        delete nextBusy[id];
        return { busy: nextBusy };
      });
    }
  },
}));
