import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { useDocumentMeta } from "@/hooks/use-document-meta";
import {
  Store as StoreIcon,
  Heart,
  Plus,
  Star,
  ChevronRight,
  ChevronLeft,
  Search,
  Grid3x3,
  List as ListIcon,
  SlidersHorizontal,
} from "lucide-react";
import { useCart } from "@/stores/cart";
import Navbar from "@/components/layout/Navbar";

import pHeadphones from "@/assets/p-headphones.jpg";
import pTote from "@/assets/p-tote.jpg";
import pWatch from "@/assets/p-watch.jpg";
import pSkincare from "@/assets/p-skincare.jpg";

type Product = {
  id: string;
  name: string;
  price: number;
  original?: number;
  image: string;
  rating: number;
  reviews: number;
  badge?: string;
  badgeTone?: "new" | "discount";
  store: string;
  category: string;
};

const PRODUCTS: Product[] = [
  { id: "p-headphones", name: "Wireless Noise-Cancelling Headphones", price: 148, original: 185, image: pHeadphones, rating: 4.9, reviews: 412, badge: "-20%", badgeTone: "discount", store: "AudioLab Store", category: "Electronics" },
  { id: "p-watch", name: "Minimalist Automatic Wristwatch", price: 340, image: pWatch, rating: 5, reviews: 76, badge: "New", badgeTone: "new", store: "Tempo Time Co.", category: "Watches" },
  { id: "p-skincare", name: "Organic Skincare Essentials Set", price: 54, original: 84, image: pSkincare, rating: 4.7, reviews: 531, badge: "-35%", badgeTone: "discount", store: "Glow Ritual", category: "Beauty" },
  { id: "p-tote", name: "Handcrafted Leather Tote Bag", price: 220, image: pTote, rating: 4.8, reviews: 189, store: "Heritage Goods", category: "Bags" },
  { id: "p-speaker", name: "Portable Bluetooth Speaker", price: 89, original: 110, image: pHeadphones, rating: 4.6, reviews: 240, badge: "-19%", badgeTone: "discount", store: "SoundWave", category: "Electronics" },
  { id: "p-coffee", name: "Ceramic Pour-Over Coffee Set", price: 65, image: pSkincare, rating: 4.5, reviews: 98, store: "Brew & Co.", category: "Home & Living" },
  { id: "p-sweater", name: "Merino Wool Crewneck Sweater", price: 120, original: 150, image: pTote, rating: 4.7, reviews: 143, badge: "-20%", badgeTone: "discount", store: "NordThread", category: "Fashion" },
  { id: "p-tracker", name: "Smart Fitness Tracker Band", price: 79, image: pWatch, rating: 4.4, reviews: 287, badge: "New", badgeTone: "new", store: "FitCore", category: "Electronics" },
  { id: "p-throw", name: "Linen Throw Blanket", price: 48, original: 60, image: pSkincare, rating: 4.8, reviews: 84, badge: "-20%", badgeTone: "discount", store: "Casa Linen", category: "Home & Living" },
  { id: "p-wallet", name: "Slim Bifold Leather Wallet", price: 65, image: pTote, rating: 4.6, reviews: 211, store: "Heritage Goods", category: "Bags" },
  { id: "p-serum", name: "Vitamin C Brightening Serum", price: 32, original: 45, image: pSkincare, rating: 4.5, reviews: 612, badge: "-29%", badgeTone: "discount", store: "Glow Ritual", category: "Beauty" },
  { id: "p-classic", name: "Classic Stainless Watch", price: 210, image: pWatch, rating: 4.7, reviews: 92, store: "Tempo Time Co.", category: "Watches" },
];

const CATEGORIES = [
  { label: "All", count: 124 },
  { label: "Electronics", count: 42 },
  { label: "Fashion", count: 31 },
  { label: "Home & Living", count: 23 },
  { label: "Beauty", count: 15 },
  { label: "Watches", count: 9 },
  { label: "Bags", count: 4 },
];

