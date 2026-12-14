import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductDetailPage } from "@/components/marketplace/product-detail-page";

export const metadata: Metadata = {
  title: "Product | Marketly",
  description: "View product details, specifications, and customer reviews.",
};

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={null}>
      <ProductDetailPage slug={slug} />
    </Suspense>
  );
}
