import type { Product as PulseProduct } from "@/templates/pulse/types";
import type { Product as AetherProduct } from "@/templates/aether/types";
import type { StorefrontProduct } from "@/lib/storefront-types";

export type RenderPulseProduct = PulseProduct & { slug: string };
export type RenderAetherProduct = AetherProduct & { slug: string };
export type RenderProduct = RenderPulseProduct | RenderAetherProduct;

const toImages = (p: StorefrontProduct): string[] => {
  if (p.images.length > 0) return p.images;
  return p.image ? [p.image] : [];
};

export function toPulseProduct(p: StorefrontProduct): RenderPulseProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: p.price,
    originalPrice: p.originalPrice > p.price ? p.originalPrice : undefined,
    discount: p.discount > 0 ? p.discount : undefined,
    rating: p.rating,
    reviewCount: p.reviewCount,
    category: p.category,
    image: p.image ?? "",
    hoverImage: p.hoverImage ?? p.image ?? "",
    images: toImages(p),
    description: p.description ?? "",
    colors: [],
    sizes: [],
    inStock: p.inStock,
  };
}

export function toAetherProduct(p: StorefrontProduct): RenderAetherProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: p.price,
    originalPrice: p.originalPrice > p.price ? p.originalPrice : undefined,
    rating: p.rating,
    reviewCount: p.reviewCount,
    image: p.image ?? "",
    hoverImage: p.hoverImage ?? p.image ?? "",
    images: toImages(p),
    description: p.description ?? "",
    category: p.category,
    tags: [],
    variants: [],
    reviews: [],
  };
}
