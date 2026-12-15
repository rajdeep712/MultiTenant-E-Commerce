import type { Metadata } from "next";
import { StoreProductPage } from "@/components/storefront/views/product";
import {
  fetchMarketplaceProduct,
  fetchStorefrontProduct,
} from "@/lib/server-catalog";
import { truncateDescription } from "@/lib/storefront-server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>;
}): Promise<Metadata> {
  const { slug, productSlug } = await params;
  const data = await fetchStorefrontProduct(slug, productSlug);
  const store = data?.store;
  const product = data?.product;

  if (!store || !product) {
    return {
      title: "Product",
      description: "View product details on Marketly.",
    };
  }

  return {
    title: product.name,
    description:
      truncateDescription(product.description) ??
      `Buy ${product.name} from ${store.name} on Marketly.`,
  };
}

export default async function StoreProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>;
}) {
  const { slug, productSlug } = await params;
  const [initialProduct, initialMarketplaceProduct] = await Promise.all([
    fetchStorefrontProduct(slug, productSlug),
    fetchMarketplaceProduct(productSlug),
  ]);

  return (
    <StoreProductPage
      productSlug={productSlug}
      initialProduct={initialProduct}
      initialMarketplaceProduct={initialMarketplaceProduct}
    />
  );
}
