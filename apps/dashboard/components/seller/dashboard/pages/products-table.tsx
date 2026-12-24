"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  Copy,
  Eye,
  Share2,
  Archive,
  Trash2,
  Download,
  Loader2,
  X,
  FolderTree,
  RefreshCw,
  Package,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import {
  PRODUCT_STATUS_TABS,
  ProductStatusBadge,
  type ProductStatusTab,
} from "./product-status";
import { deriveStockStatus, stockStatusLabel, stockStatusTone } from "@/lib/stock-status";
import { useProducts } from "./products-context";

function TableSkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, row) => (
        <tr key={row} className="border-b border-border/50 last:border-0">
          <td className="p-3">
            <Skeleton className="h-3.5 w-3.5 rounded" />
          </td>
          <td className="p-3">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-2.5 w-24" />
              </div>
            </div>
          </td>
          <td className="hidden p-3 md:table-cell">
            <Skeleton className="h-3 w-24" />
          </td>
          <td className="hidden p-3 lg:table-cell">
            <Skeleton className="h-3 w-28" />
          </td>
          <td className="p-3">
            <Skeleton className="h-3 w-16" />
          </td>
          <td className="hidden p-3 sm:table-cell">
            <Skeleton className="h-3 w-20" />
          </td>
          <td className="hidden p-3 lg:table-cell">
            <Skeleton className="h-3 w-10" />
          </td>
          <td className="p-3">
            <Skeleton className="h-6 w-24 rounded-full" />
          </td>
          <td className="p-3 text-right">
            <Skeleton className="ml-auto h-7 w-7 rounded-lg" />
          </td>
        </tr>
      ))}
    </>
  );
}

