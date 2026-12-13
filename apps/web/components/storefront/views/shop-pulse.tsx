"use client";

import { useMemo } from "react";

import ProductsPage from "@/templates/pulse/pages/ProductsPage";
import type { Product as PulseProduct } from "@/templates/pulse/types";
import { StorefrontChrome } from "../storefront-chrome";
import { useStorefrontContext } from "../storefront-context";
import {
  firstAvailableVariant,
  toPulseProduct,
  type RenderPulseProduct,
} from "../product-mapper";

export default function PulseShopView() {
  const ctx = useStorefrontContext();
  const products = useMemo(
    () => ctx.products.map(toPulseProduct),
    [ctx.products],
  );

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <StorefrontChrome part="top" />
      <ProductsPage
        products={products}
        wishlistIds={ctx.wishlistIds}
        onProductClick={(product) =>
          ctx.goProduct((product as RenderPulseProduct).slug)
        }
        onAddToCart={(product, event, variantId) => {
          event.stopPropagation();
          const mapped = product as RenderPulseProduct & PulseProduct;
          ctx.addToCart(mapped, 1, {
            color: mapped.colors?.[0],
            size: mapped.sizes?.[0],
            variantId:
              variantId ?? firstAvailableVariant(mapped)?.variantId,
          });
        }}
        onToggleWishlist={(product, event) =>
          ctx.toggleWishlist(product as RenderPulseProduct, event)
        }
      />
      <StorefrontChrome part="bottom" />
    </div>
  );
}
