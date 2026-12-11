"use client";

import { ProductsProvider } from "./products-context";
import { ProductsToolbar } from "./products-toolbar";
import { ProductsTable } from "./products-table";
import { ProductsModals } from "./products-modals";
import { ProductDetailSheet } from "./product-detail-sheet";

export function ProductsContent() {
  return (
    <ProductsProvider>
      <div className="space-y-5">
        <ProductsToolbar />
        <ProductsTable />
        <ProductsModals />
        <ProductDetailSheet />
      </div>
    </ProductsProvider>
  );
}