const SELLERS = ["AudioLab Store", "Tempo Time Co.", "Heritage Goods", "Glow Ritual"];

const SORT_TABS = ["Featured", "Price: Low–High", "Price: High–Low", "Top Rated", "Newest"] as const;
type Sort = (typeof SORT_TABS)[number];

export default function ProductsPage() {
  useDocumentMeta(
    "All Products — Marketly",
    "Browse thousands of products from independent sellers across categories.",
  );

  const add = useCart((s) => s.add);
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get("search") || "";

  const [category, setCategory] = useState("All");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(500);
  const [minRating, setMinRating] = useState(0);
  const [sellerQuery, setSellerQuery] = useState("");
  const [selectedSellers, setSelectedSellers] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>("Featured");
  const [view, setView] = useState<"grid" | "list">("grid");

  const filteredSellers = useMemo(
    () => SELLERS.filter((s) => s.toLowerCase().includes(sellerQuery.toLowerCase())),
    [sellerQuery],
  );

  const filtered = useMemo(() => {
    let list = PRODUCTS.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (p.price < minPrice || p.price > maxPrice) return false;
      if (minRating > 0 && p.rating < minRating) return false;
      if (selectedSellers.length && !selectedSellers.includes(p.store)) return false;
      if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase()) && !p.store.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
    switch (sort) {
      case "Price: Low–High": list = [...list].sort((a, b) => a.price - b.price); break;
      case "Price: High–Low": list = [...list].sort((a, b) => b.price - a.price); break;
      case "Top Rated": list = [...list].sort((a, b) => b.rating - a.rating); break;
      case "Newest": list = [...list].reverse(); break;
    }
    return list;
  }, [category, minPrice, maxPrice, minRating, selectedSellers, sort, searchQuery]);

  const clearAll = () => {
    setCategory("All");
    setMinPrice(0);
    setMaxPrice(500);
    setMinRating(0);
    setSelectedSellers([]);
    setSellerQuery("");
  };

  const toggleSeller = (s: string) =>
    setSelectedSellers((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="mx-auto max-w-7xl px-6 py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-[#6d9d87]">
          <Link to="/" className="hover:text-[#224c44]">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-[#224c44] font-medium">Products</span>
        </nav>

        <div className="mt-4">
          <h1 className="text-3xl font-bold tracking-tight text-[#043b3b] md:text-4xl">All Products</h1>
          <p className="mt-1 text-sm text-[#6d9d87]">{filtered.length} products found</p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Sidebar */}
          <aside className="space-y-6 self-start rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#043b3b]">
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </div>

            {/* Category */}
            <div>
              <div className="text-sm font-medium text-[#224c44]">Category</div>
              <ul className="mt-3 space-y-2">
                {CATEGORIES.map((c) => (
                  <li key={c.label}>
                    <label className="flex cursor-pointer items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={category === c.label}
                          onChange={() => setCategory(c.label)}
                          className="h-4 w-4 rounded border-[#e0ebe4] accent-[#2dc088]"
                        />
                        <span className={category === c.label ? "font-medium text-[#043b3b]" : "text-[#224c44]"}>{c.label}</span>
                      </span>
                      <span className="text-xs text-[#6d9d87]">{c.count}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            {/* Price */}
            <div>
              <div className="text-sm font-medium text-[#224c44]">Price range</div>
              <div className="mt-4 relative h-1.5 rounded-full bg-[#e0ebe4]">
                <div
                  className="absolute h-1.5 rounded-full bg-[#2dc088]"
                  style={{
                    left: `${(minPrice / 500) * 100}%`,
                    right: `${100 - (maxPrice / 500) * 100}%`,
                  }}
                />
                <input
                  type="range"
                  min={0}
                  max={500}
                  value={minPrice}
                  onChange={(e) => setMinPrice(Math.min(Number(e.target.value), maxPrice - 10))}
                  className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2dc088] [&::-webkit-slider-thumb]:shadow-md"
                />
                <input
                  type="range"
                  min={0}
                  max={500}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Math.max(Number(e.target.value), minPrice + 10))}
                  className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2dc088] [&::-webkit-slider-thumb]:shadow-md"
                />
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs">
                <span className="flex-1 rounded-lg border border-[#e0ebe4] bg-[#f0f7f0] px-2 py-1.5 text-center font-medium text-[#224c44]">${minPrice}</span>
                <span className="text-[#6d9d87]">–</span>
                <span className="flex-1 rounded-lg border border-[#e0ebe4] bg-[#f0f7f0] px-2 py-1.5 text-center font-medium text-[#224c44]">${maxPrice}</span>
              </div>
            </div>

            {/* Rating */}
            <div>
              <div className="text-sm font-medium text-[#224c44]">Rating</div>
              <ul className="mt-3 space-y-2">
                {[4, 3, 2].map((r) => (
                  <li key={r}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={minRating === r}
                        onChange={() => setMinRating(minRating === r ? 0 : r)}
                        className="h-4 w-4 rounded border-[#e0ebe4] accent-[#2dc088]"
                      />
                      <span className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${i < r ? "fill-[#2dc088] text-[#2dc088]" : "text-[#e0ebe4]"}`}
                          />
                        ))}
                      </span>
                      <span className="text-xs text-[#6d9d87]">& up</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            {/* Seller */}
            <div>
              <div className="text-sm font-medium text-[#224c44]">Seller</div>
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#e0ebe4] bg-[#f0f7f0] px-2.5 py-2">
                <Search className="h-3.5 w-3.5 text-[#6d9d87]" />
                <input
                  type="text"
                  value={sellerQuery}
                  onChange={(e) => setSellerQuery(e.target.value)}
                  placeholder="Search sellers..."
                  className="w-full bg-transparent text-xs outline-none placeholder:text-[#6d9d87]"
                />
              </div>
              <ul className="mt-3 space-y-2">
                {filteredSellers.map((s) => (
                  <li key={s}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedSellers.includes(s)}
                        onChange={() => toggleSeller(s)}
                        className="h-4 w-4 rounded border-[#e0ebe4] accent-[#2dc088]"
                      />
                      <span className="text-[#224c44]">{s}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 pt-2">
              <button className="w-full rounded-lg bg-[#2dc088] py-2.5 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375]">
                Apply filters
              </button>
              <button
                onClick={clearAll}
                className="w-full rounded-lg border border-[#e0ebe4] bg-white py-2.5 text-sm font-medium text-[#224c44] transition hover:bg-[#f0f7f0]"
              >
                Clear all
              </button>
            </div>
          </aside>

          {/* Main */}
          <div>
            {/* Sort + view */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-1">
                {SORT_TABS.map((t) => (
                  <button
                    key={t}
                    onClick={() => setSort(t)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      sort === t
                        ? "bg-[#043b3b] text-white"
                        : "text-[#6d9d87] hover:text-[#224c44] hover:bg-[#f0f7f0]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#6d9d87]">{filtered.length} results</span>
                <div className="flex items-center gap-1 rounded-lg border border-[#e0ebe4] p-0.5">
                  <button
                    onClick={() => setView("grid")}
                    className={`flex h-7 w-7 items-center justify-center rounded-md transition ${view === "grid" ? "bg-[#043b3b] text-white" : "text-[#6d9d87]"}`}
                    aria-label="Grid view"
                  >
                    <Grid3x3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setView("list")}
                    className={`flex h-7 w-7 items-center justify-center rounded-md transition ${view === "list" ? "bg-[#043b3b] text-white" : "text-[#6d9d87]"}`}
                    aria-label="List view"
                  >
                    <ListIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Grid */}
            <div
              className={
                view === "grid"
                  ? "mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  : "mt-5 flex flex-col gap-4"
              }
            >
              {filtered.map((p) => (
                <Link
                  key={p.id}
                  to={`/products/${p.id}`}
                  className={`group overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-lg hover:-translate-y-0.5 ${
                    view === "list" ? "grid grid-cols-[200px_minmax(0,1fr)]" : ""
                  }`}
                >
                  <div className={`relative overflow-hidden bg-[#f0f7f0] ${view === "list" ? "aspect-square" : "aspect-[4/3]"}`}>
                    <img
                      src={p.image}
                      alt={p.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {p.badge && (
                      <span
                        className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          p.badgeTone === "new"
                            ? "bg-[#2dc088] text-[#043b3b]"
                            : "bg-[#043b3b] text-white"
                        }`}
                      >
                        {p.badge}
                      </span>
                    )}
                    <button
                      aria-label="Save"
                      onClick={(e) => e.preventDefault()}
                      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#224c44] backdrop-blur transition hover:bg-white"
                    >
                      <Heart className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="space-y-1.5 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-[#6d9d87]">
                      <StoreIcon className="h-3 w-3" />
                      {p.store}
                    </div>
                    <h3 className="line-clamp-2 text-sm font-medium leading-snug text-[#224c44]">{p.name}</h3>
                    <Stars rating={p.rating} reviews={p.reviews} />
                    <div className="flex items-center justify-between pt-0.5">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-bold text-[#043b3b]">${p.price}</span>
                        {p.original && (
                          <span className="text-xs text-[#6d9d87] line-through">${p.original}</span>
                        )}
                      </div>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          add({ id: p.id, name: p.name, price: p.price, image: p.image });
                        }}
                        aria-label="Add to cart"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2dc088] text-[#043b3b] transition hover:bg-[#24a375]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            <div className="mt-8 flex items-center justify-center gap-1">
              <button className="flex items-center gap-1 rounded-full border border-[#e0ebe4] px-3 py-1.5 text-xs text-[#6d9d87] hover:text-[#224c44] hover:bg-[#f0f7f0]">
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
                    n === 1
                      ? "bg-[#043b3b] text-white"
                      : "border border-[#e0ebe4] text-[#6d9d87] hover:text-[#224c44] hover:bg-[#f0f7f0]"
                  }`}
                >
                  {n}
                </button>
              ))}
              <span className="px-2 text-xs text-[#6d9d87]">...</span>
              <button className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e0ebe4] text-xs text-[#6d9d87] hover:text-[#224c44] hover:bg-[#f0f7f0]">
                14
              </button>
              <button className="flex items-center gap-1 rounded-full border border-[#e0ebe4] px-3 py-1.5 text-xs text-[#6d9d87] hover:text-[#224c44] hover:bg-[#f0f7f0]">
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#e0ebe4] pt-6 text-sm md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2dc088] text-[#043b3b]">
              <StoreIcon className="h-3 w-3" />
            </div>
            <span className="text-[#6d9d87]">© 2026 Marketly. All rights reserved.</span>
          </div>
          <div className="flex gap-5">
            <a href="#" className="text-[#6d9d87] hover:text-[#224c44]">About</a>
            <a href="#" className="text-[#6d9d87] hover:text-[#224c44]">Sellers</a>
            <a href="#" className="text-[#6d9d87] hover:text-[#224c44]">Support</a>
            <a href="#" className="text-[#6d9d87] hover:text-[#224c44]">Privacy</a>
          </div>
        </footer>
      </div>
    </div>
  );
}

function Stars({ rating, reviews }: { rating: number; reviews: number }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-[#6d9d87]">
      <div className="flex">
        {Array.from({ length: 5 }).map((_, i) => {
          const filled = i + 1 <= Math.floor(rating);
          const half = !filled && i + 0.5 < rating;
          return (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${
                filled || half ? "fill-[#2dc088] text-[#2dc088]" : "text-[#e0ebe4]"
              }`}
            />
          );
        })}
      </div>
      <span>{rating.toFixed(1)} ({reviews})</span>
    </div>
  );
}
