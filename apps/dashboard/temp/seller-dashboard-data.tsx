"use client";

export const REVENUE_DATA = [
  { month: "Jan", revenue: 4200 }, { month: "Feb", revenue: 5100 },
  { month: "Mar", revenue: 4800 }, { month: "Apr", revenue: 7200 },
  { month: "May", revenue: 6100 }, { month: "Jun", revenue: 8500 },
  { month: "Jul", revenue: 7800 }, { month: "Aug", revenue: 9200 },
  { month: "Sep", revenue: 6700 }, { month: "Oct", revenue: 8800 },
  { month: "Nov", revenue: 9500 }, { month: "Dec", revenue: 11200 },
];

export const ORDERS_DATA = [
  { day: "Mon", orders: 12 }, { day: "Tue", orders: 19 },
  { day: "Wed", orders: 15 }, { day: "Thu", orders: 22 },
  { day: "Fri", orders: 28 }, { day: "Sat", orders: 24 },
  { day: "Sun", orders: 18 },
];

export const RECENT_ORDERS = [
  { id: "ORD-2431", customer: "Rahul S.", amount: "₹1,250", status: "Delivered", time: "2h ago" },
  { id: "ORD-2430", customer: "Priya M.", amount: "₹890", status: "Shipped", time: "4h ago" },
  { id: "ORD-2429", customer: "Amit K.", amount: "₹2,100", status: "Processing", time: "5h ago" },
  { id: "ORD-2428", customer: "Sneha R.", amount: "₹450", status: "Pending", time: "6h ago" },
  { id: "ORD-2427", customer: "Vivek P.", amount: "₹1,780", status: "Delivered", time: "8h ago" },
];

export const ACTIVITIES = [
  { text: "New order #ORD-2431 received", time: "2 min ago", type: "order" },
  { text: "Product 'Headphones Pro' low stock (3 left)", time: "15 min ago", type: "alert" },
  { text: "Payout of ₹12,400 processed", time: "1 hour ago", type: "payout" },
  { text: "New review (5★) on Leather Tote", time: "3 hours ago", type: "review" },
];

// ─── Product Types (mirroring Prisma schema) ───

export interface SpecPair {
  key: string;
  value: string;
}

export interface ImageData {
  preview: string;
  isCover: boolean;
}

export interface VariantData {
  id: string;
  variantValue: string;
  name: string;
  sku: string;
  actualPrice: number;
  sellingPrice: number;
  specifications: SpecPair[];
  variantStatus: "IN_STOCK" | "OUT_OF_STOCK" | "LOW_STOCK";
  quantity: number;
  lowStockThreshold: number;
  images: ImageData[];
}

export interface ProductForm {
  title: string;
  slug: string;
  brand: string;
  categoryId: string;
  description: string;
  shippingWeight: number;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  hasVariants: boolean;
  status: "DRAFT" | "PUBLISHED";
  storeName: string;
  singleVariant: VariantData;
  variants: VariantData[];
}

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  type: "GROUP" | "LEAF";
  children: CategoryNode[];
}

export interface FlatCategory {
  id: string;
  name: string;
  slug: string;
  groupName: string;
  groupId: string;
}

// ─── Full Category Tree (from product-category-pusher.ts) ───

