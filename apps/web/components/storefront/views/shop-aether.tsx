"use client";

import { useMemo } from "react";

import ProductsPage from "@/templates/aether/pages/ProductsPage";
import { StorefrontChrome } from "../storefront-chrome";
import { useStorefrontContext } from "../storefront-context";
import {
  firstAvailableVariant,
  toAetherProduct,
  type RenderAetherProduct,
} from "../product-mapper";

const defaultVariants = (
  product: RenderAetherProduct,
): Record<string, string> =>
  product.variants.reduce(
    (acc, variant) => ({ ...acc, [variant.name]: variant.options[0] }),
    {} as Record<string, string>,
  );

export default function AetherShopView() {
  const ctx = useStorefrontContext();
  const products = useMemo(
    () => ctx.products.map(toAetherProduct),
    [ctx.products],
  );

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#0B0805]">
      <StorefrontChrome part="top" />
      <ProductsPage
        products={products}
        wishlistIds={ctx.wishlistIds}
        onProductClick={(product) =>
          ctx.goProduct((product as RenderAetherProduct).slug)
        }
        onAddToCart={(product, event, variantId) => {
          event.stopPropagation();
          const mapped = product as RenderAetherProduct;
          ctx.addToCart(mapped, 1, {
            selectedVariants: defaultVariants(mapped),
            variantId: variantId ?? firstAvailableVariant(mapped)?.variantId,
          });
        }}
        onToggleWishlist={(product, event) =>
          ctx.toggleWishlist(product as RenderAetherProduct, event)
        }
        selectedCategoryFilter={null}
        onClearCategoryFilter={() => {}}
      />
      <StorefrontChrome part="bottom" />
    </div>
  );
}
