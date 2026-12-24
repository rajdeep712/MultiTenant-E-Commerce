"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import ProductDetailsView from "@/templates/aether/pages/ProductDetailsView";
import { useMarketplaceProduct } from "@/hooks/use-marketplace";
import { useProductReviews } from "@/hooks/use-product-reviews";
import { useStoreProduct } from "@/hooks/use-storefront";
import { useAuthStore } from "@/stores/auth-store";
import { trackEvent } from "@/lib/analytics";
import { ReviewDialog } from "@/components/marketplace/review-dialog";
import type { MarketplaceProductDetail } from "@/lib/marketplace-types";
import type { ReviewFeed } from "@/lib/review-types";
import type {
  StorefrontProduct,
  StorefrontProductDetail,
} from "@/lib/storefront-types";
import { StorefrontChrome } from "../storefront-chrome";
import { useStorefrontContext } from "../storefront-context";
import {
  toAetherProduct,
  variantExtrasFromDetail,
  type RenderAetherProduct,
} from "../product-mapper";

export default function AetherProductView({
  productSlug,
  initialProduct = null,
  initialMarketplaceProduct = null,
}: {
  productSlug: string;
  initialProduct?: StorefrontProductDetail | null;
  initialMarketplaceProduct?: MarketplaceProductDetail | null;
}) {
  const ctx = useStorefrontContext();
  const { data, loading, notFound, error } = useStoreProduct(
    ctx.slug,
    productSlug,
    initialProduct,
  );
  const marketplace = useMarketplaceProduct(
    productSlug,
    initialMarketplaceProduct,
  );
  const isLoading = loading || marketplace.loading;

  useEffect(() => {
    if (!data?.product) return;
    trackEvent({
      storeId: ctx.store.id,
      type: "PRODUCT_VIEW",
      channel: "STOREFRONT",
      productGroupId: data.product.id,
      path: window.location.pathname,
    });
  }, [ctx.store.id, data?.product]);

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#0B0805]">
      <StorefrontChrome part="top" />
      {isLoading ? (
        <div className="py-40 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#9A9186]" />
        </div>
      ) : notFound || !data?.product ? (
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
        <AetherProductDetail
          product={data.product}
          related={data.related}
          detail={marketplace.data}
          productSlug={productSlug}
        />
      )}
      <StorefrontChrome part="bottom" />
    </div>
  );
}

function AetherProductDetail({
  product: storeProduct,
  related,
  detail,
  productSlug,
}: {
  product: StorefrontProduct;
  related: StorefrontProduct[];
  detail: MarketplaceProductDetail | null;
  productSlug: string;
}) {
  const ctx = useStorefrontContext();
  const [reviewOpen, setReviewOpen] = useState(false);
  const isLoggedIn = useAuthStore((state) => state.isAuthenticated);

  const product = useMemo(() => toAetherProduct(storeProduct), [storeProduct]);
  const relatedProducts = useMemo(() => related.map(toAetherProduct), [related]);
  const variantDetails = useMemo(
    () => variantExtrasFromDetail(detail),
    [detail],
  );

  const reviews = useProductReviews(productSlug, {
    rating: detail?.rating ?? storeProduct.rating,
    totalReviews: detail?.totalReviews ?? storeProduct.reviewCount,
    breakdown: detail?.ratingBreakdown ?? {},
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("review") !== "1") return;

    setReviewOpen(true);
    params.delete("review");
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}`,
    );
  }, []);

  const reviewFeed: ReviewFeed = {
    reviews: reviews.reviews,
    summary: reviews.summary,
    loading: reviews.loading,
    error: reviews.error,
    hasMore: reviews.hasMore,
    loadingMore: reviews.loadingMore,
    onLoadMore: () => void reviews.loadMore(),
    onReload: () => void reviews.reload(),
    onHelpful: reviews.markHelpful,
    isLoggedIn,
    onWrite: () => setReviewOpen(true),
  };

  return (
    <>
      <ProductDetailsView
        product={product}
        productSlug={productSlug}
        relatedProducts={relatedProducts}
        wishlistIds={ctx.wishlistIds}
        onBack={ctx.goShop}
        onAddToCart={(p, quantity, selectedVariants, variantId, sizeLabel) =>
          ctx.addToCart(p as RenderAetherProduct, quantity, {
            selectedVariants,
            variantId,
            sizeLabel,
          })
        }
        onToggleWishlist={(p, event) =>
          ctx.toggleWishlist(p as RenderAetherProduct, event)
        }
        onProductClick={(p) => ctx.goProduct((p as RenderAetherProduct).slug)}
        reviews={reviewFeed}
        variantDetails={variantDetails}
        warranty={detail?.warranty ?? null}
        manufacturer={detail?.manufacturer ?? null}
      />
      <ReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        slug={productSlug}
        productTitle={product.name}
        onSaved={reviews.addReview}
        returnUrl={`/store/${ctx.slug}/products/${productSlug}?review=1`}
      />
    </>
  );
}
