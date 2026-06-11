import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface DashboardStore {
  sidebarCollapsed: boolean;
  sidebarMobileOpen: boolean;
  activeStore: string;
  theme: "light" | "system";
  accentColor: string;
  toggleSidebar: () => void;
  setSidebarMobileOpen: (open: boolean) => void;
  setActiveStore: (store: string) => void;
  setAccentColor: (color: string) => void;
}

export const useDashboard = create<DashboardStore>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      sidebarMobileOpen: false,
      activeStore: "my-store",
      theme: "light",
      accentColor: "#2dc088",
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarMobileOpen: (open) => set({ sidebarMobileOpen: open }),
      setActiveStore: (store) => set({ activeStore: store }),
      setAccentColor: (color) => set({ accentColor: color }),
    }),
    { name: "seller-dashboard-prefs" },
  ),
);
