import { StoreProductPage } from "@/components/storefront/views/product";

export default async function StoreProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>;
}) {
  const { productSlug } = await params;
  return <StoreProductPage productSlug={productSlug} />;
}
