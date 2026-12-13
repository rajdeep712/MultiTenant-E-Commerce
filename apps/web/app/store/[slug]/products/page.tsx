import type { Metadata } from "next";
import { StoreShopPage } from "@/components/storefront/views/shop";
import { fetchStorefront } from "@/lib/storefront-server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await fetchStorefront(slug);
  const store = storefront?.store;

  return {
    title: "Products",
    description: store
      ? `Browse all products from ${store.name} on Marketly.`
      : "Browse store products on Marketly.",
  };
}

export default function StoreProductsPage() {
  return <StoreShopPage />;
}
