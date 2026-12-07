"use client";

import { getTemplateRenderer } from "./template-renderer";
import { useStorefrontContext } from "./storefront-context";

export function StorefrontChrome({ part }: { part: "top" | "bottom" }) {
  const { layout, store, products } = useStorefrontContext();
  const Renderer = getTemplateRenderer(store.template);

  return (
    <Renderer
      layout={layout}
      store={store}
      products={products}
      mode="chrome"
      chromePart={part}
    />
  );
}
