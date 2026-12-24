"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ChevronRight, Sun, Moon } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { NotificationsMenu } from "@/components/seller/dashboard/notifications-menu";
import { UploadProgressBar } from "@/components/seller/dashboard/upload-progress-bar";
import { useDashboard } from "@/stores/dashboard-store";

const BREADCRUMB_MAP: Record<string, string> = {
  "/": "Dashboard",
  "/products": "Products",
  "/products/new": "New Product",
  "/orders": "Orders",
  "/customers": "Customers",
  "/inventory": "Inventory",
  "/storefront": "Storefront",
  "/analytics": "Analytics",
  "/marketing": "Marketing",
  "/marketing/coupons": "Coupons",
  "/marketing/discounts": "Discounts",
  "/marketing/announcements": "Announcements",
  "/reviews": "Reviews",
  "/settlements": "Settlements",
  "/payouts": "Payouts",
  "/shipping": "Shipping",
  "/messages": "Messages",
  "/reports": "Reports",
  "/settings": "Settings",
  "/support": "Support",
};

export function DashboardTopbar() {
  const pathname = usePathname();
  const { theme, setTheme } = useDashboard();

  const segments = pathname.split("/").filter(Boolean);
  const pageTitle = BREADCRUMB_MAP[pathname] || "Dashboard";
  const parentPath = segments.length > 1 ? `/${segments[0]}` : null;
  const parentTitle = parentPath ? BREADCRUMB_MAP[parentPath] : null;

  return (
    <header className="relative sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/95 backdrop-blur-md px-4 py-3 md:px-6">
      <div className="flex items-center gap-3">
        <SidebarTrigger className="lg:flex text-foreground" />

        <nav className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Dashboard</Link>
          <ChevronRight className="h-3 w-3" />
          {parentPath && parentTitle && (
            <>
              <Link href={parentPath} className="hover:text-foreground">
                {parentTitle}
              </Link>
              <ChevronRight className="h-3 w-3" />
            </>
          )}
          <span className="font-medium text-foreground">{pageTitle}</span>
        </nav>
        <h1 className="sm:hidden text-base font-semibold text-foreground">{pageTitle}</h1>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-border transition hover:bg-muted"
        >
          {theme === "light" ? (
            <Moon className="h-4 w-4 text-foreground" />
          ) : (
            <Sun className="h-4 w-4 text-foreground" />
          )}
        </button>

        <div className="hidden md:flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1.5">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input placeholder="Search..." className="bg-transparent text-xs outline-none w-40 text-foreground placeholder:text-muted-foreground" />
        </div>

        <NotificationsMenu />

      </div>
      <UploadProgressBar />
    </header>
  );
}
