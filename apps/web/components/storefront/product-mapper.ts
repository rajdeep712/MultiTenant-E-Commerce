import type { Product as PulseProduct } from "@/templates/pulse/types";
import type { Product as AetherProduct } from "@/templates/aether/types";
import type {
  StorefrontProduct,
  StorefrontProductVariant,
  StorefrontVariantExtra,
} from "@/lib/storefront-types";
import type { MarketplaceProductDetail } from "@/lib/marketplace-types";

export type RenderPulseProduct = PulseProduct & { slug: string };
export type RenderAetherProduct = AetherProduct & { slug: string };
export type RenderProduct = RenderPulseProduct | RenderAetherProduct;

export interface VariantGroup {
  name: string;
  options: string[];
}

const toImages = (p: StorefrontProduct): string[] => {
  if (p.images.length > 0) return p.images;
  return p.image ? [p.image] : [];
};

const variantType = (variant: StorefrontProductVariant): string =>
  variant.variantType?.trim() || "Option";

const variantValue = (variant: StorefrontProductVariant): string =>
  variant.variantValue?.trim() || variant.name;

const isColorType = (type: string): boolean => /colou?r/i.test(type);
const isSizeType = (type: string): boolean => /size/i.test(type);

export const firstAvailableVariant = (product: {
  storefrontVariants?: StorefrontProductVariant[];
}): StorefrontProductVariant | undefined => {
  const variants = product.storefrontVariants ?? [];
  return (
    variants.find(
      (variant) =>
        variant.variantStatus !== "OUT_OF_STOCK" && variant.quantity > 0,
    ) ?? variants[0]
  );
};

export const groupVariantOptions = (
  variants: StorefrontProductVariant[],
): VariantGroup[] => {
  const groups = new Map<string, string[]>();

  for (const variant of variants) {
    const type = variantType(variant);
    const value = variantValue(variant);
    const options = groups.get(type) ?? [];
    if (!options.includes(value)) options.push(value);
    groups.set(type, options);
  }

  return Array.from(groups, ([name, options]) => ({ name, options }));
};

const colorOptions = (variants: StorefrontProductVariant[]): string[] =>
  groupVariantOptions(variants)
    .filter((group) => isColorType(group.name))
    .flatMap((group) => group.options);

const sizeOptions = (variants: StorefrontProductVariant[]): string[] =>
  groupVariantOptions(variants)
    .filter((group) => isSizeType(group.name))
    .flatMap((group) => group.options);

export const variantExtrasFromDetail = (
  detail: MarketplaceProductDetail | null,
): Record<string, StorefrontVariantExtra> => {
  if (!detail) return {};

  return detail.variants.reduce<Record<string, StorefrontVariantExtra>>(
    (acc, variant) => {
      acc[variant.variantId] = {
        specifications: variant.specifications ?? null,
        images: variant.images.map((image) => image.url),
      };
      return acc;
    },
    {},
  );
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
    colors: colorOptions(p.variants),
    sizes: sizeOptions(p.variants),
    variants: groupVariantOptions(p.variants),
    storefrontVariants: p.variants,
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
    variants: groupVariantOptions(p.variants),
    storefrontVariants: p.variants,
    reviews: [],
    inStock: p.inStock,
  };
}
