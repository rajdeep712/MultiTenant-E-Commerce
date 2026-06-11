import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Download, Upload, Search, Filter, MoreHorizontal, Pencil,
  Trash2, Copy, Eye, Share2, Archive, X, FileSpreadsheet,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";

type ProductStatus = "Published" | "Draft" | "Out of Stock" | "Archived";

interface Product {
  id: string;
  name: string;
  image: string;
  sku: string;
  category: string;
  brand: string;
  price: number;
  salePrice?: number;
  stock: number;
  sales: number;
  status: ProductStatus;
  dateAdded: string;
  tags: string[];
}

const PRODUCTS: Product[] = [
  { id: "1", name: "Wireless Noise-Cancelling Headphones", image: "🎧", sku: "WHP-001", category: "Electronics", brand: "AudioLab", price: 4999, salePrice: 3999, stock: 24, sales: 142, status: "Published", dateAdded: "2026-11-15", tags: ["wireless", "audio"] },
  { id: "2", name: "Handcrafted Leather Tote Bag", image: "👜", sku: "LTB-002", category: "Bags", brand: "Heritage Goods", price: 6500, stock: 12, sales: 89, status: "Published", dateAdded: "2026-11-10", tags: ["leather", "bags"] },
  { id: "3", name: "Organic Vitamin C Face Serum", image: "🧴", sku: "OFS-003", category: "Beauty", brand: "Glow Ritual", price: 1299, salePrice: 999, stock: 3, sales: 312, status: "Published", dateAdded: "2026-10-28", tags: ["skincare", "organic"] },
  { id: "4", name: "Minimalist Automatic Wristwatch", image: "⌚", sku: "MW-004", category: "Watches", brand: "Tempo Time", price: 8900, stock: 8, sales: 45, status: "Draft", dateAdded: "2026-12-01", tags: ["watch", "luxury"] },
  { id: "5", name: "Smart Fitness Tracker Band", image: "📱", sku: "FTB-005", category: "Electronics", brand: "FitCore", price: 2499, stock: 0, sales: 210, status: "Out of Stock", dateAdded: "2026-09-20", tags: ["fitness", "wearable"] },
  { id: "6", name: "Premium Cotton Crewneck Sweater", image: "👕", sku: "CC-006", category: "Fashion", brand: "NordThread", price: 1800, stock: 45, sales: 67, status: "Published", dateAdded: "2026-11-05", tags: ["fashion", "cotton"] },
  { id: "7", name: "Ceramic Pour-Over Coffee Set", image: "☕", sku: "CCS-007", category: "Home & Living", brand: "Brew & Co.", price: 2200, stock: 18, sales: 98, status: "Published", dateAdded: "2026-10-15", tags: ["coffee", "home"] },
  { id: "8", name: "Professional Yoga Mat Premium", image: "🧘", sku: "YMP-008", category: "Sports", brand: "FlexFit", price: 1499, stock: 30, sales: 156, status: "Draft", dateAdded: "2026-12-05", tags: ["yoga", "fitness"] },
  { id: "9", name: "Bamboo Wireless Charging Pad", image: "🔋", sku: "BWC-009", category: "Electronics", brand: "EcoCharge", price: 899, stock: 0, sales: 88, status: "Out of Stock", dateAdded: "2026-08-12", tags: ["charger", "eco"] },
  { id: "10", name: "Artisan Soy Candle Collection", image: "🕯️", sku: "ASC-010", category: "Home & Living", brand: "Flame & Co.", price: 1650, stock: 22, sales: 134, status: "Published", dateAdded: "2026-11-22", tags: ["candles", "home"] },
  { id: "11", name: "Merino Wool Travel Blanket", image: "🧣", sku: "MWB-011", category: "Fashion", brand: "NordThread", price: 3200, stock: 7, sales: 23, status: "Archived", dateAdded: "2026-07-08", tags: ["wool", "travel"] },
  { id: "12", name: "Stainless Steel Water Bottle", image: "🫗", sku: "SSW-012", category: "Sports", brand: "HydroMax", price: 599, stock: 65, sales: 445, status: "Published", dateAdded: "2026-10-01", tags: ["bottle", "eco"] },
];

