"use client";

import { useState, useEffect } from "react";
import { ProductsProvider } from "./products-context";
import { ProductsToolbar } from "./products-toolbar";
import { ProductsTable } from "./products-table";
import { ProductsTableSkeleton } from "./products-table-skeleton";
import { ProductsModals } from "./products-modals";

const mockFetch = (delay = 1200): Promise<void> =>
  new Promise((r) => setTimeout(r, delay));

export function ProductsContent() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mockFetch().then(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="h-6 w-32 bg-muted rounded animate-pulse" />
            <div className="h-4 w-44 bg-muted rounded animate-pulse mt-1" />
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-24 bg-muted rounded-lg animate-pulse" />
            <div className="h-8 w-24 bg-muted rounded-lg animate-pulse" />
            <div className="h-8 w-24 bg-muted rounded-lg animate-pulse" />
            <div className="h-8 w-28 bg-accent/50 rounded-lg animate-pulse" />
          </div>
        </div>
        <div className="h-10 w-full bg-muted rounded-xl animate-pulse" />
        <div className="h-8 w-96 bg-muted rounded-lg animate-pulse" />
        <ProductsTableSkeleton />
      </div>
    );
  }

  return (
    <ProductsProvider>
      <div className="space-y-5">
        <ProductsToolbar />
        <ProductsTable />
        <ProductsModals />
      </div>
    </ProductsProvider>
  );
}
