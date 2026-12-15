import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductDetailPage } from "@/components/marketplace/product-detail-page";
import { fetchMarketplaceProduct } from "@/lib/server-catalog";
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

  return {
    title: `${detail.title} | Marketly`,
    description:
      truncateDescription(detail.description) ??
      `Buy ${detail.title} from ${detail.store.name} on Marketly.`,
    alternates: { canonical: `/products/${detail.slug}` },
    openGraph: {
      title: detail.title,
      description:
        truncateDescription(detail.description) ??
        `Buy ${detail.title} on Marketly.`,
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
  const initialProduct = await fetchMarketplaceProduct(slug);

  return (
    <Suspense fallback={null}>
      <ProductDetailPage slug={slug} initialProduct={initialProduct} />
    </Suspense>
  );
}
