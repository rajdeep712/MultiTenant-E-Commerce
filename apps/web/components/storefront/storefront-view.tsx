"use client";

import { getTemplateRenderer } from "./template-renderer";
import { useStorefrontContext } from "./storefront-context";

export function StorefrontView() {
  const { layout, store, products } = useStorefrontContext();
  const Renderer = getTemplateRenderer(store.template);

  return <Renderer layout={layout} store={store} products={products} />;
}
