import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface DashboardStore {
  activeStore: string;
  theme: "light" | "dark";
  accentColor: string;
  setActiveStore: (store: string) => void;
  setAccentColor: (color: string) => void;
  setTheme: (theme: "light" | "dark") => void;
}

export const useDashboard = create<DashboardStore>()(
  persist(
    (set) => ({
      activeStore: "my-store",
      theme: "light",
      accentColor: "#2dc088",
      setActiveStore: (store) => set({ activeStore: store }),
      setAccentColor: (color) => set({ accentColor: color }),
      setTheme: (theme) => set({ theme }),
    }),
    { name: "seller-dashboard-prefs" },
  ),
);
