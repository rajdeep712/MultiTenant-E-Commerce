"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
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
import { PRODUCTS, CATEGORIES, BRANDS, STATUS_TABS, type ProductStatus, StatusBadge } from "@/temp/seller-dashboard-data";

export function ProductsPage() {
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

  type ModalType = "delete" | "archive" | "status" | "category" | null;
  const [modal, setModal] = useState<ModalType>(null);
  const [confirmText, setConfirmText] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<ProductStatus>("Published");
  const [selectedCategory, setSelectedCategory] = useState("Electronics");
  const [targetProductId, setTargetProductId] = useState<string | null>(null);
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Products</h1>
          <p className="text-sm text-muted-foreground">{PRODUCTS.length} products in catalog</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Bulk Upload
          </button>
          <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted">
            <Upload className="h-3.5 w-3.5" /> Import CSV
          </button>
          <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <Link href="/seller/dashboard/products/new" className="flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90">
            <Plus className="h-3.5 w-3.5" /> Add Product
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, SKU, or tags..."
            className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
            showFilters ? "border-accent bg-accent/15 text-accent-foreground" : "border-border text-foreground hover:bg-muted"
          }`}
        >
          <Filter className="h-3.5 w-3.5" /> Filters
          {(filterCategory !== "All" || filterBrand !== "All" || filterMinPrice || filterMaxPrice) && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[9px] font-bold text-accent-foreground">!</span>
          )}
        </button>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="grid gap-3 rounded-xl border border-border bg-background p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">Category</label>
                <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="input-field mt-1 text-xs">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">Brand</label>
                <select value={filterBrand} onChange={(e) => setFilterBrand(e.target.value)} className="input-field mt-1 text-xs">
                  {BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">Min Price (₹)</label>
                <input type="number" value={filterMinPrice} onChange={(e) => setFilterMinPrice(e.target.value)} placeholder="0" className="input-field mt-1 text-xs" />
              </div>
              <div>
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">Max Price (₹)</label>
                <input type="number" value={filterMaxPrice} onChange={(e) => setFilterMaxPrice(e.target.value)} placeholder="99999" className="input-field mt-1 text-xs" />
              </div>
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <button onClick={clearFilters} className="text-xs font-medium text-muted-foreground hover:text-foreground">Clear filters</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted p-0.5 flex-wrap h-auto">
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

      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-primary px-4 py-2.5">
              <span className="text-xs font-medium text-primary-foreground">{selected.length} selected</span>
              <div className="h-4 w-px bg-primary-foreground/20" />
              <button onClick={() => setModal("status")} className="rounded-lg px-2.5 py-1 text-xs text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/10 transition">
                Change Status
              </button>
              <button onClick={() => setModal("category")} className="rounded-lg px-2.5 py-1 text-xs text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/10 transition">
                Change Category
              </button>
              <button className="rounded-lg px-2.5 py-1 text-xs text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/10 transition">
                <Download className="h-3 w-3 inline mr-1" />Export
              </button>
              <button onClick={() => setModal("archive")} className="rounded-lg px-2.5 py-1 text-xs text-amber-300 hover:text-amber-200 hover:bg-white/10 transition">
                Archive
              </button>
              <button onClick={() => setModal("delete")} className="rounded-lg px-2.5 py-1 text-xs text-destructive hover:text-destructive/80 hover:bg-white/10 transition">
                Delete
              </button>
              <button onClick={() => setSelected([])} className="ml-auto text-xs text-primary-foreground/60 hover:text-primary-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <Dialog open={modal === "delete"} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/15">
                <Trash2 className="h-5 w-5 text-destructive" />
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
            <label className="text-xs font-medium text-foreground">
              Type <span className="font-bold text-destructive">DELETE</span> to confirm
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
            <button onClick={closeModal} className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground hover:bg-muted">
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={confirmText !== "DELETE"}
              className="flex-1 rounded-lg bg-destructive text-destructive-foreground px-4 py-2.5 text-xs font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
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
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Archive className="h-5 w-5 text-foreground" />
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
            <label className="text-xs font-medium text-foreground">
              Type <span className="font-bold text-foreground">{isUnarchive ? "UNARCHIVE" : "ARCHIVE"}</span> to confirm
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
            <button onClick={closeModal} className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground hover:bg-muted">
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={confirmText !== (isUnarchive ? "UNARCHIVE" : "ARCHIVE")}
              className="flex-1 rounded-lg bg-foreground text-background px-4 py-2.5 text-xs font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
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
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15">
                <AlertTriangle className="h-5 w-5 text-accent-foreground" />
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
            <label className="text-xs font-medium text-muted-foreground">Select new status</label>
            <div className="grid grid-cols-2 gap-2">
              {(["Published", "Draft", "Out of Stock", "Archived"] as ProductStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedStatus(s)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                    selectedStatus === s
                      ? "bg-primary text-primary-foreground ring-2 ring-accent"
                      : "bg-muted text-foreground hover:bg-accent"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
            ⚠️ This will change the status of <strong className="text-foreground">{targetProductName || `${actionCount} product${actionCount > 1 ? "s" : ""}`}</strong> to <strong className="text-foreground">{selectedStatus}</strong>.
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button onClick={closeModal} className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground hover:bg-muted">
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              className="flex-1 rounded-lg bg-accent text-accent-foreground px-4 py-2.5 text-xs font-semibold hover:opacity-90"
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
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15">
                <AlertTriangle className="h-5 w-5 text-accent-foreground" />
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
            <label className="text-xs font-medium text-muted-foreground">Select new category</label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.filter((c) => c !== "All").map((c) => (
                <button
                  key={c}
                  onClick={() => setSelectedCategory(c)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                    selectedCategory === c
                      ? "bg-primary text-primary-foreground ring-2 ring-accent"
                      : "bg-muted text-foreground hover:bg-accent"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
            ⚠️ This will move <strong className="text-foreground">{targetProductName || `${actionCount} product${actionCount > 1 ? "s" : ""}`}</strong> to <strong className="text-foreground">{selectedCategory}</strong>.
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button onClick={closeModal} className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground hover:bg-muted">
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              className="flex-1 rounded-lg bg-accent text-accent-foreground px-4 py-2.5 text-xs font-semibold hover:opacity-90"
            >
              Proceed
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="p-3 w-8">
                    <input
                      type="checkbox"
                      checked={selected.length === filtered.length && filtered.length > 0}
                      onChange={toggleAll}
                      className="h-3.5 w-3.5 rounded accent-accent"
                    />
                  </th>
                  <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Product</th>
                  <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider hidden md:table-cell">SKU</th>
                  <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Category</th>
                  <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Price</th>
                  <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Inventory</th>
                  <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Sales</th>
                  <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                  <th className="p-3 text-right text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30 transition group">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(p.id)}
                        onChange={() => toggleOne(p.id)}
                        className="h-3.5 w-3.5 rounded accent-accent"
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-lg flex-shrink-0">
                          {p.image}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground truncate max-w-[180px]">{p.name}</p>
                          <p className="text-[10px] text-muted-foreground">{p.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-xs text-muted-foreground font-mono hidden md:table-cell">{p.sku}</td>
                    <td className="p-3 hidden lg:table-cell">
                      <span className="text-xs text-foreground">{p.category}</span>
                    </td>
                    <td className="p-3">
                      <div>
                        <span className="text-xs font-semibold text-foreground">₹{p.price.toLocaleString()}</span>
                        {p.salePrice && (
                          <span className="block text-[10px] text-accent">Sale: ₹{p.salePrice.toLocaleString()}</span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 hidden sm:table-cell">
                      <span className={`text-xs font-medium ${p.stock === 0 ? "text-destructive" : p.stock <= 5 ? "text-foreground" : "text-foreground"}`}>
                        {p.stock === 0 ? "Out of stock" : `${p.stock} units`}
                      </span>
                    </td>
                    <td className="p-3 hidden lg:table-cell">
                      <span className="text-xs text-foreground">{p.sales}</span>
                    </td>
                    <td className="p-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="p-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-muted transition">
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem asChild className="text-xs gap-2">
                            <Link href={`/seller/dashboard/products/${p.id}/edit`}><Pencil className="h-3 w-3" /> Edit</Link>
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
                          <DropdownMenuItem onClick={() => openRowModal("delete", p.id)} className="text-xs gap-2 text-destructive"><Trash2 className="h-3 w-3" /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filtered.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-sm text-muted-foreground">No products match your filters</p>
              <button onClick={clearFilters} className="mt-2 text-xs font-medium text-accent hover:underline">Clear filters</button>
            </div>
          )}

          {filtered.length > 0 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <span className="text-xs text-muted-foreground">Showing {filtered.length} of {PRODUCTS.length} products</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
