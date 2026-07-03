import {
  LayoutDashboard, ClipboardList, Users, Package, Palette, BarChart3,
  Megaphone, Wallet, Truck, ShieldCheck, Settings, Puzzle, Sparkles,
  CircleHelp, BookOpen, MessageSquare, GalleryVerticalEnd, AudioWaveform,
  Command, type LucideIcon,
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
  { icon: LayoutDashboard, label: "Dashboard", path: "/seller/dashboard" },
  { icon: ClipboardList, label: "Orders", path: "/seller/dashboard/orders", badge: "3" },
  { icon: Users, label: "Customers", path: "/seller/dashboard/customers" },
  { icon: Puzzle, label: "Apps", path: "/seller/dashboard/apps" },
  { icon: Sparkles, label: "AI Assistant", path: "/seller/dashboard/ai-assistant" },
];

export const collapsibleNavGroups: CollapsibleNavGroup[] = [
  {
    icon: Package, label: "Products",
    items: [
      { label: "All Products", path: "/seller/dashboard/products" },
      { label: "Categories", path: "/seller/dashboard/products/categories" },
      { label: "Collections", path: "/seller/dashboard/collections" },
      { label: "Inventory", path: "/seller/dashboard/inventory" },
      { label: "Brands", path: "/seller/dashboard/brands" },
      { label: "Import & Export", path: "/seller/dashboard/products/import-export" },
    ],
  },
  {
    icon: Palette, label: "Design",
    items: [
      { label: "Templates", path: "/seller/dashboard/design/templates" },
      { label: "Homepage", path: "/seller/dashboard/design/homepage" },
      { label: "Sections", path: "/seller/dashboard/design/sections" },
      { label: "Theme", path: "/seller/dashboard/design/theme" },
      { label: "Typography", path: "/seller/dashboard/design/typography" },
      { label: "Colors", path: "/seller/dashboard/design/colors" },
      { label: "Preview", path: "/seller/dashboard/design/preview" },
    ],
  },
  {
    icon: BarChart3, label: "Analytics",
    items: [
      { label: "Overview", path: "/seller/dashboard/analytics" },
      { label: "Sales", path: "/seller/dashboard/analytics/sales" },
      { label: "Visitors", path: "/seller/dashboard/analytics/visitors" },
      { label: "Customers", path: "/seller/dashboard/analytics/customers" },
      { label: "Products", path: "/seller/dashboard/analytics/products" },
      { label: "Traffic Sources", path: "/seller/dashboard/analytics/traffic" },
      { label: "Reports", path: "/seller/dashboard/reports" },
    ],
  },
  {
    icon: Megaphone, label: "Marketing",
    items: [
      { label: "Coupons", path: "/seller/dashboard/marketing/coupons" },
      { label: "Discounts", path: "/seller/dashboard/marketing/discounts" },
      { label: "Announcements", path: "/seller/dashboard/marketing/announcements" },
      { label: "Email Campaigns", path: "/seller/dashboard/marketing/email" },
      { label: "Referral Program", path: "/seller/dashboard/marketing/referrals" },
      { label: "SEO", path: "/seller/dashboard/marketing/seo" },
    ],
  },
  {
    icon: Wallet, label: "Finance",
    items: [
      { label: "Balance", path: "/seller/dashboard/finance/balance" },
      { label: "Transactions", path: "/seller/dashboard/finance/transactions" },
      { label: "Payouts", path: "/seller/dashboard/payouts" },
      { label: "Invoices", path: "/seller/dashboard/finance/invoices" },
      { label: "Taxes", path: "/seller/dashboard/finance/taxes" },
    ],
  },
  {
    icon: Truck, label: "Shipping",
    items: [
      { label: "Delivery Partners", path: "/seller/dashboard/shipping/partners" },
      { label: "Shipping Zones", path: "/seller/dashboard/shipping/zones" },
      { label: "Rates", path: "/seller/dashboard/shipping/rates" },
      { label: "Tracking", path: "/seller/dashboard/shipping/tracking" },
      { label: "Returns", path: "/seller/dashboard/shipping/returns" },
    ],
  },
  {
    icon: ShieldCheck, label: "Verification",
    items: [
      { label: "Overview", path: "/seller/dashboard/verification" },
      { label: "Documents", path: "/seller/dashboard/verification/documents" },
      { label: "OCR Results", path: "/seller/dashboard/verification/ocr" },
      { label: "Risk Report", path: "/seller/dashboard/verification/risk" },
      { label: "Timeline", path: "/seller/dashboard/verification/timeline" },
    ],
  },
  {
    icon: Settings, label: "Settings",
    items: [
      { label: "General", path: "/seller/dashboard/settings" },
      { label: "Appearance", path: "/seller/dashboard/settings/appearance" },
      { label: "Notifications", path: "/seller/dashboard/settings/notifications" },
      { label: "Security", path: "/seller/dashboard/settings/security" },
      { label: "Billing", path: "/seller/dashboard/settings/billing" },
      { label: "API Keys", path: "/seller/dashboard/settings/api-keys" },
      { label: "Integrations", path: "/seller/dashboard/settings/integrations" },
    ],
  },
];

export const staticNavLinks: StaticNavLink[] = [
  { icon: CircleHelp, label: "Help Center", path: "/seller/dashboard/help" },
  { icon: BookOpen, label: "Documentation", path: "/seller/dashboard/docs" },
  { icon: MessageSquare, label: "Feedback", path: "/seller/dashboard/feedback" },
];

export const WORKSPACES = [
  { name: "Acme Inc", icon: GalleryVerticalEnd, shortcut: "⌘1" },
  { name: "Acme Corp.", icon: AudioWaveform, shortcut: "⌘2" },
  { name: "Evil Corp.", icon: Command, shortcut: "⌘3" },
];
