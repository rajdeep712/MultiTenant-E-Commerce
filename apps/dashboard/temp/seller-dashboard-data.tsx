// ─── Dashboard Page Mock Data ───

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

export const ORDERS: Order[] = [
  { id: "ORD-2431", customer: "Rahul Sharma", email: "rahul@mail.com", amount: "₹4,250", items: 3, status: "Delivered", payment: "Paid", shipping: "Standard", date: "Dec 8, 2026" },
  { id: "ORD-2430", customer: "Priya Mehra", email: "priya@mail.com", amount: "₹1,890", items: 2, status: "Shipped", payment: "Paid", shipping: "Express", date: "Dec 8, 2026" },
  { id: "ORD-2429", customer: "Amit Kumar", email: "amit@mail.com", amount: "₹6,100", items: 4, status: "Processing", payment: "Paid", shipping: "Standard", date: "Dec 7, 2026" },
  { id: "ORD-2428", customer: "Sneha Roy", email: "sneha@mail.com", amount: "₹950", items: 1, status: "Pending", payment: "COD", shipping: "Standard", date: "Dec 7, 2026" },
  { id: "ORD-2427", customer: "Vivek Patel", email: "vivek@mail.com", amount: "₹3,780", items: 2, status: "Delivered", payment: "Paid", shipping: "Express", date: "Dec 6, 2026" },
  { id: "ORD-2426", customer: "Anita Singh", email: "anita@mail.com", amount: "₹2,100", items: 3, status: "Cancelled", payment: "Refunded", shipping: "—", date: "Dec 6, 2026" },
  { id: "ORD-2425", customer: "Dev Chauhan", email: "dev@mail.com", amount: "₹5,400", items: 2, status: "Returned", payment: "Refunded", shipping: "Standard", date: "Dec 5, 2026" },
];

// ─── Product Create Page Mock Edit Data ───

export interface VariantData {
  id: string;
  variantType: string;
  variantValue: string;
  images: string[];
  color: string;
  colorEnabled: boolean;
  description: string;
  shortDescription: string;
  price: number;
  salePrice: number | null;
  taxClass: string;
  sku: string;
  stock: number;
  lowStockAlert: number;
  barcode: string;
  specifications: string;
  weight: string;
  length: string;
  width: string;
  height: string;
  shippingClass: string;
}

export interface ProductForm {
  name: string;
  description: string;
  shortDescription: string;
  brand: string;
  category: string;
  tags: string[];
  status: string;
  storeName: string;
  hasVariants: boolean;
  single: VariantData;
  variants: VariantData[];
  variantBasis: string[];
}

export function generateSku(baseSku: string, type: string, value: string): string {
  const prefix = baseSku || "PROD";
  const suffix = value ? value.replace(/\s+/g, "").substring(0, 3).toUpperCase() : type.substring(0, 3).toUpperCase();
  const rand = Math.floor(Math.random() * 900 + 100);
  return `${prefix}-${suffix}-${rand}`;
}

export function generateSlug(name: string, variantValue?: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (variantValue) {
    const vSlug = variantValue.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return `${base}-${vSlug}`;
  }
  return base;
}

export function createEmptyVariant(type: string, productName: string, desc: string, shortDesc: string, baseSku?: string): VariantData {
  return {
    id: Date.now().toString() + Math.random().toString(36).substring(2, 5),
    variantType: type,
    variantValue: "",
    images: [],
    color: "",
    colorEnabled: type === "Color",
    description: desc,
    shortDescription: shortDesc,
    price: 0,
    salePrice: null,
    taxClass: "Standard (18% GST)",
    sku: baseSku ? generateSku(baseSku, type, "") : "",
    stock: 0,
    lowStockAlert: 5,
    barcode: "",
    specifications: "",
    weight: "",
    length: "",
    width: "",
    height: "",
    shippingClass: "Standard",
  };
}

export const EMPTY_SINGLE: VariantData = {
  id: "single", variantType: "", variantValue: "", images: [], color: "",
  colorEnabled: true, description: "", shortDescription: "",
  price: 0, salePrice: null, taxClass: "Standard (18% GST)", sku: "", stock: 0,
  lowStockAlert: 5, barcode: "", specifications: "", weight: "", length: "",
  width: "", height: "", shippingClass: "Standard",
};

export const EMPTY_FORM: ProductForm = {
  name: "", description: "", shortDescription: "", brand: "", category: "",
  tags: [], status: "Draft", storeName: "My Store", hasVariants: false,
  single: { ...EMPTY_SINGLE }, variants: [], variantBasis: [],
};

export const STORE_NAME = "My Store";
export const VARIANT_TYPES = ["Color", "Size", "Storage", "Version"];

export const MOCK_EDIT: Record<string, ProductForm> = {
  "1": {
    name: "Wireless Noise-Cancelling Headphones",
    description: "Experience premium audio with hybrid ANC, 40-hour battery, and memory foam cushions.",
    shortDescription: "Premium wireless headphones with ANC and 40hr battery",
    brand: "AudioLab", category: "Electronics", tags: ["wireless", "audio"],
    status: "Published", storeName: STORE_NAME, hasVariants: true, single: { ...EMPTY_SINGLE },
    variantBasis: ["Color"],
    variants: [
      { id: "v1", variantType: "Color", variantValue: "Space Gray", images: [], color: "Space Gray", colorEnabled: true, description: "Experience premium audio with hybrid ANC, 40-hour battery, and memory foam cushions.", shortDescription: "Premium wireless headphones with ANC and 40hr battery", price: 4999, salePrice: 3999, taxClass: "Standard (18% GST)", sku: "WHP-001-GRY", stock: 12, lowStockAlert: 5, barcode: "", specifications: "Driver: 40mm\nBattery: 40 hours\nBluetooth: 5.3", weight: "0.28", length: "20", width: "18", height: "8", shippingClass: "Standard" },
      { id: "v2", variantType: "Color", variantValue: "Midnight Black", images: [], color: "Midnight Black", colorEnabled: true, description: "Experience premium audio with hybrid ANC, 40-hour battery, and memory foam cushions.", shortDescription: "Premium wireless headphones with ANC and 40hr battery", price: 4999, salePrice: 3999, taxClass: "Standard (18% GST)", sku: "WHP-001-BLK", stock: 8, lowStockAlert: 5, barcode: "", specifications: "Driver: 40mm\nBattery: 40 hours\nBluetooth: 5.3", weight: "0.28", length: "20", width: "18", height: "8", shippingClass: "Standard" },
    ],
  },
};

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
    Returned: "bg-sky-500/15 text-sky-400",
  };
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${styles[status] || "bg-zinc-700 text-zinc-300"}`}>{status}</span>;
}
