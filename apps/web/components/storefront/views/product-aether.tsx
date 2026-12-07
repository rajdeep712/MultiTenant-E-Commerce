"use client";

import { useMemo } from "react";
import { Loader2 } from "lucide-react";

import ProductDetailsView from "@/templates/aether/pages/ProductDetailsView";
import { useStoreProduct } from "@/hooks/use-storefront";
import { StorefrontChrome } from "../storefront-chrome";
import { useStorefrontContext } from "../storefront-context";
import { toAetherProduct, type RenderAetherProduct } from "../product-mapper";

export default function AetherProductView({
  productSlug,
}: {
  productSlug: string;
}) {
  const ctx = useStorefrontContext();
  const { data, loading, notFound, error } = useStoreProduct(
    ctx.slug,
    productSlug,
  );

  const product = useMemo(
    () => (data?.product ? toAetherProduct(data.product) : null),
    [data],
  );
  const related = useMemo(
    () => (data?.related ?? []).map(toAetherProduct),
    [data],
  );

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#0B0805]">
      <StorefrontChrome part="top" />
      {loading ? (
        <div className="py-40 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#9A9186]" />
        </div>
      ) : notFound || !product ? (
        <div className="py-40 text-center px-6">
          <p className="text-lg font-semibold text-[#0B0805]">
            Product not found
          </p>
          <p className="text-sm text-[#9A9186] mt-1">
            {error ?? "This product is no longer available."}
          </p>
          <button
            onClick={ctx.goShop}
            className="mt-4 px-5 py-2.5 rounded-full bg-[#0B0805] text-white text-sm font-medium hover:bg-[#1a1611] transition-colors"
          >
            Back to shop
          </button>
        </div>
      ) : (
        <ProductDetailsView
          product={product}
          relatedProducts={related}
          wishlistIds={ctx.wishlistIds}
          onBack={ctx.goShop}
          onAddToCart={(p, quantity, selectedVariants) =>
            ctx.addToCart(p as RenderAetherProduct, quantity, {
              selectedVariants,
            })
          }
          onToggleWishlist={(p, event) =>
            ctx.toggleWishlist(p as RenderAetherProduct, event)
          }
          onProductClick={(p) =>
            ctx.goProduct((p as RenderAetherProduct).slug)
          }
        />
      )}
      <StorefrontChrome part="bottom" />
    </div>
  );
}
