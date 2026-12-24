import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductDetailPage } from "@/components/marketplace/product-detail-page";
import {
  fetchMarketplaceProduct,
  fetchMarketplaceProductReviews,
} from "@/lib/server-catalog";
import { truncateDescription } from "@/lib/storefront-server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await fetchMarketplaceProduct(slug);

  if (!detail) {
    return {
      title: "Product | Marketly",
      description: "View product details, specifications, and customer reviews.",
    };
  }

  const metaTitle = detail.seoTitle?.trim() || detail.title;
  const metaDescription =
    detail.seoDescription?.trim() ||
    truncateDescription(detail.description) ||
    `Buy ${detail.title} from ${detail.store.name} on Marketly.`;

  return {
    // The root layout template appends "| Marketly".
    title: `${metaTitle} | ${detail.store.name}`,
    description: metaDescription,
    alternates: { canonical: `/products/${detail.slug}` },
    openGraph: {
      title: `${metaTitle} | ${detail.store.name} | Marketly`,
      description: metaDescription,
      images: detail.variants[0]?.images[0]?.url
        ? [detail.variants[0].images[0].url]
        : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [initialProduct, initialReviews] = await Promise.all([
    fetchMarketplaceProduct(slug),
    fetchMarketplaceProductReviews(slug),
  ]);

  return (
    <Suspense fallback={null}>
      <ProductDetailPage
        key={slug}
        slug={slug}
        initialProduct={initialProduct}
        initialReviews={initialReviews}
      />
    </Suspense>
  );
}
