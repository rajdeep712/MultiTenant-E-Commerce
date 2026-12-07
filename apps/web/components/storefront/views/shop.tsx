"use client";

import { useStorefrontContext } from "../storefront-context";
import { getStoreShopView } from "./registry";

export function StoreShopPage() {
  const { store } = useStorefrontContext();
  const View = getStoreShopView(store.template);
  return <View />;
}
