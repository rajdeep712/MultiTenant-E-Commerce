"use client";

import { useStorefrontContext } from "../storefront-context";
import { getStoreProductView } from "./registry";

export function StoreProductPage({ productSlug }: { productSlug: string }) {
  const { store } = useStorefrontContext();
  const View = getStoreProductView(store.template);
  return <View productSlug={productSlug} />;
}
