import {
  LayoutDashboard, ClipboardList, Users, Package, Palette, BarChart3,
  Megaphone, Wallet, Truck, ShieldCheck, Settings, Puzzle, Sparkles,
  CircleHelp, BookOpen, MessageSquare, GalleryVerticalEnd, AudioWaveform,
  Command, Store, type LucideIcon,
} from "lucide-react";

export interface SimpleNavItem {
  icon: LucideIcon;
  label: string;
  path: string;
  badge?: string;
}

export interface CollapsibleNavGroup {
  icon: LucideIcon;
  label: string;
  pathPrefix?: string;
  items: { label: string; path: string }[];
}

export interface StaticNavLink {
  icon: LucideIcon;
  label: string;
  path: string;
}

export const simpleNavItems: SimpleNavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: Store, label: "Stores", path: "/stores" },
  { icon: ClipboardList, label: "Orders", path: "/orders", badge: "3" },
  { icon: Users, label: "Customers", path: "/customers" },
  { icon: Puzzle, label: "Apps", path: "/apps" },
  { icon: Sparkles, label: "AI Assistant", path: "/ai-assistant" },
];

export const collapsibleNavGroups: CollapsibleNavGroup[] = [
  {
    icon: Package, label: "Products",
    items: [
      { label: "All Products", path: "/products" },
      { label: "Categories", path: "/products/categories" },
      { label: "Collections", path: "/collections" },
      { label: "Inventory", path: "/inventory" },
      { label: "Brands", path: "/brands" },
      { label: "Import & Export", path: "/products/import-export" },
    ],
  },
  {
    icon: Palette, label: "Design",
    items: [
      { label: "Templates", path: "/design/templates" },
      { label: "Homepage", path: "/design/homepage" },
      { label: "Sections", path: "/design/sections" },
      { label: "Theme", path: "/design/theme" },
      { label: "Typography", path: "/design/typography" },
      { label: "Colors", path: "/design/colors" },
      { label: "Preview", path: "/design/preview" },
    ],
  },
  {
    icon: BarChart3, label: "Analytics",
    items: [
      { label: "Overview", path: "/analytics" },
      { label: "Sales", path: "/analytics/sales" },
      { label: "Visitors", path: "/analytics/visitors" },
      { label: "Customers", path: "/analytics/customers" },
      { label: "Products", path: "/analytics/products" },
      { label: "Traffic Sources", path: "/analytics/traffic" },
      { label: "Reports", path: "/reports" },
    ],
  },
  {
    icon: Megaphone, label: "Marketing",
    items: [
      { label: "Coupons", path: "/marketing/coupons" },
      { label: "Discounts", path: "/marketing/discounts" },
      { label: "Announcements", path: "/marketing/announcements" },
      { label: "Email Campaigns", path: "/marketing/email" },
      { label: "Referral Program", path: "/marketing/referrals" },
      { label: "SEO", path: "/marketing/seo" },
    ],
  },
  {
    icon: Wallet, label: "Finance",
    items: [
      { label: "Balance", path: "/finance/balance" },
      { label: "Transactions", path: "/finance/transactions" },
      { label: "Payouts", path: "/payouts" },
      { label: "Invoices", path: "/finance/invoices" },
      { label: "Taxes", path: "/finance/taxes" },
    ],
  },
  {
    icon: Truck, label: "Shipping",
    items: [
      { label: "Delivery Partners", path: "/shipping/partners" },
      { label: "Shipping Zones", path: "/shipping/zones" },
      { label: "Rates", path: "/shipping/rates" },
      { label: "Tracking", path: "/shipping/tracking" },
      { label: "Returns", path: "/shipping/returns" },
    ],
  },
  {
    icon: ShieldCheck, label: "Verification",
    items: [
      { label: "Overview", path: "/verification" },
      { label: "Documents", path: "/verification/documents" },
      { label: "OCR Results", path: "/verification/ocr" },
      { label: "Risk Report", path: "/verification/risk" },
      { label: "Timeline", path: "/verification/timeline" },
    ],
  },
  {
    icon: Settings, label: "Settings",
    items: [
      { label: "General", path: "/settings" },
      { label: "Appearance", path: "/settings/appearance" },
      { label: "Notifications", path: "/settings/notifications" },
      { label: "Security", path: "/settings/security" },
      { label: "Billing", path: "/settings/billing" },
      { label: "API Keys", path: "/settings/api-keys" },
      { label: "Integrations", path: "/settings/integrations" },
    ],
  },
];

export const staticNavLinks: StaticNavLink[] = [
  { icon: CircleHelp, label: "Help Center", path: "/help" },
  { icon: BookOpen, label: "Documentation", path: "/docs" },
  { icon: MessageSquare, label: "Feedback", path: "/feedback" },
];

export const WORKSPACES = [
  { name: "Acme Inc", icon: GalleryVerticalEnd, shortcut: "⌘1" },
  { name: "Acme Corp.", icon: AudioWaveform, shortcut: "⌘2" },
  { name: "Evil Corp.", icon: Command, shortcut: "⌘3" },
];
