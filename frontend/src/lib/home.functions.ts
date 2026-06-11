// Static data — no database.

export type Category = { id: string; slug: string; label: string; icon: string };
export type TrendingProduct = {
  id: string;
  name: string;
  price: number;
  original: number | null;
  image: string;
  rating: number;
  reviews: number;
  badge: string | null;
  badgeTone: "new" | "discount" | null;
  store: string;
};
export type FeaturedStore = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  image: string | null;
};
export type ProductDetail = {
  id: string;
  name: string;
  price: number;
  original: number | null;
  image: string;
  gallery: string[];
  description: string | null;
  colors: string[];
  stock: number;
  rating: number;
  reviews: number;
  badge: string | null;
  badgeTone: "new" | "discount" | null;
  store: { name: string; slug: string };
  category: { label: string; slug: string } | null;
};

const CATEGORIES: Category[] = [
  { id: "c-fashion", slug: "fashion", label: "Fashion", icon: "Shirt" },
  { id: "c-tech", slug: "tech", label: "Tech", icon: "Smartphone" },
  { id: "c-home", slug: "home", label: "Home", icon: "Sofa" },
  { id: "c-beauty", slug: "beauty", label: "Beauty", icon: "Sparkles" },
  { id: "c-sports", slug: "sports", label: "Sports", icon: "Dumbbell" },
  { id: "c-toys", slug: "toys", label: "Toys", icon: "ToyBrick" },
];

const PRODUCTS: ProductDetail[] = [
  {
    id: "p-headphones",
    name: "Wireless Noise-Cancelling Headphones",
    price: 148,
    original: 185,
    image: "/src/assets/p-headphones.jpg",
    gallery: ["/src/assets/p-headphones.jpg"],
    description:
      "The AudioLab Wireless Noise-Cancelling Headphones deliver an uncompromising listening experience. Engineered with hybrid adaptive noise cancellation, they intelligently silence ambient distractions so you can focus on what matters most — your music, your calls, your moment.\n\nWith up to 40 hours of playback, fast-charge support, and feather-light memory-foam cushions, these headphones are built for marathon listening sessions. Seamless multipoint Bluetooth lets you switch between your laptop and phone without missing a beat.",
    colors: ["Space Gray", "Midnight Black", "Silver"],
    stock: 24,
    rating: 4.5,
    reviews: 412,
    badge: "-20%",
    badgeTone: "discount",
    store: { name: "AudioLab Store", slug: "audiolab" },
    category: { label: "Tech", slug: "tech" },
  },
  {
    id: "p-tote",
    name: "Handcrafted Leather Tote Bag",
    price: 220,
    original: null,
    image: "/src/assets/p-tote.jpg",
    gallery: ["/src/assets/p-tote.jpg"],
    description:
      "Full-grain Italian leather tote, hand-stitched by master craftsmen. Roomy enough for a 15\" laptop and built to develop a beautiful patina over years of use.",
    colors: ["Cognac", "Black", "Espresso"],
    stock: 12,
    rating: 4,
    reviews: 189,
    badge: null,
    badgeTone: null,
    store: { name: "Heritage Goods", slug: "heritage-goods" },
    category: { label: "Fashion", slug: "fashion" },
  },
  {
    id: "p-watch",
    name: "Minimalist Automatic Wristwatch",
    price: 340,
    original: null,
    image: "/src/assets/p-watch.jpg",
    gallery: ["/src/assets/p-watch.jpg"],
    description:
      "Swiss automatic movement housed in a sapphire-crystal case. A modern dial that pairs effortlessly with both suits and weekend wear.",
    colors: ["Onyx", "Steel", "Champagne"],
    stock: 8,
    rating: 5,
    reviews: 76,
    badge: "New",
    badgeTone: "new",
    store: { name: "Tempo Time Co.", slug: "tempo-time-co" },
    category: { label: "Fashion", slug: "fashion" },
  },
  {
    id: "p-skincare",
    name: "Organic Skincare Essentials Set",
    price: 54,
    original: 84,
    image: "/src/assets/p-skincare.jpg",
    gallery: ["/src/assets/p-skincare.jpg"],
    description:
      "A four-step daily ritual featuring cold-pressed botanicals, fermented hyaluronic acid, and a featherweight SPF. Cruelty-free, dermatologist-tested.",
    colors: [],
    stock: 60,
    rating: 4.5,
    reviews: 531,
    badge: "-35%",
    badgeTone: "discount",
    store: { name: "Glow Ritual", slug: "glow-ritual" },
    category: { label: "Beauty", slug: "beauty" },
  },
];

const FEATURED: FeaturedStore = {
  id: "s-nordic",
  slug: "nordic-home-living",
  name: "Nordic Home Living",
  tagline:
    "Curated minimalist decor for the modern home, shipped from Copenhagen.",
  image: "/src/assets/store-nordic.jpg",
};

const toTrending = (p: ProductDetail): TrendingProduct => ({
  id: p.id,
  name: p.name,
  price: p.price,
  original: p.original,
  image: p.image,
  rating: p.rating,
  reviews: p.reviews,
  badge: p.badge,
  badgeTone: p.badgeTone,
  store: p.store.name,
});

export async function getCategories(): Promise<Category[]> {
  return CATEGORIES;
}

export async function getTrendingProducts(): Promise<TrendingProduct[]> {
  return PRODUCTS.map(toTrending);
}

export async function getFeaturedStore(): Promise<FeaturedStore | null> {
  return FEATURED;
}

export async function getProduct(id: string): Promise<ProductDetail | null> {
  return PRODUCTS.find((p) => p.id === id) ?? null;
}

export async function getRelatedProducts(
  excludeId: string,
): Promise<TrendingProduct[]> {
  return PRODUCTS.filter((p) => p.id !== excludeId)
    .slice(0, 3)
    .map(toTrending);
}
