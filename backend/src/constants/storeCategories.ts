import { CATEGORY_TAXONOMY } from "../config/categoryTaxonomy.js";

export interface StoreCategory {
  slug: string;
  name: string;
  icon: string;
}

const PARENT_ICONS: Record<string, string> = {
  electronics: "Monitor",
  appliances: "Plug",
  "mens-fashion": "Shirt",
  "womens-fashion": "Shirt",
  beauty: "Sparkles",
  home: "Home",
  "toys-baby-care": "Baby",
  "auto-accessories": "Car",
  "sports-fitness": "Dumbbell",
  furniture: "Sofa",
  books: "BookOpen",
};

export const STORE_CATEGORIES: StoreCategory[] = CATEGORY_TAXONOMY.map(
  (parent) => ({
    slug: parent.slug,
    name: parent.name,
    icon: PARENT_ICONS[parent.slug] ?? "Tag",
  }),
);

export const STORE_CATEGORY_SLUGS = STORE_CATEGORIES.map((c) => c.slug);
