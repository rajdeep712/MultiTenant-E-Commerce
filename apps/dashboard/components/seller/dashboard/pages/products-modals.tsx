"use client";

import { Trash2, Archive, AlertTriangle } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { CATEGORIES, type ProductStatus } from "@/temp/seller-dashboard-data";
import { useProducts } from "./products-context";

export function ProductsModals() {
  const {
    modal, targetProductId,
    confirmText, setConfirmText,
    selectedStatus, setSelectedStatus,
    selectedCategory, setSelectedCategory,
    handleConfirmAction, closeModal,
    actionCount, actionTargets,
    targetProduct, targetProductName, isUnarchive,
  } = useProducts();

  return (
    <>
      {/* Delete confirmation */}
      <Dialog
        open={modal === "delete"}
        onOpenChange={(open) => { if (!open) closeModal(); }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/15">
                <Trash2 className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <DialogTitle className="text-base">
                  Delete{" "}
                  {targetProductName
                    ? `"${targetProductName}"`
                    : `${actionCount} product${actionCount > 1 ? "s" : ""}`}
                  ?
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs">
                  This action cannot be undone.{" "}
                  {targetProductName
                    ? "This product"
                    : "The selected products"}{" "}
                  will be permanently removed.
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
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="input-field text-center font-mono tracking-wider"
            />
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button
              onClick={closeModal}
              className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={confirmText !== "DELETE"}
              className="flex-1 rounded-lg bg-destructive px-4 py-2.5 text-xs font-semibold text-destructive-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Delete {targetProductName ? "Product" : "Products"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Archive / Unarchive confirmation */}
      <Dialog
        open={modal === "archive"}
        onOpenChange={(open) => { if (!open) closeModal(); }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Archive className="h-5 w-5 text-foreground" />
              </div>
              <div>
                <DialogTitle className="text-base">
                  {isUnarchive ? "Unarchive" : "Archive"}{" "}
                  {targetProductName
                    ? `"${targetProductName}"`
                    : `${actionCount} product${actionCount > 1 ? "s" : ""}`}
                  ?
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs">
                  {isUnarchive
                    ? "This product will be restored and set to Draft status."
                    : "Archived products won't appear in your store but can be restored later."}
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
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={isUnarchive ? "UNARCHIVE" : "ARCHIVE"}
              className="input-field text-center font-mono tracking-wider"
            />
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button
              onClick={closeModal}
              className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              disabled={
                confirmText !== (isUnarchive ? "UNARCHIVE" : "ARCHIVE")
              }
              className="flex-1 rounded-lg bg-foreground px-4 py-2.5 text-xs font-semibold text-background hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isUnarchive ? "Unarchive" : "Archive"}{" "}
              {targetProductName ? "Product" : "Products"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Status modal */}
      <Dialog
        open={modal === "status"}
        onOpenChange={(open) => { if (!open) closeModal(); }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15">
                <AlertTriangle className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <DialogTitle className="text-base">
                  Change Status
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs">
                  Update the status of{" "}
                  {targetProductName
                    ? `"${targetProductName}"`
                    : `${actionCount} selected product${actionCount > 1 ? "s" : ""}`}
                  .
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="mt-4 space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Select new status
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["Published", "Draft", "Out of Stock", "Archived"] as ProductStatus[]).map(
                (s) => (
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
                ),
              )}
            </div>
          </div>
          <div className="mt-3 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
            ⚠️ This will change the status of{" "}
            <strong className="text-foreground">
              {targetProductName ||
                `${actionCount} product${actionCount > 1 ? "s" : ""}`}
            </strong>{" "}
            to{" "}
            <strong className="text-foreground">{selectedStatus}</strong>.
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button
              onClick={closeModal}
              className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              className="flex-1 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground hover:opacity-90"
            >
              Proceed
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Category modal */}
      <Dialog
        open={modal === "category"}
        onOpenChange={(open) => { if (!open) closeModal(); }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15">
                <AlertTriangle className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <DialogTitle className="text-base">
                  Change Category
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs">
                  Move{" "}
                  {targetProductName
                    ? `"${targetProductName}"`
                    : `${actionCount} selected product${actionCount > 1 ? "s" : ""}`}{" "}
                  to a different category.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="mt-4 space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Select new category
            </label>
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
            ⚠️ This will move{" "}
            <strong className="text-foreground">
              {targetProductName ||
                `${actionCount} product${actionCount > 1 ? "s" : ""}`}
            </strong>{" "}
            to{" "}
            <strong className="text-foreground">{selectedCategory}</strong>.
          </div>
          <DialogFooter className="mt-4 gap-2">
            <button
              onClick={closeModal}
              className="flex-1 rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmAction}
              className="flex-1 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground hover:opacity-90"
            >
              Proceed
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