export const CATEGORY_TREE: CategoryNode[] = [
  {
    id: "cat-electronics", name: "Electronics", slug: "electronics", type: "GROUP",
    children: [
      { id: "cat-mobiles", name: "Mobiles", slug: "mobiles", type: "LEAF", children: [] },
      { id: "cat-laptops", name: "Laptops", slug: "laptops", type: "LEAF", children: [] },
      { id: "cat-tablets", name: "Tablets", slug: "tablets", type: "LEAF", children: [] },
      { id: "cat-desktop-pcs", name: "Desktop PCs", slug: "desktop-pcs", type: "LEAF", children: [] },
      { id: "cat-monitors", name: "Monitors", slug: "monitors", type: "LEAF", children: [] },
      { id: "cat-printers", name: "Printers", slug: "printers", type: "LEAF", children: [] },
      { id: "cat-computer-accessories", name: "Computer Accessories", slug: "computer-accessories", type: "LEAF", children: [] },
      { id: "cat-networking", name: "Networking Devices", slug: "networking-devices", type: "LEAF", children: [] },
      { id: "cat-storage", name: "Storage Devices", slug: "storage-devices", type: "LEAF", children: [] },
      { id: "cat-cameras", name: "Cameras", slug: "cameras", type: "LEAF", children: [] },
      { id: "cat-camera-accessories", name: "Camera Accessories", slug: "camera-accessories", type: "LEAF", children: [] },
      { id: "cat-smart-watches", name: "Smart Watches", slug: "smart-watches", type: "LEAF", children: [] },
      { id: "cat-audio", name: "Audio", slug: "audio", type: "LEAF", children: [] },
      { id: "cat-headphones", name: "Headphones & Earphones", slug: "headphones-earphones", type: "LEAF", children: [] },
      { id: "cat-speakers", name: "Speakers", slug: "speakers", type: "LEAF", children: [] },
      { id: "cat-televisions", name: "Televisions", slug: "televisions", type: "LEAF", children: [] },
      { id: "cat-streaming", name: "Streaming Devices", slug: "streaming-devices", type: "LEAF", children: [] },
      { id: "cat-home-audio", name: "Home Audio", slug: "home-audio", type: "LEAF", children: [] },
      { id: "cat-gaming-consoles", name: "Gaming Consoles", slug: "gaming-consoles", type: "LEAF", children: [] },
      { id: "cat-gaming-accessories", name: "Gaming Accessories", slug: "gaming-accessories", type: "LEAF", children: [] },
      { id: "cat-smart-home", name: "Smart Home Devices", slug: "smart-home-devices", type: "LEAF", children: [] },
      { id: "cat-power-banks", name: "Power Banks", slug: "power-banks", type: "LEAF", children: [] },
      { id: "cat-chargers", name: "Chargers & Cables", slug: "chargers-cables", type: "LEAF", children: [] },
      { id: "cat-wearable-accessories", name: "Wearable Accessories", slug: "wearable-accessories", type: "LEAF", children: [] },
      { id: "cat-trimmers", name: "Trimmers", slug: "trimmers", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-fashion", name: "Fashion", slug: "fashion", type: "GROUP",
    children: [
      { id: "cat-mens-clothing", name: "Men's Clothing", slug: "mens-clothing", type: "LEAF", children: [] },
      { id: "cat-womens-clothing", name: "Women's Clothing", slug: "womens-clothing", type: "LEAF", children: [] },
      { id: "cat-kids-clothing", name: "Kids' Clothing", slug: "kids-clothing", type: "LEAF", children: [] },
      { id: "cat-mens-footwear", name: "Men's Footwear", slug: "mens-footwear", type: "LEAF", children: [] },
      { id: "cat-womens-footwear", name: "Women's Footwear", slug: "womens-footwear", type: "LEAF", children: [] },
      { id: "cat-kids-footwear", name: "Kids' Footwear", slug: "kids-footwear", type: "LEAF", children: [] },
      { id: "cat-watches", name: "Watches", slug: "watches", type: "LEAF", children: [] },
      { id: "cat-bags", name: "Bags & Luggage", slug: "bags-luggage", type: "LEAF", children: [] },
      { id: "cat-wallets", name: "Wallets", slug: "wallets", type: "LEAF", children: [] },
      { id: "cat-jewellery", name: "Jewellery", slug: "jewellery", type: "LEAF", children: [] },
      { id: "cat-fashion-accessories", name: "Fashion Accessories", slug: "fashion-accessories", type: "LEAF", children: [] },
      { id: "cat-sunglasses", name: "Sunglasses", slug: "sunglasses", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-appliances", name: "Appliances", slug: "appliances", type: "GROUP",
    children: [
      { id: "cat-refrigerators", name: "Refrigerators", slug: "refrigerators", type: "LEAF", children: [] },
      { id: "cat-washing-machines", name: "Washing Machines", slug: "washing-machines", type: "LEAF", children: [] },
      { id: "cat-acs", name: "Air Conditioners", slug: "air-conditioners", type: "LEAF", children: [] },
      { id: "cat-air-coolers", name: "Air Coolers", slug: "air-coolers", type: "LEAF", children: [] },
      { id: "cat-water-purifiers", name: "Water Purifiers", slug: "water-purifiers", type: "LEAF", children: [] },
      { id: "cat-microwaves", name: "Microwave Ovens", slug: "microwave-ovens", type: "LEAF", children: [] },
      { id: "cat-chimneys", name: "Chimneys", slug: "chimneys", type: "LEAF", children: [] },
      { id: "cat-induction", name: "Induction Cooktops", slug: "induction-cooktops", type: "LEAF", children: [] },
      { id: "cat-vacuum-cleaners", name: "Vacuum Cleaners", slug: "vacuum-cleaners", type: "LEAF", children: [] },
      { id: "cat-geysers", name: "Geysers", slug: "geysers", type: "LEAF", children: [] },
      { id: "cat-fans", name: "Fans", slug: "fans", type: "LEAF", children: [] },
      { id: "cat-sewing-machines", name: "Sewing Machines", slug: "sewing-machines", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-kitchen-dining", name: "Kitchen & Dining", slug: "kitchen-dining", type: "GROUP",
    children: [
      { id: "cat-cookware", name: "Cookware", slug: "cookware", type: "LEAF", children: [] },
      { id: "cat-bakeware", name: "Bakeware", slug: "bakeware", type: "LEAF", children: [] },
      { id: "cat-kitchen-tools", name: "Kitchen Tools", slug: "kitchen-tools", type: "LEAF", children: [] },
      { id: "cat-dinnerware", name: "Dinnerware", slug: "dinnerware", type: "LEAF", children: [] },
      { id: "cat-drinkware", name: "Drinkware", slug: "drinkware", type: "LEAF", children: [] },
      { id: "cat-food-storage", name: "Food Storage", slug: "food-storage", type: "LEAF", children: [] },
      { id: "cat-kitchen-storage", name: "Kitchen Storage", slug: "kitchen-storage", type: "LEAF", children: [] },
      { id: "cat-gas-stoves", name: "Gas Stoves", slug: "gas-stoves", type: "LEAF", children: [] },
      { id: "cat-small-kitchen-appliances", name: "Small Kitchen Appliances", slug: "small-kitchen-appliances", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-beauty", name: "Beauty & Personal Care", slug: "beauty-personal-care", type: "GROUP",
    children: [
      { id: "cat-makeup", name: "Makeup", slug: "makeup", type: "LEAF", children: [] },
      { id: "cat-skin-care", name: "Skin Care", slug: "skin-care", type: "LEAF", children: [] },
      { id: "cat-hair-care", name: "Hair Care", slug: "hair-care", type: "LEAF", children: [] },
      { id: "cat-grooming", name: "Grooming", slug: "grooming", type: "LEAF", children: [] },
      { id: "cat-fragrances", name: "Fragrances", slug: "fragrances", type: "LEAF", children: [] },
      { id: "cat-hygiene", name: "Personal Hygiene", slug: "personal-hygiene", type: "LEAF", children: [] },
      { id: "cat-beauty-tools", name: "Beauty Tools", slug: "beauty-tools", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-health", name: "Health", slug: "health", type: "GROUP",
    children: [
      { id: "cat-vitamins", name: "Vitamins & Supplements", slug: "vitamins-supplements", type: "LEAF", children: [] },
      { id: "cat-medical-equipment", name: "Medical Equipment", slug: "medical-equipment", type: "LEAF", children: [] },
      { id: "cat-healthcare-devices", name: "Healthcare Devices", slug: "healthcare-devices", type: "LEAF", children: [] },
      { id: "cat-personal-care-appliances", name: "Personal Care Appliances", slug: "personal-care-appliances", type: "LEAF", children: [] },
      { id: "cat-first-aid", name: "First Aid", slug: "first-aid", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-sports-fitness", name: "Sports & Fitness", slug: "sports-fitness", type: "GROUP",
    children: [
      { id: "cat-exercise-equipment", name: "Exercise Equipment", slug: "exercise-equipment", type: "LEAF", children: [] },
      { id: "cat-cricket", name: "Cricket", slug: "cricket", type: "LEAF", children: [] },
      { id: "cat-football", name: "Football", slug: "football", type: "LEAF", children: [] },
      { id: "cat-badminton", name: "Badminton", slug: "badminton", type: "LEAF", children: [] },
      { id: "cat-cycling", name: "Cycling", slug: "cycling", type: "LEAF", children: [] },
      { id: "cat-outdoor-sports", name: "Outdoor Sports", slug: "outdoor-sports", type: "LEAF", children: [] },
      { id: "cat-yoga", name: "Yoga", slug: "yoga", type: "LEAF", children: [] },
      { id: "cat-camping", name: "Camping & Hiking", slug: "camping-hiking", type: "LEAF", children: [] },
      { id: "cat-swimming", name: "Swimming", slug: "swimming", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-toys-baby", name: "Toys & Baby", slug: "toys-baby", type: "GROUP",
    children: [
      { id: "cat-baby-care", name: "Baby Care", slug: "baby-care", type: "LEAF", children: [] },
      { id: "cat-baby-gear", name: "Baby Gear", slug: "baby-gear", type: "LEAF", children: [] },
      { id: "cat-toys", name: "Toys", slug: "toys", type: "LEAF", children: [] },
      { id: "cat-educational-toys", name: "Educational Toys", slug: "educational-toys", type: "LEAF", children: [] },
      { id: "cat-rideons", name: "Ride-ons", slug: "rideons", type: "LEAF", children: [] },
      { id: "cat-school-supplies", name: "School Supplies", slug: "school-supplies", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-musical-instruments", name: "Musical Instruments", slug: "musical-instruments", type: "GROUP",
    children: [
      { id: "cat-guitars", name: "Guitars", slug: "guitars", type: "LEAF", children: [] },
      { id: "cat-keyboards", name: "Keyboards", slug: "keyboards", type: "LEAF", children: [] },
      { id: "cat-drums", name: "Drums", slug: "drums", type: "LEAF", children: [] },
      { id: "cat-wind-instruments", name: "Wind Instruments", slug: "wind-instruments", type: "LEAF", children: [] },
      { id: "cat-studio-equipment", name: "Studio Equipment", slug: "studio-equipment", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-garden-outdoor", name: "Garden & Outdoor", slug: "garden-outdoor", type: "GROUP",
    children: [
      { id: "cat-gardening-tools", name: "Gardening Tools", slug: "gardening-tools", type: "LEAF", children: [] },
      { id: "cat-plants-seeds", name: "Plants & Seeds", slug: "plants-seeds", type: "LEAF", children: [] },
      { id: "cat-outdoor-furniture", name: "Outdoor Furniture", slug: "outdoor-furniture", type: "LEAF", children: [] },
      { id: "cat-bbq-grills", name: "BBQ & Grills", slug: "bbq-grills", type: "LEAF", children: [] },
      { id: "cat-pest-control", name: "Pest Control", slug: "pest-control", type: "LEAF", children: [] },
    ],
  },
  {
    id: "cat-books-stationery", name: "Books & Stationery", slug: "books-stationery", type: "GROUP",
    children: [
      { id: "cat-fiction", name: "Fiction", slug: "fiction", type: "LEAF", children: [] },
      { id: "cat-nonfiction", name: "Non-fiction", slug: "non-fiction", type: "LEAF", children: [] },
      { id: "cat-academic-books", name: "Academic Books", slug: "academic-books", type: "LEAF", children: [] },
      { id: "cat-exam-books", name: "Competitive Exam Books", slug: "competitive-exam-books", type: "LEAF", children: [] },
      { id: "cat-childrens-books", name: "Children's Books", slug: "childrens-books", type: "LEAF", children: [] },
      { id: "cat-notebooks", name: "Notebooks", slug: "notebooks", type: "LEAF", children: [] },
      { id: "cat-office-supplies", name: "Office Supplies", slug: "office-supplies", type: "LEAF", children: [] },
      { id: "cat-art-supplies", name: "Art Supplies", slug: "art-supplies", type: "LEAF", children: [] },
    ],
  },
];

// ─── Flat category list for selectors ───

export function flattenCategories(tree: CategoryNode[]): FlatCategory[] {
  const result: FlatCategory[] = [];
  for (const group of tree) {
    for (const leaf of group.children) {
      result.push({
        id: leaf.id,
        name: leaf.name,
        slug: leaf.slug,
        groupName: group.name,
        groupId: group.id,
      });
    }
  }
  return result;
}

export const FLAT_CATEGORIES = flattenCategories(CATEGORY_TREE);

// ─── Variant presets by category group ───

export const CATEGORY_VARIANT_PRESETS: Record<string, string[]> = {
  Electronics: ["Storage", "Color", "Version"],
  Appliances: ["Size", "Color", "Version"],
  "Men's Fashion": ["Size", "Color"],
  "Women's Fashion": ["Size", "Color"],
  Beauty: ["Size", "Shade", "Color"],
  Home: ["Size", "Color"],
  "Toys & Baby Care": ["Size", "Color", "Version"],
  "Auto Accessories": ["Size", "Color", "Version"],
  "Sports & Fitness": ["Size", "Color"],
  Furniture: ["Size", "Color"],
  Books: ["Format", "Language"],
};

export function getVariantPresets(groupName: string | undefined): string[] {
  if (!groupName) return ["Color", "Size", "Storage", "Version"];
  return CATEGORY_VARIANT_PRESETS[groupName] ?? ["Color", "Size", "Storage", "Version"];
}

// ─── Helpers ───

export function generateSku(baseSku: string, type: string, value: string): string {
  const prefix = baseSku || "PROD";
  const suffix = value
    ? value.replace(/\s+/g, "").substring(0, 3).toUpperCase()
    : type.substring(0, 3).toUpperCase();
  const rand = Math.floor(Math.random() * 900 + 100);
  return `${prefix}-${suffix}-${rand}`;
}

export function generateSlug(title: string, variantValue?: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (variantValue) {
    const vSlug = variantValue
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return `${base}-${vSlug}`;
  }
  return base;
}

export function createEmptyVariant(type?: string): VariantData {
  return {
    id: Date.now().toString() + Math.random().toString(36).substring(2, 7),
    variantValue: "",
    name: "",
    sku: type ? generateSku("PROD", type, "") : "",
    actualPrice: 0,
    sellingPrice: 0,
    specifications: [],
    variantStatus: "IN_STOCK",
    quantity: 0,
    lowStockThreshold: 5,
    images: [],
  };
}

export const EMPTY_SINGLE_VARIANT: VariantData = {
  id: "single",
  variantValue: "",
  name: "",
  sku: "",
  actualPrice: 0,
  sellingPrice: 0,
  specifications: [],
  variantStatus: "IN_STOCK",
  quantity: 0,
  lowStockThreshold: 5,
  images: [],
};

export const EMPTY_FORM: ProductForm = {
  title: "",
  slug: "",
  brand: "",
  categoryId: "",
  description: "",
  shippingWeight: 0,
  tags: [],
  seoTitle: "",
  seoDescription: "",
  hasVariants: false,
  status: "DRAFT",
  storeName: "My Store",
  singleVariant: { ...EMPTY_SINGLE_VARIANT },
  variants: [],
};

export const MOCK_EDIT: Record<string, ProductForm> = {
  "1": {
    title: "Wireless Noise-Cancelling Headphones",
    slug: "wireless-noise-cancelling-headphones",
    brand: "AudioLab",
    categoryId: "cat-headphones",
    description: "Experience premium audio with hybrid ANC, 40-hour battery, and memory foam cushions.",
    shippingWeight: 0.28,
    tags: ["wireless", "audio", "bluetooth"],
    seoTitle: "",
    seoDescription: "",
    hasVariants: true,
    status: "PUBLISHED",
    storeName: "My Store",
    singleVariant: { ...EMPTY_SINGLE_VARIANT },
    variants: [
      {
        id: "v1",
        variantValue: "Space Gray",
        name: "Wireless Headphones - Space Gray",
        sku: "WHP-001-GRY",
        actualPrice: 4999,
        sellingPrice: 3999,
        specifications: [
          { key: "Driver", value: "40mm" },
          { key: "Battery", value: "40 hours" },
          { key: "Bluetooth", value: "5.3" },
        ],
        variantStatus: "IN_STOCK",
        quantity: 12,
        lowStockThreshold: 5,
        images: [],
      },
      {
        id: "v2",
        variantValue: "Midnight Black",
        name: "Wireless Headphones - Midnight Black",
        sku: "WHP-001-BLK",
        actualPrice: 4999,
        sellingPrice: 3999,
        specifications: [
          { key: "Driver", value: "40mm" },
          { key: "Battery", value: "40 hours" },
          { key: "Bluetooth", value: "5.3" },
        ],
        variantStatus: "IN_STOCK",
        quantity: 8,
        lowStockThreshold: 5,
        images: [],
      },
    ],
  },
};

// ─── Products Page Mock Data ───

export type ProductStatus = "Published" | "Draft" | "Out of Stock" | "Archived";

export interface Product {
  id: string;
  name: string;
  image: string;
  sku: string;
  category: string;
  brand: string;
  price: number;
  salePrice?: number;
  stock: number;
  sales: number;
  status: ProductStatus;
  dateAdded: string;
  tags: string[];
}

export const PRODUCTS: Product[] = [
  { id: "1", name: "Wireless Noise-Cancelling Headphones", image: "🎧", sku: "WHP-001", category: "Electronics", brand: "AudioLab", price: 4999, salePrice: 3999, stock: 24, sales: 142, status: "Published", dateAdded: "2026-11-15", tags: ["wireless", "audio"] },
  { id: "2", name: "Handcrafted Leather Tote Bag", image: "👜", sku: "LTB-002", category: "Bags", brand: "Heritage Goods", price: 6500, stock: 12, sales: 89, status: "Published", dateAdded: "2026-11-10", tags: ["leather", "bags"] },
  { id: "3", name: "Organic Vitamin C Face Serum", image: "🧴", sku: "OFS-003", category: "Beauty", brand: "Glow Ritual", price: 1299, salePrice: 999, stock: 3, sales: 312, status: "Published", dateAdded: "2026-10-28", tags: ["skincare", "organic"] },
  { id: "4", name: "Minimalist Automatic Wristwatch", image: "⌚", sku: "MW-004", category: "Watches", brand: "Tempo Time", price: 8900, stock: 8, sales: 45, status: "Draft", dateAdded: "2026-12-01", tags: ["watch", "luxury"] },
  { id: "5", name: "Smart Fitness Tracker Band", image: "📱", sku: "FTB-005", category: "Electronics", brand: "FitCore", price: 2499, stock: 0, sales: 210, status: "Out of Stock", dateAdded: "2026-09-20", tags: ["fitness", "wearable"] },
  { id: "6", name: "Premium Cotton Crewneck Sweater", image: "👕", sku: "CC-006", category: "Fashion", brand: "NordThread", price: 1800, stock: 45, sales: 67, status: "Published", dateAdded: "2026-11-05", tags: ["fashion", "cotton"] },
  { id: "7", name: "Ceramic Pour-Over Coffee Set", image: "☕", sku: "CCS-007", category: "Home & Living", brand: "Brew & Co.", price: 2200, stock: 18, sales: 98, status: "Published", dateAdded: "2026-10-15", tags: ["coffee", "home"] },
  { id: "8", name: "Professional Yoga Mat Premium", image: "🧘", sku: "YMP-008", category: "Sports", brand: "FlexFit", price: 1499, stock: 30, sales: 156, status: "Draft", dateAdded: "2026-12-05", tags: ["yoga", "fitness"] },
  { id: "9", name: "Bamboo Wireless Charging Pad", image: "🔋", sku: "BWC-009", category: "Electronics", brand: "EcoCharge", price: 899, stock: 0, sales: 88, status: "Out of Stock", dateAdded: "2026-08-12", tags: ["charger", "eco"] },
  { id: "10", name: "Artisan Soy Candle Collection", image: "🕯️", sku: "ASC-010", category: "Home & Living", brand: "Flame & Co.", price: 1650, stock: 22, sales: 134, status: "Published", dateAdded: "2026-11-22", tags: ["candles", "home"] },
  { id: "11", name: "Merino Wool Travel Blanket", image: "🧣", sku: "MWB-011", category: "Fashion", brand: "NordThread", price: 3200, stock: 7, sales: 23, status: "Archived", dateAdded: "2026-07-08", tags: ["wool", "travel"] },
  { id: "12", name: "Stainless Steel Water Bottle", image: "🫗", sku: "SSW-012", category: "Sports", brand: "HydroMax", price: 599, stock: 65, sales: 445, status: "Published", dateAdded: "2026-10-01", tags: ["bottle", "eco"] },
];

export const CATEGORIES = ["All", "Electronics", "Fashion", "Beauty", "Watches", "Bags", "Home & Living", "Sports"];
export const BRANDS = ["All", "AudioLab", "Heritage Goods", "Glow Ritual", "Tempo Time", "FitCore", "NordThread", "Brew & Co.", "FlexFit", "EcoCharge", "Flame & Co.", "HydroMax"];
export const STATUS_TABS: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "Published", label: "Published" },
  { value: "Draft", label: "Draft" },
  { value: "Out of Stock", label: "Out of Stock" },
  { value: "Archived", label: "Archived" },
];

// ─── Orders Page Mock Data ───

export const ORDERS: Order[] = [
  { id: "ORD-2431", customer: "Rahul Sharma", email: "rahul@mail.com", amount: "₹4,250", items: 3, status: "Delivered", payment: "Paid", shipping: "Standard", date: "Dec 8, 2026" },
  { id: "ORD-2430", customer: "Priya Mehra", email: "priya@mail.com", amount: "₹1,890", items: 2, status: "Shipped", payment: "Paid", shipping: "Express", date: "Dec 8, 2026" },
  { id: "ORD-2429", customer: "Amit Kumar", email: "amit@mail.com", amount: "₹6,100", items: 4, status: "Processing", payment: "Paid", shipping: "Standard", date: "Dec 7, 2026" },
  { id: "ORD-2428", customer: "Sneha Roy", email: "sneha@mail.com", amount: "₹950", items: 1, status: "Pending", payment: "COD", shipping: "Standard", date: "Dec 7, 2026" },
  { id: "ORD-2427", customer: "Vivek Patel", email: "vivek@mail.com", amount: "₹3,780", items: 2, status: "Delivered", payment: "Paid", shipping: "Express", date: "Dec 6, 2026" },
  { id: "ORD-2426", customer: "Anita Singh", email: "anita@mail.com", amount: "₹2,100", items: 3, status: "Cancelled", payment: "Refunded", shipping: "—", date: "Dec 6, 2026" },
  { id: "ORD-2425", customer: "Dev Chauhan", email: "dev@mail.com", amount: "₹5,400", items: 2, status: "Returned", payment: "Refunded", shipping: "Standard", date: "Dec 5, 2026" },
];

export interface Order {
  id: string;
  customer: string;
  email: string;
  amount: string;
  items: number;
  status: string;
  payment: string;
  shipping: string;
  date: string;
}

// ─── Settings Page Mock Data ───

export const ACCENT_COLORS = [
  { name: "Green", value: "#2dc088" },
  { name: "Blue", value: "#2563eb" },
  { name: "Violet", value: "#7c3aed" },
  { name: "Rose", value: "#e11d48" },
  { name: "Amber", value: "#d97706" },
  { name: "Teal", value: "#0d9488" },
  { name: "Indigo", value: "#4f46e5" },
  { name: "Pink", value: "#ec4899" },
];

// ─── Status / Badge Helpers ───

export function OrderBadge({ status }: { status: string }) {
  const cls = status === "Delivered" ? "bg-accent/15 text-accent" :
    status === "Shipped" ? "bg-muted text-muted-foreground" :
    status === "Processing" ? "bg-muted text-foreground" :
    "bg-muted text-muted-foreground";
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${cls}`}>{status}</span>;
}

export function StatusBadge({ status }: { status: ProductStatus }) {
  const styles: Record<ProductStatus, string> = {
    Published: "bg-emerald-500/15 text-emerald-400",
    Draft: "bg-zinc-700 text-zinc-300",
    "Out of Stock": "bg-red-500/15 text-red-400",
    Archived: "bg-zinc-700/50 text-zinc-400",
  };
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${styles[status]}`}>{status}</span>;
}

export function OrderStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Delivered: "bg-emerald-500/15 text-emerald-400",
    Shipped: "bg-sky-500/15 text-sky-400",
    Processing: "bg-amber-500/15 text-amber-400",
    Pending: "bg-zinc-700 text-zinc-300",
    Cancelled: "bg-red-500/15 text-red-400",
    "Cancelled by seller": "bg-red-500/15 text-red-400",
    "Cancelled by buyer": "bg-amber-500/15 text-amber-400",
    Returned: "bg-sky-500/15 text-sky-400",
  };
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${styles[status] || "bg-zinc-700 text-zinc-300"}`}>{status}</span>;
}