const CATEGORIES = ["All", "Electronics", "Fashion", "Beauty", "Watches", "Bags", "Home & Living", "Sports"];
const BRANDS = ["All", "AudioLab", "Heritage Goods", "Glow Ritual", "Tempo Time", "FitCore", "NordThread", "Brew & Co.", "FlexFit", "EcoCharge", "Flame & Co.", "HydroMax"];
const STATUS_TABS: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "Published", label: "Published" },
  { value: "Draft", label: "Draft" },
  { value: "Out of Stock", label: "Out of Stock" },
  { value: "Archived", label: "Archived" },
];

export default function SellerProductsPage() {
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterBrand, setFilterBrand] = useState("All");
  const [filterMinPrice, setFilterMinPrice] = useState("");
  const [filterMaxPrice, setFilterMaxPrice] = useState("");

  const filtered = useMemo(() => {
    let list = PRODUCTS;
    if (tab !== "all") list = list.filter((p) => p.status === tab);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.tags.some((t) => t.includes(q))
      );
    }
    if (filterCategory !== "All") list = list.filter((p) => p.category === filterCategory);
    if (filterBrand !== "All") list = list.filter((p) => p.brand === filterBrand);
    if (filterMinPrice) list = list.filter((p) => p.price >= Number(filterMinPrice));
    if (filterMaxPrice) list = list.filter((p) => p.price <= Number(filterMaxPrice));
    return list;
  }, [tab, search, filterCategory, filterBrand, filterMinPrice, filterMaxPrice]);

  const toggleAll = () => {
    setSelected(selected.length === filtered.length ? [] : filtered.map((p) => p.id));
  };
  const toggleOne = (id: string) => {
    setSelected((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  };
  const clearFilters = () => {
    setFilterCategory("All");
    setFilterBrand("All");
    setFilterMinPrice("");
    setFilterMaxPrice("");
  };

  // Modal states
  type ModalType = "delete" | "archive" | "status" | "category" | null;
  const [modal, setModal] = useState<ModalType>(null);
  const [confirmText, setConfirmText] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<ProductStatus>("Published");
  const [selectedCategory, setSelectedCategory] = useState("Electronics");
  const [targetProductId, setTargetProductId] = useState<string | null>(null);

  // Determine what we're acting on — single product or bulk selection
  const actionTargets = targetProductId ? [targetProductId] : selected;
  const actionCount = actionTargets.length;
  const targetProduct = targetProductId ? PRODUCTS.find((p) => p.id === targetProductId) : null;
  const targetProductName = targetProduct?.name || null;
  const isUnarchive = targetProduct?.status === "Archived";

  const openRowModal = (type: ModalType, productId: string) => {
    setTargetProductId(productId);
    setModal(type);
  };

  const handleConfirmAction = () => {
    // In a real app, this would call an API
    setModal(null);
    setConfirmText("");
    setTargetProductId(null);
    if (!targetProductId) setSelected([]);
  };

  const closeModal = () => {
    setModal(null);
    setConfirmText("");
    setTargetProductId(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#043b3b]">Products</h1>
          <p className="text-sm text-[#6d9d87]">{PRODUCTS.length} products in catalog</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Bulk Upload
          </button>
          <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]">
            <Upload className="h-3.5 w-3.5" /> Import CSV
          </button>
          <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <Link to="/seller/products/new" className="flex items-center gap-1.5 rounded-lg bg-[#2dc088] px-3.5 py-2 text-xs font-semibold text-[#043b3b] hover:bg-[#24a375]">
            <Plus className="h-3.5 w-3.5" /> Add Product
          </Link>
        </div>
      </div>

      {/* Search + Filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-border bg-white px-3 py-2">
          <Search className="h-4 w-4 text-[#6d9d87]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, SKU, or tags..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-[#6d9d87]/60"
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-[#6d9d87] hover:text-[#224c44]">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
            showFilters ? "border-[#2dc088] bg-[#ccfbc3]/20 text-[#043b3b]" : "border-border text-[#224c44] hover:bg-[#f0f7f0]"
          }`}
        >
          <Filter className="h-3.5 w-3.5" /> Filters
          {(filterCategory !== "All" || filterBrand !== "All" || filterMinPrice || filterMaxPrice) && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2dc088] text-[9px] font-bold text-[#043b3b]">!</span>
          )}
        </button>
      </div>

      {/* Filters panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="grid gap-3 rounded-xl border border-border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="text-[10px] font-medium text-[#6d9d87] uppercase tracking-wide">Category</label>
                <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="input-field mt-1 text-xs">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-medium text-[#6d9d87] uppercase tracking-wide">Brand</label>
                <select value={filterBrand} onChange={(e) => setFilterBrand(e.target.value)} className="input-field mt-1 text-xs">
                  {BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-medium text-[#6d9d87] uppercase tracking-wide">Min Price (₹)</label>
                <input type="number" value={filterMinPrice} onChange={(e) => setFilterMinPrice(e.target.value)} placeholder="0" className="input-field mt-1 text-xs" />
              </div>
              <div>
                <label className="text-[10px] font-medium text-[#6d9d87] uppercase tracking-wide">Max Price (₹)</label>
                <input type="number" value={filterMaxPrice} onChange={(e) => setFilterMaxPrice(e.target.value)} placeholder="99999" className="input-field mt-1 text-xs" />
              </div>
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <button onClick={clearFilters} className="text-xs font-medium text-[#6d9d87] hover:text-[#224c44]">Clear filters</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Status tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-[#f0f7f0] p-0.5 flex-wrap h-auto">
          {STATUS_TABS.map((t) => {
            const count = t.value === "all" ? PRODUCTS.length : PRODUCTS.filter((p) => p.status === t.value).length;
            return (
              <TabsTrigger key={t.value} value={t.value} className="text-xs gap-1">
                {t.label} <span className="text-[10px] opacity-60">({count})</span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      {/* Bulk actions bar */}
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#043b3b] px-4 py-2.5">
              <span className="text-xs font-medium text-white">{selected.length} selected</span>
              <div className="h-4 w-px bg-white/20" />
              <button onClick={() => setModal("status")} className="rounded-lg px-2.5 py-1 text-xs text-white/80 hover:text-white hover:bg-white/10 transition">
                Change Status
              </button>
              <button onClick={() => setModal("category")} className="rounded-lg px-2.5 py-1 text-xs text-white/80 hover:text-white hover:bg-white/10 transition">
                Change Category
              </button>
              <button className="rounded-lg px-2.5 py-1 text-xs text-white/80 hover:text-white hover:bg-white/10 transition">
                <Download className="h-3 w-3 inline mr-1" />Export
              </button>
              <button onClick={() => setModal("archive")} className="rounded-lg px-2.5 py-1 text-xs text-amber-300 hover:text-amber-200 hover:bg-white/10 transition">
                Archive
              </button>
              <button onClick={() => setModal("delete")} className="rounded-lg px-2.5 py-1 text-xs text-red-300 hover:text-red-200 hover:bg-white/10 transition">
                Delete
              </button>
              <button onClick={() => setSelected([])} className="ml-auto text-xs text-white/60 hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Modals ─── */}

      {/* Delete confirmation modal */}
      <Dialog open={modal === "delete"} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                <Trash2 className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <DialogTitle className="text-base">
                  Delete {targetProductName ? `"${targetProductName}"` : `${actionCount} product${actionCount > 1 ? "s" : ""}`}?
                </DialogTitle>
                <DialogDescription className="text-xs mt-0.5">
                  This action cannot be undone. {targetProductName ? "This product" : "The selected products"} will be permanently removed.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="mt-4 space-y-2">
            <label className="text-xs font-medium text-[#224c44]">
              Type <span className="font-bold text-red-600">DELETE</span> to confirm
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="input-field text-center font-mono tracking-wider"
            />
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button onClick={closeModal} className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]">
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={confirmText !== "DELETE"}
              className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Delete {targetProductName ? "Product" : "Products"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Archive/Unarchive confirmation modal */}
      <Dialog open={modal === "archive"} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
                <Archive className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <DialogTitle className="text-base">
                  {isUnarchive ? "Unarchive" : "Archive"} {targetProductName ? `"${targetProductName}"` : `${actionCount} product${actionCount > 1 ? "s" : ""}`}?
                </DialogTitle>
                <DialogDescription className="text-xs mt-0.5">
                  {isUnarchive
                    ? "This product will be restored and set to Draft status."
                    : "Archived products won't appear in your store but can be restored later."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="mt-4 space-y-2">
            <label className="text-xs font-medium text-[#224c44]">
              Type <span className="font-bold text-amber-600">{isUnarchive ? "UNARCHIVE" : "ARCHIVE"}</span> to confirm
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={isUnarchive ? "UNARCHIVE" : "ARCHIVE"}
              className="input-field text-center font-mono tracking-wider"
            />
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button onClick={closeModal} className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]">
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={confirmText !== (isUnarchive ? "UNARCHIVE" : "ARCHIVE")}
              className="flex-1 rounded-lg bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isUnarchive ? "Unarchive" : "Archive"} {targetProductName ? "Product" : "Products"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Status modal */}
      <Dialog open={modal === "status"} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ccfbc3]">
                <AlertTriangle className="h-5 w-5 text-[#043b3b]" />
              </div>
              <div>
                <DialogTitle className="text-base">Change Status</DialogTitle>
                <DialogDescription className="text-xs mt-0.5">
                  Update the status of {targetProductName ? `"${targetProductName}"` : `${actionCount} selected product${actionCount > 1 ? "s" : ""}`}.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="mt-4 space-y-2">
            <label className="text-xs font-medium text-[#6d9d87]">Select new status</label>
            <div className="grid grid-cols-2 gap-2">
              {(["Published", "Draft", "Out of Stock", "Archived"] as ProductStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedStatus(s)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                    selectedStatus === s
                      ? "bg-[#043b3b] text-white ring-2 ring-[#2dc088]"
                      : "bg-[#f0f7f0] text-[#224c44] hover:bg-[#e0ebe4]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">
            ⚠️ This will change the status of <strong>{targetProductName || `${actionCount} product${actionCount > 1 ? "s" : ""}`}</strong> to <strong>{selectedStatus}</strong>.
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button onClick={closeModal} className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]">
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              className="flex-1 rounded-lg bg-[#2dc088] px-4 py-2.5 text-xs font-semibold text-[#043b3b] hover:bg-[#24a375]"
            >
              Proceed
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Category modal */}
      <Dialog open={modal === "category"} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ccfbc3]">
                <AlertTriangle className="h-5 w-5 text-[#043b3b]" />
              </div>
              <div>
                <DialogTitle className="text-base">Change Category</DialogTitle>
                <DialogDescription className="text-xs mt-0.5">
                  Move {targetProductName ? `"${targetProductName}"` : `${actionCount} selected product${actionCount > 1 ? "s" : ""}`} to a different category.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="mt-4 space-y-2">
            <label className="text-xs font-medium text-[#6d9d87]">Select new category</label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.filter((c) => c !== "All").map((c) => (
                <button
                  key={c}
                  onClick={() => setSelectedCategory(c)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                    selectedCategory === c
                      ? "bg-[#043b3b] text-white ring-2 ring-[#2dc088]"
                      : "bg-[#f0f7f0] text-[#224c44] hover:bg-[#e0ebe4]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">
            ⚠️ This will move <strong>{targetProductName || `${actionCount} product${actionCount > 1 ? "s" : ""}`}</strong> to <strong>{selectedCategory}</strong>.
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button onClick={closeModal} className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]">
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              className="flex-1 rounded-lg bg-[#2dc088] px-4 py-2.5 text-xs font-semibold text-[#043b3b] hover:bg-[#24a375]"
            >
              Proceed
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Product Table */}
      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-[#f0f7f0]/50">
                  <th className="p-3 w-8">
                    <input
                      type="checkbox"
                      checked={selected.length === filtered.length && filtered.length > 0}
                      onChange={toggleAll}
                      className="h-3.5 w-3.5 rounded accent-[#2dc088]"
                    />
                  </th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider">Product</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider hidden md:table-cell">SKU</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider hidden lg:table-cell">Category</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider">Price</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider hidden sm:table-cell">Inventory</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider hidden lg:table-cell">Sales</th>
                  <th className="p-3 text-left text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider">Status</th>
                  <th className="p-3 text-right text-[11px] font-medium text-[#6d9d87] uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-border/50 last:border-0 hover:bg-[#f0f7f0]/30 transition group">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(p.id)}
                        onChange={() => toggleOne(p.id)}
                        className="h-3.5 w-3.5 rounded accent-[#2dc088]"
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0f7f0] text-lg flex-shrink-0">
                          {p.image}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#043b3b] truncate max-w-[180px]">{p.name}</p>
                          <p className="text-[10px] text-[#6d9d87]">{p.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-xs text-[#6d9d87] font-mono hidden md:table-cell">{p.sku}</td>
                    <td className="p-3 hidden lg:table-cell">
                      <span className="text-xs text-[#224c44]">{p.category}</span>
                    </td>
                    <td className="p-3">
                      <div>
                        <span className="text-xs font-semibold text-[#043b3b]">₹{p.price.toLocaleString()}</span>
                        {p.salePrice && (
                          <span className="block text-[10px] text-[#2dc088]">Sale: ₹{p.salePrice.toLocaleString()}</span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 hidden sm:table-cell">
                      <span className={`text-xs font-medium ${p.stock === 0 ? "text-red-500" : p.stock <= 5 ? "text-amber-600" : "text-[#224c44]"}`}>
                        {p.stock === 0 ? "Out of stock" : `${p.stock} units`}
                      </span>
                    </td>
                    <td className="p-3 hidden lg:table-cell">
                      <span className="text-xs text-[#224c44]">{p.sales}</span>
                    </td>
                    <td className="p-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="p-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6d9d87] opacity-0 group-hover:opacity-100 hover:bg-[#f0f7f0] transition">
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem asChild className="text-xs gap-2">
                            <Link to={`/seller/products/${p.id}/edit`}><Pencil className="h-3 w-3" /> Edit</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-xs gap-2"><Copy className="h-3 w-3" /> Duplicate</DropdownMenuItem>
                          <DropdownMenuItem className="text-xs gap-2"><Eye className="h-3 w-3" /> Preview</DropdownMenuItem>
                          <DropdownMenuItem className="text-xs gap-2"><Share2 className="h-3 w-3" /> Share</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {p.status === "Archived" ? (
                            <DropdownMenuItem onClick={() => openRowModal("archive", p.id)} className="text-xs gap-2"><Archive className="h-3 w-3" /> Unarchive</DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => openRowModal("archive", p.id)} className="text-xs gap-2"><Archive className="h-3 w-3" /> Archive</DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => openRowModal("delete", p.id)} className="text-xs gap-2 text-red-600"><Trash2 className="h-3 w-3" /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Empty state */}
          {filtered.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-sm text-[#6d9d87]">No products match your filters</p>
              <button onClick={clearFilters} className="mt-2 text-xs font-medium text-[#2dc088] hover:underline">Clear filters</button>
            </div>
          )}

          {/* Footer with count */}
          {filtered.length > 0 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <span className="text-xs text-[#6d9d87]">Showing {filtered.length} of {PRODUCTS.length} products</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatusBadge({ status }: { status: ProductStatus }) {
  const styles: Record<ProductStatus, string> = {
    Published: "bg-[#ccfbc3] text-[#043b3b]",
    Draft: "bg-amber-50 text-amber-700",
    "Out of Stock": "bg-red-50 text-red-600",
    Archived: "bg-blue-50 text-blue-600",
  };
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${styles[status]}`}>{status}</span>;
}
