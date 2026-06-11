import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Monitor, Tablet, Smartphone, Maximize2, Loader2, Eye, RefreshCw,
  ZoomIn, ZoomOut, Upload, ChevronLeft, Save, Palette, Type, LayoutGrid,
  ShoppingBag, Navigation, Moon, Sun, Link2, Image, Star, Heart,
  ShoppingCart, Search, Tag, Menu, Plus, ArrowRight,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import SellerOnboardingProgress from "@/components/seller/onboarding/SellerOnboardingProgress";
import { useSellerOnboarding } from "@/stores/seller-onboarding";
import type { StoreCustomization, LayoutTemplate, ButtonStyle, CardStyle, BadgeStyle, CartButtonStyle, ImageRatio, HeadingWeight, TextScale } from "@/types/seller";

const FONTS = ["Inter", "Poppins", "DM Sans", "Playfair Display", "Space Grotesk", "Outfit", "Satoshi"];
const LAYOUTS: { value: LayoutTemplate; label: string; desc: string }[] = [
  { value: "minimal", label: "Minimal", desc: "Clean & simple" },
  { value: "modern", label: "Modern", desc: "Bold & trendy" },
  { value: "grid", label: "Grid", desc: "Product-focused" },
  { value: "luxury", label: "Luxury", desc: "Premium feel" },
];

const MOCK_PRODUCTS = [
  { name: "Wireless Headphones", price: 149, original: 199, badge: "-25%", rating: 4.8 },
  { name: "Leather Tote Bag", price: 220, original: null, badge: "New", rating: 4.6 },
  { name: "Smart Watch Pro", price: 340, original: null, badge: null, rating: 4.9 },
  { name: "Skincare Set", price: 54, original: 84, badge: "-35%", rating: 4.7 },
];
const MOCK_CATEGORIES = ["Fashion", "Electronics", "Beauty", "Home", "Sports"];

