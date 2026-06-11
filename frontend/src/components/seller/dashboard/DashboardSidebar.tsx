import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Package, ClipboardList, Users, BarChart3, Store,
  Palette, Wallet, Settings, MessageSquare, Truck, Star, Tag,
  FileText, HelpCircle, ChevronLeft, ChevronRight, ShieldCheck,
  Box, ChevronsUpDown, BadgeCheck, Crown,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useDashboard } from "@/stores/dashboard";

const NAV_SECTIONS = [
  {
    label: "Main",
    items: [
      { icon: LayoutDashboard, label: "Dashboard", path: "/seller/dashboard" },
      { icon: Package, label: "Products", path: "/seller/products" },
      { icon: ClipboardList, label: "Orders", path: "/seller/orders", badge: "3" },
      { icon: Users, label: "Customers", path: "/seller/customers" },
      { icon: Box, label: "Inventory", path: "/seller/inventory" },
    ],
  },
  {
    label: "Store",
    items: [
      { icon: Palette, label: "Storefront", path: "/seller/storefront" },
      { icon: BarChart3, label: "Analytics", path: "/seller/analytics" },
      { icon: Tag, label: "Marketing", path: "/seller/marketing" },
      { icon: Star, label: "Reviews", path: "/seller/reviews" },
    ],
  },
  {
    label: "Finance",
    items: [
      { icon: Wallet, label: "Payouts", path: "/seller/payouts" },
      { icon: Truck, label: "Shipping", path: "/seller/shipping" },
    ],
  },
  {
    label: "More",
    items: [
      { icon: MessageSquare, label: "Messages", path: "/seller/messages", badge: "5" },
      { icon: FileText, label: "Reports", path: "/seller/reports" },
      { icon: Settings, label: "Settings", path: "/seller/settings" },
      { icon: HelpCircle, label: "Support", path: "/seller/support" },
    ],
  },
];

export default function DashboardSidebar() {
  const { pathname } = useLocation();
  const { sidebarCollapsed, toggleSidebar } = useDashboard();

  return (
    <TooltipProvider delayDuration={0}>
      <motion.aside
        animate={{ width: sidebarCollapsed ? 72 : 260 }}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        className="hidden lg:flex flex-col border-r border-border bg-card h-screen sticky top-0 overflow-hidden"
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 min-h-[60px]">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#043b3b] text-[#2dc088]">
            <Store className="h-4 w-4" />
          </div>
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-w-0">
                <p className="text-sm font-semibold text-[#043b3b] truncate">Marketly</p>
                <p className="text-[10px] text-[#6d9d87]">Seller Panel</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Separator />

        {/* Store switcher */}
        <div className="px-3 py-2">
          <button className={`flex w-full items-center gap-2 rounded-xl border border-border px-3 py-2 transition hover:bg-[#f0f7f0] ${sidebarCollapsed ? "justify-center" : ""}`}>
            <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[#ccfbc3] text-[#043b3b]">
              <Store className="h-3 w-3" />
            </div>
            {!sidebarCollapsed && (
              <>
                <span className="flex-1 text-left text-xs font-medium text-[#224c44] truncate">My Store</span>
                <ChevronsUpDown className="h-3 w-3 text-[#6d9d87]" />
              </>
            )}
          </button>
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 px-3 py-1">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="mb-3">
              {!sidebarCollapsed && (
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6d9d87]">
                  {section.label}
                </p>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = pathname === item.path || pathname.startsWith(item.path + "/");
                  const content = (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all ${
                        isActive
                          ? "bg-[#043b3b] text-white shadow-sm"
                          : "text-[#224c44] hover:bg-[#f0f7f0]"
                      } ${sidebarCollapsed ? "justify-center px-2" : ""}`}
                    >
                      <item.icon className="h-4 w-4 flex-shrink-0" />
                      {!sidebarCollapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.badge && (
                            <Badge variant="secondary" className="h-4 px-1.5 text-[9px] bg-[#ccfbc3] text-[#043b3b]">
                              {item.badge}
                            </Badge>
                          )}
                        </>
                      )}
                    </Link>
                  );

                  return sidebarCollapsed ? (
                    <Tooltip key={item.path}>
                      <TooltipTrigger asChild>{content}</TooltipTrigger>
                      <TooltipContent side="right" className="text-xs">{item.label}</TooltipContent>
                    </Tooltip>
                  ) : (
                    <div key={item.path}>{content}</div>
                  );
                })}
              </div>
            </div>
          ))}
        </ScrollArea>

        <Separator />

        {/* Bottom section */}
        <div className="p-3 space-y-2">
          {/* Verification badge */}
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2 rounded-xl bg-[#ccfbc3]/30 px-3 py-2">
              <BadgeCheck className="h-4 w-4 text-[#2dc088]" />
              <span className="text-[10px] font-medium text-[#224c44]">Verified Seller</span>
            </div>
          )}

          {/* Collapse toggle */}
          <button
            onClick={toggleSidebar}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-xs text-[#6d9d87] transition hover:bg-[#f0f7f0]"
          >
            {sidebarCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <><ChevronLeft className="h-3.5 w-3.5" /><span>Collapse</span></>}
          </button>

          {/* User */}
          <div className={`flex items-center gap-2 ${sidebarCollapsed ? "justify-center" : ""}`}>
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-[10px] font-semibold bg-[#ccfbc3] text-[#043b3b]">JD</AvatarFallback>
            </Avatar>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#043b3b] truncate">Jane Doe</p>
                <p className="text-[10px] text-[#6d9d87] truncate">Pro Plan</p>
              </div>
            )}
          </div>
        </div>
      </motion.aside>
    </TooltipProvider>
  );
}
