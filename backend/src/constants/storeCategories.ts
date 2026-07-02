export interface StoreCategory {
  slug: string;
  name: string;
  icon: string;
}

export const STORE_CATEGORIES: StoreCategory[] = [
  { slug: "electronics", name: "Electronics", icon: "Monitor" },
  { slug: "fashion", name: "Fashion & Apparel", icon: "Shirt" },
  { slug: "home-kitchen", name: "Home & Kitchen", icon: "Home" },
  { slug: "beauty", name: "Beauty & Personal Care", icon: "Sparkles" },
  { slug: "sports", name: "Sports & Fitness", icon: "Trophy" },
  { slug: "books", name: "Books & Media", icon: "BookOpen" },
  { slug: "toys", name: "Toys & Games", icon: "Gamepad2" },
  { slug: "food", name: "Food & Groceries", icon: "Apple" },
  { slug: "health", name: "Health & Wellness", icon: "Heart" },
  { slug: "automotive", name: "Automotive", icon: "Car" },
  { slug: "office", name: "Office Supplies", icon: "Briefcase" },
  { slug: "pet-supplies", name: "Pet Supplies", icon: "Dog" },
  { slug: "baby", name: "Baby & Kids", icon: "Baby" },
  { slug: "music", name: "Music & Instruments", icon: "Music" },
  { slug: "arts-crafts", name: "Arts & Crafts", icon: "Palette" },
  { slug: "garden", name: "Garden & Outdoors", icon: "Flower2" },
  { slug: "jewelry", name: "Jewelry & Accessories", icon: "Gem" },
  { slug: "software", name: "Software & Digital", icon: "Code" },
  { slug: "bags-luggage", name: "Bags & Luggage", icon: "Backpack" },
  { slug: "stationery", name: "Stationery", icon: "Pencil" },
  { slug: "tools-hardware", name: "Tools & Hardware", icon: "Wrench" },
  { slug: "furniture", name: "Furniture & Decor", icon: "Sofa" },
  { slug: "phones-accessories", name: "Phones & Accessories", icon: "Smartphone" },
  { slug: "computers", name: "Computers & Tablets", icon: "Laptop" },
  { slug: "cameras", name: "Cameras & Photography", icon: "Camera" },
];

export const STORE_CATEGORY_SLUGS = STORE_CATEGORIES.map((c) => c.slug);