export default function CustomizePage() {
  const navigate = useNavigate();
  const { customization: rawConfig, updateCustomization, completeStep, businessInfo } = useSellerOnboarding();
  
  // Defensive defaults for stale localStorage
  const customization: StoreCustomization = {
    ...rawConfig,
    typography: rawConfig.typography ?? { headingWeight: "bold", productTitleSize: "sm", textScale: "base" },
    productCard: rawConfig.productCard ?? { cardRadius: 12, shadowIntensity: 2, imageRatio: "square", badgeStyle: "pill", cartButtonStyle: "icon" },
    navbar: rawConfig.navbar ?? { sticky: true, showSearch: true, showCategories: true, showCart: true },
    sections: { heroBanner: true, featuredProducts: true, categories: true, testimonials: false, reviews: true, offers: true, newsletter: true, footerPromo: false, ...rawConfig.sections },
  };

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [zoom, setZoom] = useState(100);
  const [fullscreen, setFullscreen] = useState(false);

  const handleSaveDraft = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
  };

  const handleSubmit = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    completeStep("customize");
    setLoading(false);
    navigate("/seller/completed");
  };

  const update = (data: Partial<StoreCustomization>) => updateCustomization(data);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="mx-auto max-w-[1440px] px-4 py-6">
        {/* Top section — progress + actions */}
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex-1 max-w-2xl">
            <SellerOnboardingProgress />
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/seller/setup"
              className="flex items-center gap-1 rounded-full border border-[#e0ebe4] px-3 py-2 text-xs font-medium text-[#224c44] transition hover:bg-[#f0f7f0]"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Back
            </Link>
            <button
              onClick={handleSaveDraft}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-full border border-[#e0ebe4] px-3 py-2 text-xs font-medium text-[#224c44] transition hover:bg-[#f0f7f0] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Draft"}
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-full bg-[#2dc088] px-4 py-2 text-xs font-semibold text-[#043b3b] transition hover:bg-[#24a375] disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
              {loading ? "Saving..." : "Continue"}
            </button>
          </div>
        </div>

        {/* Page title */}
        <div className="mt-6 mb-5">
          <h1 className="text-2xl font-bold tracking-tight text-[#043b3b]">Customize Your Store</h1>
          <p className="mt-1 text-sm text-[#6d9d87]">Design your storefront — changes appear instantly in the preview</p>
        </div>

        {/* Main layout */}
        <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          {/* ═══════ LEFT PANEL — CONTROLS ═══════ */}
          <div className="space-y-4 lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto lg:pr-3 scrollbar-thin">

            {/* 1. BRANDING */}
            <Panel icon={Palette} title="Branding">
              <div className="grid grid-cols-2 gap-3">
                <UploadBox label="Store Logo" subtitle="512×512" />
                <UploadBox label="Banner" subtitle="1200×400" />
              </div>
              <Field label="Brand Tagline">
                <input type="text" placeholder="Your brand in one line" defaultValue={businessInfo.storeDescription?.slice(0, 50)} className="input-field" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <ColorPicker label="Primary Color" value={customization.primaryColor} onChange={(v) => update({ primaryColor: v })} />
                <ColorPicker label="Secondary Color" value={customization.secondaryColor} onChange={(v) => update({ secondaryColor: v })} />
              </div>
              <Field label="Font Family">
                <select value={customization.fontFamily} onChange={(e) => update({ fontFamily: e.target.value })} className="input-field">
                  {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </Field>
              <Field label={`Border Radius — ${customization.borderRadius}px`}>
                <input type="range" min={0} max={24} value={customization.borderRadius} onChange={(e) => update({ borderRadius: Number(e.target.value) })} className="w-full accent-[#2dc088]" />
              </Field>
            </Panel>

            {/* 2. HOMEPAGE SECTIONS */}
            <Panel icon={LayoutGrid} title="Homepage Sections">
              <p className="text-[10px] text-[#6d9d87] -mt-1">Toggle sections on your store homepage</p>
              <div className="space-y-2.5">
                {Object.entries(customization.sections).map(([key, val]) => (
                  <Toggle
                    key={key}
                    label={formatSectionName(key)}
                    enabled={val}
                    onChange={() => update({ sections: { ...customization.sections, [key]: !val } })}
                  />
                ))}
              </div>
            </Panel>

            {/* 3. LAYOUT TEMPLATES */}
            <Panel icon={LayoutGrid} title="Layout Template">
              <div className="grid grid-cols-2 gap-2">
                {LAYOUTS.map((l) => (
                  <motion.button
                    key={l.value}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => update({ layoutTemplate: l.value })}
                    className={`flex flex-col items-start gap-1 rounded-xl p-3 text-left transition ${
                      customization.layoutTemplate === l.value
                        ? "bg-[#ccfbc3]/50 ring-2 ring-[#2dc088]"
                        : "bg-[#f0f7f0] ring-1 ring-[#e0ebe4] hover:ring-[#6d9d87]"
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#043b3b]">{l.label}</span>
                    <span className="text-[10px] text-[#6d9d87]">{l.desc}</span>
                  </motion.button>
                ))}
              </div>
            </Panel>

            {/* 4. TYPOGRAPHY */}
            <Panel icon={Type} title="Typography">
              <Field label="Heading Weight">
                <SegmentedControl
                  options={[
                    { value: "normal", label: "Normal" },
                    { value: "medium", label: "Medium" },
                    { value: "semibold", label: "Semi" },
                    { value: "bold", label: "Bold" },
                  ]}
                  value={customization.typography.headingWeight}
                  onChange={(v) => update({ typography: { ...customization.typography, headingWeight: v as HeadingWeight } })}
                />
              </Field>
              <Field label="Product Title Size">
                <SegmentedControl
                  options={[
                    { value: "sm", label: "Small" },
                    { value: "base", label: "Base" },
                    { value: "lg", label: "Large" },
                  ]}
                  value={customization.typography.productTitleSize}
                  onChange={(v) => update({ typography: { ...customization.typography, productTitleSize: v as TextScale } })}
                />
              </Field>
              <Field label="Text Scale">
                <SegmentedControl
                  options={[
                    { value: "sm", label: "Compact" },
                    { value: "base", label: "Normal" },
                    { value: "lg", label: "Spacious" },
                  ]}
                  value={customization.typography.textScale}
                  onChange={(v) => update({ typography: { ...customization.typography, textScale: v as TextScale } })}
                />
              </Field>
            </Panel>

            {/* 5. PRODUCT CARD */}
            <Panel icon={ShoppingBag} title="Product Card">
              <Field label={`Card Radius — ${customization.productCard.cardRadius}px`}>
                <input type="range" min={0} max={24} value={customization.productCard.cardRadius} onChange={(e) => update({ productCard: { ...customization.productCard, cardRadius: Number(e.target.value) } })} className="w-full accent-[#2dc088]" />
              </Field>
              <Field label={`Shadow — ${customization.productCard.shadowIntensity}`}>
                <input type="range" min={0} max={5} value={customization.productCard.shadowIntensity} onChange={(e) => update({ productCard: { ...customization.productCard, shadowIntensity: Number(e.target.value) } })} className="w-full accent-[#2dc088]" />
              </Field>
              <Field label="Image Ratio">
                <SegmentedControl
                  options={[
                    { value: "square", label: "1:1" },
                    { value: "portrait", label: "3:4" },
                    { value: "landscape", label: "4:3" },
                  ]}
                  value={customization.productCard.imageRatio}
                  onChange={(v) => update({ productCard: { ...customization.productCard, imageRatio: v as ImageRatio } })}
                />
              </Field>
              <Field label="Badge Style">
                <SegmentedControl
                  options={[
                    { value: "pill", label: "Pill" },
                    { value: "square", label: "Square" },
                    { value: "ribbon", label: "Ribbon" },
                  ]}
                  value={customization.productCard.badgeStyle}
                  onChange={(v) => update({ productCard: { ...customization.productCard, badgeStyle: v as BadgeStyle } })}
                />
              </Field>
              <Field label="Add to Cart">
                <SegmentedControl
                  options={[
                    { value: "icon", label: "Icon" },
                    { value: "text", label: "Text" },
                    { value: "icon-text", label: "Both" },
                  ]}
                  value={customization.productCard.cartButtonStyle}
                  onChange={(v) => update({ productCard: { ...customization.productCard, cartButtonStyle: v as CartButtonStyle } })}
                />
              </Field>
            </Panel>

            {/* 6. NAVBAR */}
            <Panel icon={Navigation} title="Navbar">
              <div className="space-y-2.5">
                <Toggle label="Sticky Navbar" enabled={customization.navbar.sticky} onChange={() => update({ navbar: { ...customization.navbar, sticky: !customization.navbar.sticky } })} />
                <Toggle label="Show Search" enabled={customization.navbar.showSearch} onChange={() => update({ navbar: { ...customization.navbar, showSearch: !customization.navbar.showSearch } })} />
                <Toggle label="Show Categories" enabled={customization.navbar.showCategories} onChange={() => update({ navbar: { ...customization.navbar, showCategories: !customization.navbar.showCategories } })} />
                <Toggle label="Show Cart" enabled={customization.navbar.showCart} onChange={() => update({ navbar: { ...customization.navbar, showCart: !customization.navbar.showCart } })} />
              </div>
            </Panel>

            {/* 7. THEME */}
            <Panel icon={Moon} title="Theme Controls">
              <Toggle
                label={customization.darkMode ? "Dark Mode" : "Light Mode"}
                enabled={customization.darkMode}
                onChange={() => update({ darkMode: !customization.darkMode })}
              />
              <Field label={`Spacing — ${customization.spacing}px`}>
                <input type="range" min={8} max={32} value={customization.spacing} onChange={(e) => update({ spacing: Number(e.target.value) })} className="w-full accent-[#2dc088]" />
              </Field>
              <Field label="Button Style">
                <SegmentedControl
                  options={[
                    { value: "rounded", label: "Rounded" },
                    { value: "pill", label: "Pill" },
                    { value: "square", label: "Square" },
                  ]}
                  value={customization.buttonStyle}
                  onChange={(v) => update({ buttonStyle: v as ButtonStyle })}
                />
              </Field>
              <Field label="Card Style">
                <SegmentedControl
                  options={[
                    { value: "shadow", label: "Shadow" },
                    { value: "border", label: "Border" },
                    { value: "flat", label: "Flat" },
                  ]}
                  value={customization.cardStyle}
                  onChange={(v) => update({ cardStyle: v as CardStyle })}
                />
              </Field>
            </Panel>

            {/* 8. STORE URL */}
            <Panel icon={Link2} title="Store URL Preview">
              <div className="flex items-center gap-2 rounded-xl bg-[#f0f7f0] px-3 py-2.5 border border-[#e0ebe4]">
                <Link2 className="h-3.5 w-3.5 text-[#6d9d87] flex-shrink-0" />
                <span className="text-xs text-[#6d9d87] truncate">
                  marketly.com/store/<span className="font-medium text-[#043b3b]">{businessInfo.storeSlug || "your-store"}</span>
                </span>
              </div>
            </Panel>
          </div>

          {/* ═══════ RIGHT PANEL — LIVE PREVIEW ═══════ */}
          <div className="hidden lg:block">
            <div className="sticky top-4">
              {/* Preview toolbar */}
              <div className="flex items-center justify-between rounded-t-2xl border border-b-0 border-[#e0ebe4] bg-white px-4 py-2.5">
                <div className="flex items-center gap-1 rounded-lg border border-[#e0ebe4] p-0.5">
                  {([
                    { key: "desktop", icon: Monitor },
                    { key: "tablet", icon: Tablet },
                    { key: "mobile", icon: Smartphone },
                  ] as const).map(({ key, icon: Icon }) => (
                    <button
                      key={key}
                      onClick={() => setPreviewDevice(key)}
                      className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
                        previewDevice === key ? "bg-[#043b3b] text-white" : "text-[#6d9d87] hover:bg-[#f0f7f0]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={() => setZoom((z) => Math.max(50, z - 10))} className="flex h-7 w-7 items-center justify-center rounded-md text-[#6d9d87] hover:bg-[#f0f7f0]">
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-[10px] font-medium text-[#6d9d87] w-8 text-center">{zoom}%</span>
                  <button onClick={() => setZoom((z) => Math.min(150, z + 10))} className="flex h-7 w-7 items-center justify-center rounded-md text-[#6d9d87] hover:bg-[#f0f7f0]">
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <div className="h-4 w-px bg-[#e0ebe4]" />
                  <button onClick={() => setZoom(100)} className="flex h-7 w-7 items-center justify-center rounded-md text-[#6d9d87] hover:bg-[#f0f7f0]">
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => setFullscreen(true)} className="flex h-7 w-7 items-center justify-center rounded-md text-[#6d9d87] hover:bg-[#f0f7f0]">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] text-[#6d9d87]">
                  <span className="h-2 w-2 rounded-full bg-[#2dc088] animate-pulse" />
                  Live
                </div>
              </div>

              {/* Preview container */}
              <div className="rounded-b-2xl border border-[#e0ebe4] bg-[#f8faf8] p-4 overflow-hidden">
                <motion.div
                  animate={{
                    width: previewDevice === "desktop" ? "100%" : previewDevice === "tablet" ? "768px" : "375px",
                  }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="mx-auto overflow-hidden rounded-xl border border-[#e0ebe4] bg-white shadow-sm"
                  style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}
                >
                  <StorePreview config={customization} storeName={businessInfo.storeName || "My Store"} />
                </motion.div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile preview */}
        <div className="mt-6 lg:hidden">
          <div className="rounded-2xl border border-[#e0ebe4] bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#043b3b]">Preview</span>
              <Eye className="h-3.5 w-3.5 text-[#6d9d87]" />
            </div>
            <div className="overflow-hidden rounded-xl border border-[#e0ebe4]">
              <StorePreview config={customization} storeName={businessInfo.storeName || "My Store"} />
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen modal */}
      <AnimatePresence>
        {fullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
            onClick={() => setFullscreen(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl max-h-[90vh] overflow-auto rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#e0ebe4] px-4 py-3">
                <span className="text-sm font-semibold text-[#043b3b]">Store Preview</span>
                <button onClick={() => setFullscreen(false)} className="text-xs font-medium text-[#6d9d87] hover:text-[#224c44]">Close ✕</button>
              </div>
              <StorePreview config={customization} storeName={businessInfo.storeName || "My Store"} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════════════════
   SHARED UI COMPONENTS
   ═══════════════════════════════════════ */

function Panel({ icon: Icon, title, children }: { icon: typeof Palette; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-[#2dc088]" />
        <h4 className="text-xs font-semibold text-[#043b3b]">{title}</h4>
      </div>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-[10px] font-medium text-[#6d9d87] uppercase tracking-wide">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Toggle({ label, enabled, onChange }: { label: string; enabled: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-[#224c44]">{label}</span>
      <button
        onClick={onChange}
        className={`relative h-5 w-9 rounded-full transition-colors ${enabled ? "bg-[#2dc088]" : "bg-[#e0ebe4]"}`}
      >
        <motion.span
          animate={{ x: enabled ? 16 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow"
        />
      </button>
    </div>
  );
}

function ColorPicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[#e0ebe4] p-2">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-8 cursor-pointer rounded-lg border-0" />
      <div>
        <p className="text-[10px] text-[#6d9d87]">{label}</p>
        <p className="text-xs font-mono font-medium text-[#224c44]">{value}</p>
      </div>
    </div>
  );
}

function SegmentedControl({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-1 rounded-lg bg-[#f0f7f0] p-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`flex-1 rounded-md px-2 py-1.5 text-[10px] font-medium transition ${
            value === opt.value ? "bg-[#043b3b] text-white shadow-sm" : "text-[#6d9d87] hover:text-[#224c44]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function UploadBox({ label, subtitle }: { label: string; subtitle: string }) {
  return (
    <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-[#e0ebe4] p-4 transition hover:border-[#2dc088] hover:bg-[#f0f7f0]">
      <Upload className="h-4 w-4 text-[#6d9d87]" />
      <span className="text-[10px] font-medium text-[#224c44]">{label}</span>
      <span className="text-[9px] text-[#6d9d87]">{subtitle}</span>
      <input type="file" accept="image/*" className="hidden" />
    </label>
  );
}

function formatSectionName(key: string): string {
  return key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
}

/* ═══════════════════════════════════════
   LIVE STORE PREVIEW
   ═══════════════════════════════════════ */

function StorePreview({ config, storeName }: { config: StoreCustomization; storeName: string }) {
  const radius = `${config.borderRadius}px`;
  const cardRadius = `${config.productCard.cardRadius}px`;
  const spacing = `${config.spacing}px`;
  const bg = config.darkMode ? "#1a1a1a" : "#ffffff";
  const text = config.darkMode ? "#f0f0f0" : "#1c1c1c";
  const muted = config.darkMode ? "#888" : "#6d9d87";
  const surface = config.darkMode ? "#252525" : "#f8faf8";
  const border = config.darkMode ? "#333" : "#e0ebe4";

  const btnRadius = config.buttonStyle === "pill" ? "999px" : config.buttonStyle === "rounded" ? radius : "4px";
  const imageAspect = config.productCard.imageRatio === "square" ? "aspect-square" : config.productCard.imageRatio === "portrait" ? "aspect-[3/4]" : "aspect-[4/3]";
  const shadow = config.productCard.shadowIntensity > 0
    ? `0 ${config.productCard.shadowIntensity * 2}px ${config.productCard.shadowIntensity * 4}px rgba(0,0,0,0.0${config.productCard.shadowIntensity * 3})`
    : "none";

  const headingCls = config.typography.headingWeight === "bold" ? "font-bold" : config.typography.headingWeight === "semibold" ? "font-semibold" : config.typography.headingWeight === "medium" ? "font-medium" : "font-normal";

  return (
    <motion.div
      key={config.layoutTemplate + config.darkMode}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="min-h-[500px] overflow-hidden"
      style={{ backgroundColor: bg, color: text, fontFamily: config.fontFamily, padding: spacing }}
    >
      {/* ─── Store Navbar ─── */}
      <div className="flex items-center justify-between rounded-lg px-3 py-2" style={{ backgroundColor: config.secondaryColor, borderRadius: radius }}>
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded" style={{ backgroundColor: config.primaryColor }} />
          <span className="text-[11px] font-bold text-white">{storeName}</span>
        </div>
        <div className="flex items-center gap-2">
          {config.navbar.showSearch && <Search className="h-3 w-3 text-white/60" />}
          {config.navbar.showCategories && <Menu className="h-3 w-3 text-white/60" />}
          {config.navbar.showCart && <ShoppingCart className="h-3 w-3 text-white/60" />}
        </div>
      </div>

      {/* ─── Hero Banner ─── */}
      {config.sections.heroBanner && (
        <div className="mt-3 rounded-lg p-5 text-center" style={{ background: `linear-gradient(135deg, ${config.primaryColor}, ${config.secondaryColor})`, borderRadius: radius }}>
          <p className={`text-sm text-white ${headingCls}`}>Welcome to {storeName}</p>
          <p className="text-[9px] mt-1.5 text-white/70">Discover our curated collection</p>
          <button className="mt-3 inline-block px-3 py-1 text-[9px] font-semibold text-white" style={{ backgroundColor: "rgba(255,255,255,0.2)", borderRadius: btnRadius }}>
            Shop Now
          </button>
        </div>
      )}

      {/* ─── Categories ─── */}
      {config.sections.categories && (
        <div style={{ marginTop: spacing }}>
          <p className={`text-[11px] mb-2 ${headingCls}`} style={{ color: text }}>Categories</p>
          <div className="flex gap-1.5 overflow-hidden">
            {MOCK_CATEGORIES.map((c) => (
              <div key={c} className="px-2 py-1 text-[9px] font-medium whitespace-nowrap" style={{ backgroundColor: surface, borderRadius: radius, color: muted, border: `1px solid ${border}` }}>
                {c}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Featured Products ─── */}
      {config.sections.featuredProducts && (
        <div style={{ marginTop: spacing }}>
          <div className="flex items-center justify-between mb-2">
            <p className={`text-[11px] ${headingCls}`} style={{ color: text }}>Featured Products</p>
            <span className="text-[9px]" style={{ color: config.primaryColor }}>View all →</span>
          </div>
          <div className={`grid gap-2 ${config.layoutTemplate === "grid" ? "grid-cols-3" : "grid-cols-2"}`}>
            {MOCK_PRODUCTS.slice(0, config.layoutTemplate === "grid" ? 3 : 4).map((p, i) => (
              <div
                key={i}
                className="overflow-hidden"
                style={{
                  borderRadius: cardRadius,
                  boxShadow: config.cardStyle === "shadow" ? shadow : "none",
                  border: config.cardStyle === "border" ? `1px solid ${border}` : "none",
                  backgroundColor: config.darkMode ? "#2a2a2a" : "#fff",
                }}
              >
                {/* Product image */}
                <div className={`${imageAspect} relative`} style={{ backgroundColor: surface }}>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Image className="h-4 w-4" style={{ color: border }} />
                  </div>
                  {p.badge && (
                    <span
                      className="absolute left-1 top-1 px-1.5 py-0.5 text-[7px] font-bold text-white"
                      style={{
                        backgroundColor: p.badge === "New" ? config.primaryColor : config.secondaryColor,
                        borderRadius: config.productCard.badgeStyle === "pill" ? "999px" : config.productCard.badgeStyle === "square" ? "2px" : "0 4px 4px 0",
                      }}
                    >
                      {p.badge}
                    </span>
                  )}
                </div>
                {/* Product info */}
                <div className="p-1.5">
                  <p className={`text-[9px] leading-tight truncate ${config.typography.productTitleSize === "lg" ? "text-[10px]" : ""}`} style={{ color: text, fontWeight: config.typography.headingWeight === "bold" ? 600 : 500 }}>
                    {p.name}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <div className="flex items-baseline gap-1">
                      <span className="text-[10px] font-bold" style={{ color: text }}>${p.price}</span>
                      {p.original && <span className="text-[8px] line-through" style={{ color: muted }}>${p.original}</span>}
                    </div>
                    {config.productCard.cartButtonStyle === "icon" && (
                      <div className="flex h-4 w-4 items-center justify-center rounded" style={{ backgroundColor: config.primaryColor, borderRadius: btnRadius }}>
                        <Plus className="h-2.5 w-2.5 text-white" />
                      </div>
                    )}
                    {config.productCard.cartButtonStyle === "text" && (
                      <span className="text-[7px] font-semibold" style={{ color: config.primaryColor }}>Add</span>
                    )}
                    {config.productCard.cartButtonStyle === "icon-text" && (
                      <div className="flex items-center gap-0.5 px-1 py-0.5 text-[7px] font-semibold text-white" style={{ backgroundColor: config.primaryColor, borderRadius: btnRadius }}>
                        <Plus className="h-2 w-2" /> Add
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Offers ─── */}
      {config.sections.offers && (
        <div className="mt-3 rounded-lg p-3 text-center" style={{ backgroundColor: config.primaryColor + "15", borderRadius: radius }}>
          <p className="text-[9px] font-semibold" style={{ color: config.primaryColor }}>🔥 Flat 30% off on first order!</p>
        </div>
      )}

      {/* ─── Testimonials ─── */}
      {config.sections.testimonials && (
        <div style={{ marginTop: spacing }}>
          <p className={`text-[11px] mb-2 ${headingCls}`} style={{ color: text }}>What customers say</p>
          <div className="rounded-lg p-2.5" style={{ backgroundColor: surface, borderRadius: radius, border: `1px solid ${border}` }}>
            <div className="flex gap-0.5 mb-1">
              {[1,2,3,4,5].map((s) => <Star key={s} className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />)}
            </div>
            <p className="text-[8px] italic" style={{ color: muted }}>"Amazing products and fast delivery!"</p>
            <p className="text-[8px] mt-1 font-medium" style={{ color: text }}>— Priya S.</p>
          </div>
        </div>
      )}

      {/* ─── Reviews ─── */}
      {config.sections.reviews && (
        <div style={{ marginTop: spacing }}>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold" style={{ color: text }}>4.8</span>
            <div className="flex gap-0.5">
              {[1,2,3,4,5].map((s) => <Star key={s} className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />)}
            </div>
            <span className="text-[9px]" style={{ color: muted }}>324 reviews</span>
          </div>
        </div>
      )}

      {/* ─── Newsletter ─── */}
      {config.sections.newsletter && (
        <div className="mt-3 rounded-lg p-3 text-center" style={{ backgroundColor: surface, borderRadius: radius, border: `1px solid ${border}` }}>
          <p className="text-[9px] font-semibold" style={{ color: text }}>Subscribe for updates</p>
          <div className="mt-1.5 flex gap-1">
            <div className="flex-1 rounded px-2 py-1 text-[8px]" style={{ backgroundColor: bg, border: `1px solid ${border}`, borderRadius: btnRadius }}>
              your@email.com
            </div>
            <div className="px-2 py-1 text-[8px] font-semibold text-white" style={{ backgroundColor: config.primaryColor, borderRadius: btnRadius }}>
              Join
            </div>
          </div>
        </div>
      )}

      {/* ─── Footer ─── */}
      <div className="mt-4 border-t pt-2.5" style={{ borderColor: border }}>
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-medium" style={{ color: text }}>{storeName}</span>
          <span className="text-[8px]" style={{ color: muted }}>© 2026</span>
        </div>
        {config.sections.footerPromo && (
          <div className="mt-1.5 rounded px-2 py-1 text-center text-[8px]" style={{ backgroundColor: config.primaryColor + "10", color: config.primaryColor, borderRadius: radius }}>
            Free shipping on orders above ₹500
          </div>
        )}
      </div>
    </motion.div>
  );
}
