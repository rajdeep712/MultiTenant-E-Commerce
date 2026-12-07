"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

type ShopView = ComponentType<Record<string, never>>;
type ProductView = ComponentType<{ productSlug: string }>;

const SHOP_VIEWS: Record<string, ShopView> = {
  pulse: dynamic(() => import("./shop-pulse")),
  aether: dynamic(() => import("./shop-aether")),
};

const PRODUCT_VIEWS: Record<string, ProductView> = {
  pulse: dynamic(() => import("./product-pulse")),
  aether: dynamic(() => import("./product-aether")),
};

export function getStoreShopView(template: string): ShopView {
  return SHOP_VIEWS[template] ?? SHOP_VIEWS.pulse;
}

export function getStoreProductView(template: string): ProductView {
  return PRODUCT_VIEWS[template] ?? PRODUCT_VIEWS.pulse;
}
