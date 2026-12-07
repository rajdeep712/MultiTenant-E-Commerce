"use client";

import { useMemo } from "react";
import { Loader2 } from "lucide-react";

import ProductDetailsView from "@/templates/pulse/pages/ProductDetailsView";
import { useStoreProduct } from "@/hooks/use-storefront";
import { StorefrontChrome } from "../storefront-chrome";
import { useStorefrontContext } from "../storefront-context";
import { toPulseProduct, type RenderPulseProduct } from "../product-mapper";

export default function PulseProductView({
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
    () => (data?.product ? toPulseProduct(data.product) : null),
    [data],
  );
  const related = useMemo(
    () => (data?.related ?? []).map(toPulseProduct),
    [data],
  );

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <StorefrontChrome part="top" />
      {loading ? (
        <div className="py-40 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : notFound || !product ? (
        <div className="py-40 text-center px-6">
          <p className="text-lg font-semibold text-gray-900">
            Product not found
          </p>
          <p className="text-sm text-gray-500 mt-1">
            {error ?? "This product is no longer available."}
          </p>
          <button
            onClick={ctx.goShop}
            className="mt-4 px-5 py-2.5 rounded-full bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors"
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
          onAddToCart={(p, quantity, color, size) =>
            ctx.addToCart(p as RenderPulseProduct, quantity, { color, size })
          }
          onToggleWishlist={(p, event) =>
            ctx.toggleWishlist(p as RenderPulseProduct, event)
          }
          onProductClick={(p) =>
            ctx.goProduct((p as RenderPulseProduct).slug)
          }
        />
      )}
      <StorefrontChrome part="bottom" />
    </div>
  );
}
