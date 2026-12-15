import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StorefrontProvider } from "@/components/storefront/storefront-context";
import {
  fetchStorefrontCatalog,
  fetchStorefrontData,
} from "@/lib/server-catalog";
import { truncateDescription } from "@/lib/storefront-server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await fetchStorefrontData(slug);
  const store = storefront?.store;

  if (!store) {
    return {
      title: "Store | Marketly",
      description: "Shop independent stores on Marketly.",
    };
  }

  const description =
    truncateDescription(store.description) ??
    `Shop ${store.name} on Marketly - browse products, deals and more.`;

  return {
    title: {
      default: `${store.name} | Marketly`,
      template: `%s | ${store.name} | Marketly`,
    },
    description,
    icons: store.logo
      ? {
          icon: store.logo,
          shortcut: store.logo,
          apple: store.logo,
        }
      : undefined,
  };
}

export default async function StoreLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [initialStorefront, initialCatalog] = await Promise.all([
    fetchStorefrontData(slug),
    fetchStorefrontCatalog(slug),
  ]);

  return (
    <StorefrontProvider
      slug={slug}
      initialStorefront={initialStorefront}
      initialCatalog={initialCatalog}
    >
      {children}
    </StorefrontProvider>
  );
}
