"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Download, Search, Filter, FileSpreadsheet, X, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { api } from "@/lib/api";
import { useProducts } from "./products-context";

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

export function ProductsToolbar() {
  const {
    search, setSearch,
    showFilters, setShowFilters,
    filterCategory, setFilterCategory,
    filterBrand, setFilterBrand,
    filterMinPrice, setFilterMinPrice,
    filterMaxPrice, setFilterMaxPrice,
    categories, brands, counts, loading,
    clearFilters,
    tab,
    selected,
  } = useProducts();
  const [exporting, setExporting] = useState(false);

  const hasActiveFilters =
    filterCategory !== "All" ||
    filterBrand !== "All" ||
    filterMinPrice !== "" ||
    filterMaxPrice !== "";

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);

    try {
      const params = selected.length > 0
        ? { ids: selected.join(",") }
        : {
            ...(tab !== "all" ? { status: tab } : {}),
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(filterCategory !== "All" ? { categoryId: filterCategory } : {}),
            ...(filterBrand !== "All" ? { brand: filterBrand } : {}),
            ...(filterMinPrice ? { minPrice: Number(filterMinPrice) } : {}),
            ...(filterMaxPrice ? { maxPrice: Number(filterMaxPrice) } : {}),
          };

      const response = await api.get("/dashboard/products/export", {
        params,
        responseType: "blob",
      });

      const count = Number(response.headers["x-export-count"] ?? 0);

      if (count === 0) {
        toast.info("There are no products to export.");
        return;
      }

      const url = URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `products-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast.success(
        `Exported ${count.toLocaleString("en-IN")} product${count === 1 ? "" : "s"} to CSV.`,
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not export the products. Try again."),
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Products</h1>
          <p className="text-sm text-muted-foreground">
            {loading
              ? "Loading catalog..."
              : `${counts.all.toLocaleString("en-IN")} product${counts.all === 1 ? "" : "s"} in catalog`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/products/import-export"
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Bulk Upload
          </Link>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {selected.length > 0
              ? `Export CSV (${selected.length})`
              : "Export CSV"}
          </button>
          <Link
            href="/products/new"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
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
            <button
              onClick={() => setSearch("")}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
            showFilters
              ? "border-primary bg-primary/10 text-foreground"
              : "border-border text-foreground hover:bg-muted"
          }`}
        >
          <Filter className="h-3.5 w-3.5" /> Filters
          {hasActiveFilters && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
              !
            </span>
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
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                  Category
                </label>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="input-field mt-1 text-xs"
                >
                  <option value="All">All categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.parentName
                        ? `${category.parentName} / ${category.name}`
                        : category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                  Brand
                </label>
                <select
                  value={filterBrand}
                  onChange={(e) => setFilterBrand(e.target.value)}
                  className="input-field mt-1 text-xs"
                >
                  <option value="All">All brands</option>
                  {brands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                  Min Price (₹)
                </label>
                <input
                  type="number"
                  value={filterMinPrice}
                  onChange={(e) => setFilterMinPrice(e.target.value)}
                  placeholder="0"
                  className="input-field mt-1 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                  Max Price (₹)
                </label>
                <input
                  type="number"
                  value={filterMaxPrice}
                  onChange={(e) => setFilterMaxPrice(e.target.value)}
                  placeholder="99999"
                  className="input-field mt-1 text-xs"
                />
              </div>
              <div className="flex justify-end sm:col-span-2 lg:col-span-4">
                <button
                  onClick={clearFilters}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Clear filters
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
