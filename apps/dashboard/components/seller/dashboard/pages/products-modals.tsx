"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  Check,
  FolderTree,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import type { ProductListStatus } from "@/lib/dashboard-types";
import { PRODUCT_STATUS_META } from "./product-status";
import { useProducts } from "./products-context";

const STATUS_ORDER: ProductListStatus[] = [
  "PUBLISHED",
  "DRAFT",
  "OUT_OF_STOCK",
  "ARCHIVED",
];

export function ProductsModals() {
  const {
    modal,
    confirmText,
    setConfirmText,
    selectedStatus,
    setSelectedStatus,
    selectedCategory,
    setSelectedCategory,
    handleConfirmAction,
    closeModal,
    actionCount,
    targetProductName,
    isUnarchive,
    working,
    categories,
  } = useProducts();
  const [categoryQuery, setCategoryQuery] = useState("");

  useEffect(() => {
    if (modal === "category") setCategoryQuery("");
  }, [modal]);

  const filteredCategories = useMemo(() => {
    const query = categoryQuery.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter((category) => {
      const label = `${category.parentName ?? ""} ${category.name}`;
      return label.toLowerCase().includes(query);
    });
  }, [categories, categoryQuery]);

  const targetLabel = targetProductName
    ? `"${targetProductName}"`
    : `${actionCount} selected product${actionCount === 1 ? "" : "s"}`;

  const selectedCategoryLabel = useMemo(() => {
    const category = categories.find((row) => row.id === selectedCategory);
    if (!category) return "No category selected";
    return category.parentName
      ? `${category.parentName} / ${category.name}`
      : category.name;
  }, [categories, selectedCategory]);

  return (
    <>
      <Dialog
        open={modal === "delete"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base">
                  Delete {targetLabel}?
                </DialogTitle>
                <DialogDescription className="mt-1 text-xs leading-relaxed">
                  This permanently removes the product and its inventory
                  records. Existing order history is preserved.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="mt-4 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Type <span className="font-bold text-destructive">DELETE</span>{" "}
              to confirm
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              placeholder="DELETE"
              autoComplete="off"
              className="input-field text-center font-mono tracking-wider"
            />
          </div>

          <DialogFooter className="mt-4 gap-2">
            <button
              onClick={closeModal}
              disabled={working}
              className="rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-background disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={confirmText !== "DELETE" || working}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-destructive px-4 py-2.5 text-xs font-semibold text-destructive-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {working && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Delete
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={modal === "archive"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Archive className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base">
                  {isUnarchive ? "Unarchive" : "Archive"} {targetLabel}?
                </DialogTitle>
                <DialogDescription className="mt-1 text-xs leading-relaxed">
                  {isUnarchive
                    ? "The product will be restored as a draft, hidden from buyers until it is published."
                    : "The product will be hidden from the storefront. You can restore it to draft at any time."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="mt-4 space-y-2">
            <label className="text-xs font-medium text-foreground">
              Type{" "}
              <span className="font-bold text-foreground">
                {isUnarchive ? "UNARCHIVE" : "ARCHIVE"}
              </span>{" "}
              to confirm
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              placeholder={isUnarchive ? "UNARCHIVE" : "ARCHIVE"}
              autoComplete="off"
              className="input-field text-center font-mono tracking-wider"
            />
          </div>

          <DialogFooter className="mt-4 gap-2">
            <button
              onClick={closeModal}
              disabled={working}
              className="rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-background disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={
                confirmText !== (isUnarchive ? "UNARCHIVE" : "ARCHIVE") ||
                working
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 py-2.5 text-xs font-semibold text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {working && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isUnarchive ? "Unarchive" : "Archive"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={modal === "status"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-foreground">
                <RefreshCw className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base">
                  Change product status
                </DialogTitle>
                <DialogDescription className="mt-1 text-xs leading-relaxed">
                  Choose the new status for {targetLabel}. Storefront visibility
                  updates immediately.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="mt-4 space-y-2">
            <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              New status
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              {STATUS_ORDER.map((status) => {
                const meta = PRODUCT_STATUS_META[status];
                const Icon = meta.icon;
                const selected = selectedStatus === status;

                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setSelectedStatus(status)}
                    className={`relative rounded-xl border p-3 text-left transition ${
                      selected
                        ? meta.selectedClassName
                        : "border-border bg-background text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      <span className="text-xs font-semibold">{meta.label}</span>
                      {selected && (
                        <Check className="ml-auto h-3.5 w-3.5" />
                      )}
                    </div>
                    <p className="mt-1.5 text-[10px] leading-relaxed opacity-75">
                      {meta.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-border bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
            {targetLabel} will be set to{" "}
            <strong className="text-foreground">
              {PRODUCT_STATUS_META[selectedStatus].label}
            </strong>
            . Published items with zero inventory stay out of stock.
          </div>

          <DialogFooter className="mt-4 gap-2">
            <button
              onClick={closeModal}
              disabled={working}
              className="rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-background disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={working}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {working && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Update status
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={modal === "category"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <FolderTree className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base">
                  Change product category
                </DialogTitle>
                <DialogDescription className="mt-1 text-xs leading-relaxed">
                  Move {targetLabel} to a different category.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="mt-4 space-y-2">
            <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              New category
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
              <Search className="h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={categoryQuery}
                onChange={(event) => setCategoryQuery(event.target.value)}
                placeholder="Search categories..."
                className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/60"
              />
            </div>

            <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-border bg-background p-1.5">
              {filteredCategories.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                  No categories found.
                </p>
              ) : (
                filteredCategories.map((category) => {
                  const selected = selectedCategory === category.id;

                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setSelectedCategory(category.id)}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left transition ${
                        selected
                          ? "bg-accent/15 text-foreground ring-1 ring-accent/40"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <FolderTree className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium">
                          {category.name}
                        </span>
                        {category.parentName && (
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {category.parentName}
                          </span>
                        )}
                      </span>
                      {selected && (
                        <Check className="h-3.5 w-3.5 flex-shrink-0 text-accent-foreground" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 p-3 text-xs">
            <span className="text-muted-foreground">Selected category</span>
            <strong className="truncate text-right text-foreground">
              {selectedCategoryLabel}
            </strong>
          </div>

          <DialogFooter className="mt-4 gap-2">
            <button
              onClick={closeModal}
              disabled={working}
              className="rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-background disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={!selectedCategory || working}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {working && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Update category
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
