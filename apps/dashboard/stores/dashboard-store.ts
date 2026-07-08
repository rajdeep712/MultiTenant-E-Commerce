import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface DashboardStore {
  activeStore: string;
  theme: "light" | "dark";
  setActiveStore: (store: string) => void;
  setTheme: (theme: "light" | "dark") => void;
}

export const useDashboard = create<DashboardStore>()(
  persist(
    (set) => ({
      activeStore: "my-store",
      theme: "dark",
      setActiveStore: (store) => set({ activeStore: store }),
      setTheme: (theme) => set({ theme }),
    }),
    { name: "seller-dashboard-prefs" },
  ),
);
