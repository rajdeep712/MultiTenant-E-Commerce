import { Link, useLocation } from "react-router-dom";
import { Search, Bell, Menu, ChevronRight } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useDashboard } from "@/stores/dashboard";

const BREADCRUMB_MAP: Record<string, string> = {
  "/seller/dashboard": "Dashboard",
  "/seller/products": "Products",
  "/seller/products/new": "New Product",
  "/seller/orders": "Orders",
  "/seller/customers": "Customers",
  "/seller/inventory": "Inventory",
  "/seller/storefront": "Storefront",
  "/seller/analytics": "Analytics",
  "/seller/marketing": "Marketing",
  "/seller/reviews": "Reviews",
  "/seller/payouts": "Payouts",
  "/seller/shipping": "Shipping",
  "/seller/messages": "Messages",
  "/seller/reports": "Reports",
  "/seller/settings": "Settings",
  "/seller/support": "Support",
};

export default function DashboardTopbar() {
  const { pathname } = useLocation();
  const { setSidebarMobileOpen } = useDashboard();

  const pageTitle = BREADCRUMB_MAP[pathname] || "Dashboard";
  const isNested = pathname.split("/").length > 3;

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/95 backdrop-blur-md px-4 py-3 md:px-6">
      <div className="flex items-center gap-3">
        <button onClick={() => setSidebarMobileOpen(true)} className="lg:hidden text-[#224c44]">
          <Menu className="h-5 w-5" />
        </button>

        {/* Breadcrumb */}
        <nav className="hidden sm:flex items-center gap-1.5 text-xs text-[#6d9d87]">
          <Link to="/seller/dashboard" className="hover:text-[#224c44]">Seller</Link>
          <ChevronRight className="h-3 w-3" />
          {isNested && (
            <>
              <Link to={pathname.split("/").slice(0, 3).join("/")} className="hover:text-[#224c44]">
                {BREADCRUMB_MAP[pathname.split("/").slice(0, 3).join("/")] || ""}
              </Link>
              <ChevronRight className="h-3 w-3" />
            </>
          )}
          <span className="font-medium text-[#043b3b]">{pageTitle}</span>
        </nav>
        <h1 className="sm:hidden text-base font-semibold text-[#043b3b]">{pageTitle}</h1>
      </div>

      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="hidden md:flex items-center gap-2 rounded-full border border-border bg-[#f0f7f0] px-3 py-1.5">
          <Search className="h-3.5 w-3.5 text-[#6d9d87]" />
          <input placeholder="Search..." className="bg-transparent text-xs outline-none w-40 placeholder:text-[#6d9d87]" />
        </div>

        {/* Notifications */}
        <button className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border transition hover:bg-[#f0f7f0]">
          <Bell className="h-4 w-4 text-[#224c44]" />
          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#2dc088] border-2 border-white" />
        </button>

        <Separator orientation="vertical" className="h-6 hidden md:block" />

        {/* Profile */}
        <div className="flex items-center gap-2 cursor-pointer">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-[10px] font-semibold bg-[#ccfbc3] text-[#043b3b]">JD</AvatarFallback>
          </Avatar>
          <div className="hidden md:block">
            <p className="text-xs font-medium text-[#043b3b]">Jane Doe</p>
            <p className="text-[10px] text-[#6d9d87]">Owner</p>
          </div>
        </div>
      </div>
    </header>
  );
}
