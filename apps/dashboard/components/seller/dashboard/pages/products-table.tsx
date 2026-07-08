"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  MoreHorizontal, Pencil, Copy, Eye, Share2, Archive, Trash2,
  Download, X,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge, PRODUCTS, STATUS_TABS } from "@/temp/seller-dashboard-data";
import { useProducts } from "./products-context";

export function ProductsTable() {
  const {
    tab, setTab,
    selected, toggleAll, toggleOne, clearSelection,
    filtered,
    setModal,
    openRowModal,
    clearFilters,
  } = useProducts();

  return (
    <>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex-wrap h-auto bg-muted p-0.5">
          {STATUS_TABS.map((t) => {
            const count =
              t.value === "all"
                ? PRODUCTS.length
                : PRODUCTS.filter((p) => p.status === t.value).length;
            return (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="gap-1 text-xs"
              >
                {t.label}{" "}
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
                onClick={() => setModal("status")}
                className="rounded-lg px-2.5 py-1 text-xs text-primary-foreground/80 transition hover:bg-white/10 hover:text-primary-foreground"
              >
                Change Status
              </button>
              <button
                onClick={() => setModal("category")}
                className="rounded-lg px-2.5 py-1 text-xs text-primary-foreground/80 transition hover:bg-white/10 hover:text-primary-foreground"
              >
                Change Category
              </button>
              <button className="rounded-lg px-2.5 py-1 text-xs text-primary-foreground/80 transition hover:bg-white/10 hover:text-primary-foreground">
                <Download className="mr-1 inline h-3 w-3" />
                Export
              </button>
              <button
                onClick={() => setModal("archive")}
                className="rounded-lg px-2.5 py-1 text-xs text-amber-300 transition hover:bg-white/10 hover:text-amber-200"
              >
                Archive
              </button>
              <button
                onClick={() => setModal("delete")}
                className="rounded-lg px-2.5 py-1 text-xs text-destructive transition hover:bg-white/10 hover:text-destructive/80"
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
                      checked={
                        selected.length === filtered.length &&
                        filtered.length > 0
                      }
                      onChange={toggleAll}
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
              <tbody>
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-border/50 last:border-0 transition hover:bg-muted/30 group"
                  >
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
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-muted text-lg">
                          {p.image}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[180px] truncate text-xs font-medium text-foreground">
                            {p.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {p.brand}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden p-3 font-mono text-xs text-muted-foreground md:table-cell">
                      {p.sku}
                    </td>
                    <td className="hidden p-3 lg:table-cell">
                      <span className="text-xs text-foreground">
                        {p.category}
                      </span>
                    </td>
                    <td className="p-3">
                      <div>
                        <span className="text-xs font-semibold text-foreground">
                          ₹{p.price.toLocaleString()}
                        </span>
                        {p.salePrice && (
                          <span className="block text-[10px] text-accent">
                            Sale: ₹{p.salePrice.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="hidden p-3 sm:table-cell">
                      <span
                        className={`text-xs font-medium ${
                          p.stock === 0
                            ? "text-destructive"
                            : "text-foreground"
                        }`}
                      >
                        {p.stock === 0 ? "Out of stock" : `${p.stock} units`}
                      </span>
                    </td>
                    <td className="hidden p-3 lg:table-cell">
                      <span className="text-xs text-foreground">
                        {p.sales}
                      </span>
                    </td>
                    <td className="p-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="p-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <button className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:bg-muted">
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          }
                        />
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem
                            render={
                              <Link href={`/products/${p.id}/edit`}>
                                <Pencil className="h-3 w-3" /> Edit
                              </Link>
                            }
                            className="gap-2 text-xs"
                          />
                          <DropdownMenuItem className="gap-2 text-xs">
                            <Copy className="h-3 w-3" /> Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 text-xs">
                            <Eye className="h-3 w-3" /> Preview
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 text-xs">
                            <Share2 className="h-3 w-3" /> Share
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {p.status === "Archived" ? (
                            <DropdownMenuItem
                              onClick={() => openRowModal("archive", p.id)}
                              className="gap-2 text-xs"
                            >
                              <Archive className="h-3 w-3" /> Unarchive
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() => openRowModal("archive", p.id)}
                              className="gap-2 text-xs"
                            >
                              <Archive className="h-3 w-3" /> Archive
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => openRowModal("delete", p.id)}
                            className="gap-2 text-xs text-destructive"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </DropdownMenuItem>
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
              <p className="text-sm text-muted-foreground">
                No products match your filters
              </p>
              <button
                onClick={() => clearFilters()}
                className="mt-2 text-xs font-medium text-accent hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}

          {filtered.length > 0 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <span className="text-xs text-muted-foreground">
                Showing {filtered.length} of {PRODUCTS.length} products
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
