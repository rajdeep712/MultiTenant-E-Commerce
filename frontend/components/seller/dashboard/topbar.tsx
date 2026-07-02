"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Bell, ChevronRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

const BREADCRUMB_MAP: Record<string, string> = {
  "/seller/dashboard": "Dashboard",
  "/seller/dashboard/products": "Products",
  "/seller/dashboard/products/new": "New Product",
  "/seller/dashboard/orders": "Orders",
  "/seller/dashboard/customers": "Customers",
  "/seller/dashboard/inventory": "Inventory",
  "/seller/dashboard/storefront": "Storefront",
  "/seller/dashboard/analytics": "Analytics",
  "/seller/dashboard/marketing": "Marketing",
  "/seller/dashboard/reviews": "Reviews",
  "/seller/dashboard/payouts": "Payouts",
  "/seller/dashboard/shipping": "Shipping",
  "/seller/dashboard/messages": "Messages",
  "/seller/dashboard/reports": "Reports",
  "/seller/dashboard/settings": "Settings",
  "/seller/dashboard/support": "Support",
};

export function DashboardTopbar() {
  const pathname = usePathname();

  const pageTitle = BREADCRUMB_MAP[pathname] || "Dashboard";
  const isNested = pathname.split("/").length > 3;

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/95 backdrop-blur-md px-4 py-3 md:px-6">
      <div className="flex items-center gap-3">
        <SidebarTrigger className="lg:flex text-[#224c44]" />

        <nav className="hidden sm:flex items-center gap-1.5 text-xs text-[#6d9d87]">
          <Link href="/seller/dashboard" className="hover:text-[#224c44]">Seller</Link>
          <ChevronRight className="h-3 w-3" />
          {isNested && (
            <>
              <Link href={pathname.split("/").slice(0, 4).join("/")} className="hover:text-[#224c44]">
                {BREADCRUMB_MAP[pathname.split("/").slice(0, 4).join("/")] || ""}
              </Link>
              <ChevronRight className="h-3 w-3" />
            </>
          )}
          <span className="font-medium text-[#043b3b]">{pageTitle}</span>
        </nav>
        <h1 className="sm:hidden text-base font-semibold text-[#043b3b]">{pageTitle}</h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 rounded-full border border-border bg-[#f0f7f0] px-3 py-1.5">
          <Search className="h-3.5 w-3.5 text-[#6d9d87]" />
          <input placeholder="Search..." className="bg-transparent text-xs outline-none w-40 placeholder:text-[#6d9d87]" />
        </div>

        <button className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border transition hover:bg-[#f0f7f0]">
          <Bell className="h-4 w-4 text-[#224c44]" />
          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#2dc088] border-2 border-white" />
        </button>

      </div>
    </header>
  );
}