export function ProductsTable() {
  const {
    tab,
    setTab,
    selected,
    toggleAll,
    toggleOne,
    clearSelection,
    products,
    counts,
    loading,
    error,
    retry,
    page,
    limit,
    total,
    totalPages,
    setPage,
    setLimit,
    openRowModal,
    openBulkModal,
    openSheet,
    search,
    setSearch,
    filterCategory,
    filterBrand,
    filterMinPrice,
    filterMaxPrice,
    clearFilters,
    exporting,
    handleExport,
  } = useProducts();

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const toggleExpanded = (id: string) =>
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });

  const allSelected =
    products.length > 0 && selected.length === products.length;
  const hasQuery =
    Boolean(search) ||
    tab !== "all" ||
    filterCategory !== "All" ||
    filterBrand !== "All" ||
    filterMinPrice !== "" ||
    filterMaxPrice !== "";

  const resetView = () => {
    clearFilters();
    setSearch("");
    setTab("all");
  };

  return (
    <>
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as ProductStatusTab)}
      >
        <TabsList className="flex-wrap h-auto bg-muted p-0.5">
          {PRODUCT_STATUS_TABS.map((statusTab) => {
            const count =
              statusTab.value === "all"
                ? counts.all
                : counts[statusTab.value];
            return (
              <TabsTrigger
                key={statusTab.value}
                value={statusTab.value}
                className="gap-1 text-xs"
              >
                {statusTab.label}{" "}
                <span className="text-[10px] opacity-60">({count})</span>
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
              <span className="text-xs font-medium text-primary-foreground">
                {selected.length} selected
              </span>
              <div className="h-4 w-px bg-primary-foreground/20" />
              <button
                onClick={() => openBulkModal("status")}
                className="rounded-lg px-2.5 py-1 text-xs text-primary-foreground/80 transition hover:bg-white/10 hover:text-primary-foreground cursor-pointer"
              >
                Change Status
              </button>
              <button
                onClick={() => openBulkModal("category")}
                className="rounded-lg px-2.5 py-1 text-xs text-primary-foreground/80 transition hover:bg-white/10 hover:text-primary-foreground cursor-pointer"
              >
                Change Category
              </button>
              <button
                type="button"
                onClick={() => void handleExport()}
                disabled={exporting}
                className="cursor-pointer rounded-lg px-2.5 py-1 text-xs text-primary-foreground/80 transition hover:bg-white/10 hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exporting ? (
                  <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
                ) : (
                  <Download className="mr-1 inline h-3 w-3" />
                )}
                {exporting ? "Exporting..." : "Export"}
              </button>
              <button
                onClick={() => openBulkModal("archive")}
                className="rounded-lg px-2.5 py-1 text-xs text-amber-300 transition hover:bg-white/10 hover:text-amber-200 cursor-pointer"
              >
                Archive
              </button>
              <button
                onClick={() => openBulkModal("delete")}
                className="rounded-lg px-2.5 py-1 text-xs text-destructive transition hover:bg-white/10 hover:text-destructive/80 cursor-pointer"
              >
                Delete
              </button>
              <button
                onClick={clearSelection}
                className="ml-auto text-xs text-primary-foreground/60 hover:text-primary-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="w-8 p-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      disabled={products.length === 0}
                      className="h-3.5 w-3.5 rounded accent-accent"
                    />
                  </th>
                  <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Product
                  </th>
                  <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:table-cell">
                    SKU
                  </th>
                  <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                    Category
                  </th>
                  <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Price
                  </th>
                  <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
                    Inventory
                  </th>
                  <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                    Sales
                  </th>
                  <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Status
                  </th>
                  <th className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className={loading && products.length > 0 ? "opacity-60" : ""}>
                {loading && products.length === 0 ? (
                  <TableSkeletonRows />
                ) : (
                  products.map((product) => {
                    const sizes = product.sizes ?? [];
                    const hasSizes = sizes.length > 0;
                    const expanded = hasSizes && expandedIds.has(product.id);
                    const sizeTotal = sizes.reduce(
                      (sum, entry) => sum + entry.quantity,
                      0,
                    );
                    return (
                      <Fragment key={product.id}>
                        <tr
                          onClick={() => openSheet("edit", product.id)}
                          className="group cursor-pointer border-b border-border/50 transition last:border-0 hover:bg-muted/30"
                        >
                      <td
                        className="p-3"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selected.includes(product.id)}
                          onChange={() => toggleOne(product.id)}
                          className="h-3.5 w-3.5 rounded accent-accent"
                        />
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          {hasSizes ? (
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-controls={`product-sizes-${product.id}`}
                              aria-label={`${expanded ? "Collapse" : "Expand"} sizes for ${product.name}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                toggleExpanded(product.id);
                              }}
                              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground"
                            >
                              {expanded ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ) : (
                            <span
                              aria-hidden="true"
                              className="h-6 w-6 shrink-0"
                            />
                          )}
                          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                            {product.image ? (
                              <img
                                src={product.image}
                                alt=""
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p
                              title={product.name}
                              className="max-w-[210px] truncate text-xs font-medium text-foreground"
                            >
                              {product.name}
                            </p>
                            <p className="truncate text-[10px] text-muted-foreground">
                              {product.brand}
                              {product.variantValue
                                ? ` · ${product.variantValue}`
                                : ""}
                              {hasSizes
                                ? ` · ${sizes.length} ${sizes.length === 1 ? "size" : "sizes"}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden p-3 font-mono text-xs text-muted-foreground md:table-cell">
                        {product.sku}
                      </td>
                      <td className="hidden p-3 lg:table-cell">
                        <div>
                          <p className="text-xs text-foreground">
                            {product.categoryName}
                          </p>
                          {product.categoryGroupName && (
                            <p className="text-[10px] text-muted-foreground">
                              {product.categoryGroupName}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div>
                          <span className="text-xs font-semibold text-foreground">
                            ₹{product.price.toLocaleString("en-IN")}
                          </span>
                          {product.compareAtPrice > product.price && (
                            <span className="block text-[10px] text-muted-foreground line-through">
                              ₹{product.compareAtPrice.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="hidden p-3 sm:table-cell">
                        <span
                          className={`text-xs font-medium ${product.stock === 0
                            ? "text-red-600 dark:text-red-400"
                            : product.stock <= product.lowStockThreshold
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-foreground"
                            }`}
                        >
                          {product.stock === 0
                            ? "Out of stock"
                            : `${product.stock} units`}
                        </span>
                      </td>
                      <td className="hidden p-3 lg:table-cell">
                        <span className="text-xs text-foreground">
                          {product.sales.toLocaleString("en-IN")}
                        </span>
                      </td>
                      <td className="p-3">
                        <ProductStatusBadge status={product.status} />
                      </td>
                      <td
                        className="p-3 text-right"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <button className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:bg-muted focus-visible:opacity-100">
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                            }
                          />
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              onClick={() => openSheet("edit", product.id)}
                              className="gap-2 text-xs"
                            >
                              <Pencil className="h-3 w-3" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              render={
                                <Link
                                  href={`/products/new?groupId=${product.groupId}`}
                                >
                                  <Copy className="h-3 w-3" /> Duplicate
                                </Link>
                              }
                              className="gap-2 text-xs"
                            />
                            <DropdownMenuItem
                              onClick={() => openSheet("preview", product.id)}
                              className="gap-2 text-xs"
                            >
                              <Eye className="h-3 w-3" /> Preview
                            </DropdownMenuItem>
                            <DropdownMenuItem className="gap-2 text-xs">
                              <Share2 className="h-3 w-3" /> Share
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                openRowModal("status", product.id)
                              }
                              className="gap-2 text-xs"
                            >
                              <RefreshCw className="h-3 w-3" /> Change Status
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                openRowModal("category", product.id)
                              }
                              className="gap-2 text-xs"
                            >
                              <FolderTree className="h-3 w-3" /> Change Category
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                openRowModal("archive", product.id)
                              }
                              className="gap-2 text-xs"
                            >
                              <Archive className="h-3 w-3" />
                              {product.status === "ARCHIVED"
                                ? "Unarchive"
                                : "Archive"}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => openRowModal("delete", product.id)}
                              className="gap-2 text-xs text-destructive"
                            >
                              <Trash2 className="h-3 w-3" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                    {expanded && (
                      <tr className="border-b border-border/50 bg-muted/20 last:border-0">
                        <td colSpan={9} className="p-0">
                          <div
                            id={`product-sizes-${product.id}`}
                            className="px-4 py-3.5 sm:pl-16"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-semibold text-foreground">
                                  Size inventory
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {sizes.length} selected{" "}
                                  {sizes.length === 1 ? "size" : "sizes"} ·{" "}
                                  {sizeTotal} total{" "}
                                  {sizeTotal === 1 ? "unit" : "units"}
                                </p>
                              </div>
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {product.sku}
                              </span>
                            </div>
                            <div className="mt-2.5 overflow-x-auto rounded-xl border border-border bg-card">
                              <div className="min-w-[760px]">
                                <div className="grid grid-cols-[minmax(100px,1fr)_110px_110px_130px_130px_130px] gap-2 border-b border-border bg-muted/40 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                  <span>Size</span>
                                  <span>Selling price</span>
                                  <span>MRP</span>
                                  <span>Quantity</span>
                                  <span>Low stock alert</span>
                                  <span>Status</span>
                                </div>
                                {sizes.map((entry) => {
                                  const sizeStatus = deriveStockStatus(
                                    entry.quantity,
                                    entry.lowStockThreshold,
                                  );
                                  const sellingPrice =
                                    entry.sellingPrice ?? product.price;
                                  const actualPrice =
                                    entry.actualPrice ?? product.compareAtPrice;
                                  return (
                                    <div
                                      key={entry.label}
                                      className="grid grid-cols-[minmax(100px,1fr)_110px_110px_130px_130px_130px] items-center gap-2 border-b border-border/60 px-3 py-2 last:border-b-0"
                                    >
                                      <span className="truncate text-xs font-medium text-foreground">
                                        {entry.label}
                                      </span>
                                      <span className="text-xs font-medium text-foreground">
                                        ₹{sellingPrice.toLocaleString("en-IN")}
                                      </span>
                                      <span className="text-xs text-muted-foreground">
                                        {actualPrice > sellingPrice
                                          ? `₹${actualPrice.toLocaleString("en-IN")}`
                                          : "—"}
                                      </span>
                                      <span
                                        className={`text-xs font-medium ${
                                          entry.quantity === 0
                                            ? "text-red-600 dark:text-red-400"
                                            : entry.quantity <=
                                                entry.lowStockThreshold
                                              ? "text-amber-600 dark:text-amber-400"
                                              : "text-foreground"
                                        }`}
                                      >
                                        {entry.quantity === 0
                                          ? "Out of stock"
                                          : `${entry.quantity} units`}
                                      </span>
                                      <span className="text-xs text-muted-foreground">
                                        {entry.lowStockThreshold} units
                                      </span>
                                      <span
                                        className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${stockStatusTone[sizeStatus]}`}
                                      >
                                        {stockStatusLabel[sizeStatus]}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {error && products.length === 0 && !loading && (
            <div className="py-12 text-center">
              <p className="text-sm text-muted-foreground">
                Could not load products.
              </p>
              <button
                onClick={retry}
                className="mt-2 text-xs font-medium text-accent hover:underline"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && products.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-sm text-muted-foreground">
                No products match your filters.
              </p>
              {hasQuery && (
                <button
                  onClick={resetView}
                  className="mt-2 text-xs font-medium text-accent hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          <PaginationBar
            label="products"
            page={page}
            limit={limit}
            total={total}
            totalPages={totalPages}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        </CardContent>
      </Card>
    </>
  );
}
