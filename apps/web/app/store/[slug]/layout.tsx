import type { ReactNode } from "react";
import { StorefrontProvider } from "@/components/storefront/storefront-context";

export default async function StoreLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <StorefrontProvider slug={slug}>{children}</StorefrontProvider>;
}
