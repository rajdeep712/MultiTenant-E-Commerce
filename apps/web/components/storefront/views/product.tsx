"use client";

import type { MarketplaceProductDetail } from "@/lib/marketplace-types";
import type { StorefrontProductDetail } from "@/lib/storefront-types";
import { useStorefrontContext } from "../storefront-context";
import { getStoreProductView } from "./registry";

export function StoreProductPage({
  productSlug,
  initialProduct = null,
  initialMarketplaceProduct = null,
}: {
  productSlug: string;
  initialProduct?: StorefrontProductDetail | null;
  initialMarketplaceProduct?: MarketplaceProductDetail | null;
}) {
  const { store } = useStorefrontContext();
  const View = getStoreProductView(store.template);
  return (
    <View
      productSlug={productSlug}
      initialProduct={initialProduct}
      initialMarketplaceProduct={initialMarketplaceProduct}
    />
  );
}
