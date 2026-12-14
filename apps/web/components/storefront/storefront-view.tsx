"use client";

import { getTemplateRenderer } from "./template-renderer";
import { useStorefrontContext } from "./storefront-context";
import {
  StorefrontPageSkeleton,
  StorefrontState,
} from "./storefront-states";

export function StorefrontView() {
  const {
    layout,
    store,
    products,
    catalogLoading,
    catalogError,
    reloadCatalog,
  } = useStorefrontContext();
  const Renderer = getTemplateRenderer(store.template);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {catalogLoading && products.length === 0 ? (
        <StorefrontPageSkeleton />
      ) : catalogError && products.length === 0 ? (
        <StorefrontState
          tone="error"
          title="Could not load the products"
          description={catalogError}
          actionLabel="Try again"
          onAction={reloadCatalog}
        />
      ) : (
        <Renderer layout={layout} store={store} products={products} />
      )}
    </div>
  );
}
