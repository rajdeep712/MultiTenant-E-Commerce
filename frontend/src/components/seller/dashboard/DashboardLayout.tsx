import { Outlet } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Store } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import DashboardSidebar from "./DashboardSidebar";
import DashboardTopbar from "./DashboardTopbar";
import { useDashboard } from "@/stores/dashboard";
import { Link, useLocation } from "react-router-dom";

export default function DashboardLayout() {
  const { sidebarMobileOpen, setSidebarMobileOpen } = useDashboard();
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <DashboardSidebar />

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden"
          >
            <div className="absolute inset-0 bg-black/30" onClick={() => setSidebarMobileOpen(false)} />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative w-[260px] h-full bg-card shadow-xl flex flex-col"
            >
              <div className="flex items-center justify-between px-4 py-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#043b3b] text-[#2dc088]">
                    <Store className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold text-[#043b3b]">Marketly</span>
                </div>
                <button onClick={() => setSidebarMobileOpen(false)}>
                  <X className="h-5 w-5 text-[#6d9d87]" />
                </button>
              </div>
              {/* Reuse sidebar nav inline for mobile */}
              <ScrollArea className="flex-1 px-3">
                <MobileNav onClose={() => setSidebarMobileOpen(false)} />
              </ScrollArea>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardTopbar />
        <ScrollArea className="flex-1">
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="p-4 md:p-6"
          >
            <Outlet />
          </motion.main>
        </ScrollArea>
      </div>
    </div>
  );
}

function MobileNav({ onClose }: { onClose: () => void }) {
  const { pathname } = useLocation();
  const items = [
    { path: "/seller/dashboard", label: "Dashboard" },
    { path: "/seller/products", label: "Products" },
    { path: "/seller/orders", label: "Orders" },
    { path: "/seller/customers", label: "Customers" },
    { path: "/seller/inventory", label: "Inventory" },
    { path: "/seller/analytics", label: "Analytics" },
    { path: "/seller/marketing", label: "Marketing" },
    { path: "/seller/payouts", label: "Payouts" },
    { path: "/seller/settings", label: "Settings" },
  ];

  return (
    <div className="space-y-0.5 py-2">
      {items.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          onClick={onClose}
          className={`block rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
            pathname.startsWith(item.path)
              ? "bg-[#043b3b] text-white"
              : "text-[#224c44] hover:bg-[#f0f7f0]"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
