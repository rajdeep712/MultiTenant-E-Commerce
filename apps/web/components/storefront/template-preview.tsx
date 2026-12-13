"use client";

import { useMemo } from "react";
import { StorefrontStaticProvider } from "./storefront-context";
import { StorefrontView } from "./storefront-view";
import type { StorefrontProduct, StorefrontStore } from "@/lib/storefront-types";
import { PRESETS as PULSE_PRESETS } from "@/templates/pulse/data";
import { PRESETS as AETHER_PRESETS } from "@/templates/aether/data";

const demoProduct = (product: any, index: number): StorefrontProduct => {
  const id = product.id ?? `demo-${index}`;
  const variants =
    Array.isArray(product.storefrontVariants) &&
    product.storefrontVariants.length > 0
      ? product.storefrontVariants
      : [
          {
            variantId: `${id}-default`,
            sku: id,
            name: "Default",
            variantType: null,
            variantValue: null,
            sellingPrice: product.price ?? 0,
            actualPrice: product.originalPrice ?? product.price ?? 0,
            discountPercent: product.discount ?? 0,
            returnPeriodDays: 0,
            variantStatus: "IN_STOCK",
            quantity: 99,
            image: product.image ?? null,
          },
        ];

  return {
    id,
    slug: id,
    name: product.name ?? "Demo product",
    price: product.price ?? 0,
    originalPrice: product.originalPrice ?? product.price ?? 0,
    discount: product.discount ?? 0,
    rating: product.rating ?? 0,
    reviewCount: product.reviewCount ?? 0,
    category: product.category ?? "",
    image: product.image ?? null,
    hoverImage: product.hoverImage ?? product.image ?? null,
    images:
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.image
          ? [product.image]
          : [],
    description: product.description ?? null,
    inStock: product.inStock !== false,
    variants,
  };
};

export function TemplatePreview({
  template,
  preset,
}: {
  template?: string;
  preset?: string;
}) {
  const demo = useMemo(() => {
    const templateKey = template === "aether" ? "aether" : "pulse";
    const presets =
      templateKey === "aether" ? AETHER_PRESETS : PULSE_PRESETS;
    const presetKey =
      preset && preset in presets ? preset : Object.keys(presets)[0];
    const data = (presets as Record<string, any>)[presetKey];

    const store: StorefrontStore = {
      id: `template-${templateKey}`,
      name: templateKey === "aether" ? "Aether" : "Pulse",
      slug: `template-${templateKey}`,
      description: null,
      logo: null,
      banner: data?.heroImage ?? null,
      categories: (data?.categories ?? []).map(
        (category: { name?: string }) => category.name ?? "",
      ),
      template: templateKey,
      preset: presetKey,
    };

    const products = (data?.products ?? []).map(demoProduct);

    return { store, products };
  }, [template, preset]);

  return (
    <StorefrontStaticProvider store={demo.store} products={demo.products}>
      <div className="pointer-events-none select-none" inert>
        <StorefrontView />
      </div>
    </StorefrontStaticProvider>
  );
}
