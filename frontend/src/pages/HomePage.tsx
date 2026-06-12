import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useDocumentMeta } from "@/hooks/use-document-meta";
import Navbar from "@/components/layout/Navbar";

import {
  Store,
  Package,
  ShoppingCart,
  Users2,
  Box,
  Star,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  Dumbbell,
  ToyBrick,
  ChevronRight,
  Heart,
  Plus,
  Rocket,
  ArrowRight,
  LayoutGrid,
  Search,
  type LucideIcon,
} from "lucide-react";
import { useCart } from "@/stores/cart";
import {
  getCategories,
  getTrendingProducts,
  getFeaturedStore,
  type Category,
  type FeaturedStore,
  type TrendingProduct,
} from "@/lib/home.functions";

import lifestyle1 from "@/assets/lifestyle-1.jpg";
import lifestyle2 from "@/assets/lifestyle-2.jpg";
import pHeadphones from "@/assets/p-headphones.jpg";
import pTote from "@/assets/p-tote.jpg";
import pWatch from "@/assets/p-watch.jpg";
import pSkincare from "@/assets/p-skincare.jpg";
import storeNordic from "@/assets/store-nordic.jpg";

const IMAGE_MAP: Record<string, string> = {
  "/src/assets/p-headphones.jpg": pHeadphones,
  "/src/assets/p-tote.jpg": pTote,
  "/src/assets/p-watch.jpg": pWatch,
  "/src/assets/p-skincare.jpg": pSkincare,
  "/src/assets/store-nordic.jpg": storeNordic,
};
const resolveImage = (src: string | null | undefined) =>
  (src && IMAGE_MAP[src]) || src || "";

const ICON_MAP: Record<string, LucideIcon> = {
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  Dumbbell,
  ToyBrick,
};

const stats = [
  { icon: Users2, target: 12400, suffix: "+", format: "comma", label: "Active sellers" },
  { icon: Box, target: 3.2, suffix: "M", format: "decimal", label: "Products listed" },
  { icon: Star, target: 4.9, suffix: "/5", format: "decimal", label: "Buyer satisfaction" },
] as const;

export default function HomePage() {
  useDocumentMeta(
    "Marketly — One platform. Thousands of stores.",
    "Marketly is a multi-vendor marketplace. Discover unique products from independent sellers worldwide, all in a single seamless checkout.",
  );

  const count = useCart((s) => s.count());
  const add = useCart((s) => s.add);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<TrendingProduct[]>([]);
  const [featured, setFeatured] = useState<FeaturedStore | null>(null);
  const [loading, setLoading] = useState(true);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [cats, prods, feat] = await Promise.all([
        getCategories(),
        getTrendingProducts(),
        getFeaturedStore(),
      ]);
      if (cancelled) return;
      setCategories(cats);
      setProducts(prods);
      setFeatured(feat);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ─── Navbar ─── */}
      <header
        className={`fixed left-1/2 top-0 z-50 -translate-x-1/2 transition-all duration-500 ease-out ${
          scrolled
            ? "mt-3 w-[min(94%,1100px)] rounded-full border border-border bg-white/95 px-6 py-2.5 shadow-lg backdrop-blur-md"
            : "mt-0 w-full rounded-none border-transparent bg-transparent px-8 py-5"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className={`flex items-center justify-center rounded-lg bg-[#043b3b] text-[#2dc088] transition-all duration-500 ${scrolled ? "h-8 w-8" : "h-10 w-10"}`}>
              <Store className={scrolled ? "h-4 w-4" : "h-5 w-5"} />
            </div>
            <span className={`font-semibold tracking-tight transition-all duration-500 ${scrolled ? "text-base text-[#043b3b]" : "text-xl text-white"}`}>
              Marketly
            </span>
          </Link>

          {/* Search Bar - Center */}
          <form onSubmit={handleSearch} className="relative flex-1 max-w-xs">
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full rounded-full border px-4 py-1.5 pl-8 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dc088] transition-all duration-500 ${
                scrolled
                  ? "border-gray-300 bg-white"
                  : "border-white/20 bg-white/10 text-white placeholder-white/50 backdrop-blur"
              }`}
            />
            <Search className={`absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-all duration-500 ${
              scrolled ? "text-gray-400" : "text-white/50"
            }`} />
          </form>

          <nav className="hidden items-center gap-1 md:flex">
            {[
              { label: "Home", to: "/" },
              { label: "Products", to: "/products" },
              { label: "Account", to: "/account" },
            ].map((n) => (
              <Link
                key={n.label}
                to={n.to}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  scrolled
                    ? "text-[#224c44] hover:bg-[#ccfbc3]/50"
                    : "text-white/85 hover:text-white"
                }`}
              >
                {n.label}
              </Link>
            ))}
            <Link
              to="/products"
              className={`relative ml-3 flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                scrolled
                  ? "bg-[#043b3b] text-white"
                  : "bg-white/15 text-white backdrop-blur"
              }`}
            >
              <ShoppingCart className="h-4 w-4" />
              Cart
              {count > 0 && (
                <span className="ml-1 rounded-full bg-[#2dc088] px-1.5 text-xs font-bold text-[#043b3b]">
                  {count}
                </span>
              )}
            </Link>
          </nav>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <section className="relative min-h-[600px] w-full overflow-hidden bg-[#043b3b] pb-24 pt-32 md:pt-40">
        {/* Decorative elements */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 top-20 h-72 w-72 rounded-full bg-[#2dc088]/10 blur-3xl" />
          <div className="absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-[#ccfbc3]/8 blur-3xl" />
          <div className="absolute right-1/4 top-1/3 h-1 w-32 rotate-45 bg-[#2dc088]/20 blur-sm" />
          <div className="absolute left-1/3 bottom-1/4 h-1 w-24 -rotate-12 bg-[#6d9d87]/20 blur-sm" />
        </div>

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-6 md:grid-cols-[1.1fr_1fr] md:px-10">
          {/* Left — text */}
          <div className="flex flex-col gap-6 text-white">
            <span className="w-fit rounded-full border border-[#2dc088]/40 bg-[#2dc088]/10 px-4 py-1.5 text-xs font-medium text-[#2dc088]">
              Multi-vendor marketplace
            </span>
            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              The infrastructure of
              <br />
              <span className="text-[#2dc088]">modern commerce</span>
            </h1>
            <p className="max-w-md text-base text-white/65 md:text-lg">
              Discover unique products from independent sellers worldwide.
              One platform, thousands of stores, a single seamless checkout.
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link
                to="/products"
                className="rounded-full bg-[#2dc088] px-7 py-3 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375]"
              >
                Start shopping
              </Link>
              <Link
                to="/seller/register"
                className="rounded-full border border-white/20 bg-white/5 px-7 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/10"
              >
                Open your store
              </Link>
            </div>
          </div>

          {/* Right — floating product cards */}
          <div className="relative hidden md:block">
            <div className="relative h-[420px]">
              {/* Card 1 — top left */}
              <div className="absolute left-4 top-0 w-48 rotate-[-3deg] rounded-2xl bg-white p-3 shadow-2xl shadow-black/20 transition hover:rotate-0">
                <div className="aspect-square overflow-hidden rounded-xl bg-[#f0f7f0]">
                  <img src={pWatch} alt="Watch" className="h-full w-full object-cover" />
                </div>
                <div className="mt-2 px-1">
                  <div className="text-xs font-medium text-[#224c44] truncate">Automatic Wristwatch</div>
                  <div className="text-sm font-bold text-[#043b3b]">$340</div>
                </div>
              </div>

              {/* Card 2 — center right */}
              <div className="absolute right-0 top-12 w-52 rotate-[2deg] rounded-2xl bg-white p-3 shadow-2xl shadow-black/20 transition hover:rotate-0">
                <div className="aspect-square overflow-hidden rounded-xl bg-[#f0f7f0]">
                  <img src={pHeadphones} alt="Headphones" className="h-full w-full object-cover" />
                </div>
                <div className="mt-2 px-1">
                  <div className="text-xs font-medium text-[#224c44] truncate">Noise-Cancelling Headphones</div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#043b3b]">$148</span>
                    <span className="text-xs text-[#6d9d87] line-through">$185</span>
                  </div>
                </div>
              </div>

              {/* Card 3 — bottom left */}
              <div className="absolute bottom-4 left-8 w-44 rotate-[4deg] rounded-2xl bg-white p-3 shadow-2xl shadow-black/20 transition hover:rotate-0">
                <div className="aspect-square overflow-hidden rounded-xl bg-[#f0f7f0]">
                  <img src={pSkincare} alt="Skincare" className="h-full w-full object-cover" />
                </div>
                <div className="mt-2 px-1">
                  <div className="text-xs font-medium text-[#224c44] truncate">Skincare Essentials</div>
                  <div className="text-sm font-bold text-[#043b3b]">$54</div>
                </div>
              </div>

              {/* Floating badge */}
              <div className="absolute bottom-16 right-8 rounded-full bg-[#ccfbc3] px-4 py-2 shadow-lg">
                <span className="text-xs font-semibold text-[#043b3b]">⭐ 12k+ sellers</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Stats bar ─── */}
      <section className="relative z-10 -mt-16 px-6">
        <div className="mx-auto max-w-5xl rounded-2xl bg-white p-6 shadow-xl shadow-[#043b3b]/5 md:p-8">
          <div className="grid gap-6 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ccfbc3] text-[#043b3b]">
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-2xl font-bold tracking-tight text-[#043b3b] md:text-3xl">
                    <CountUp target={s.target} format={s.format} />
                    <span>{s.suffix}</span>
                  </div>
                  <div className="text-sm text-[#6d9d87]">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Categories — mint background ─── */}
      <section className="mt-20 bg-[#ccfbc3]/30 py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-[#043b3b] md:text-4xl">
                Shop by category
              </h2>
              <p className="mt-2 text-sm text-[#6d9d87]">Browse our curated collections</p>
            </div>
            <Link to="/products" className="hidden items-center gap-1 text-sm font-medium text-[#224c44] hover:text-[#2dc088] md:flex">
              View all <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {categories.map((c) => {
              const Icon = ICON_MAP[c.icon] ?? LayoutGrid;
              return (
                <button
                  key={c.id}
                  className="flex flex-col items-center gap-3 rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md hover:-translate-y-0.5"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ccfbc3] text-[#043b3b]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-medium text-[#224c44]">{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── Trending products ─── */}
      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-[#043b3b] md:text-4xl">
                Trending now
              </h2>
              <p className="mt-2 text-sm text-[#6d9d87]">What everyone's adding to their carts</p>
            </div>
            <Link to="/products" className="hidden items-center gap-1 text-sm font-medium text-[#224c44] hover:text-[#2dc088] md:flex">
              Browse all <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => {
              const img = resolveImage(p.image);
              return (
                <Link
                  to={`/products/${p.id}`}
                  key={p.id}
                  className="group overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-lg hover:-translate-y-1"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#f0f7f0]">
                    <img
                      src={img}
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
                      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#224c44] backdrop-blur transition hover:bg-white"
                    >
                      <Heart className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="space-y-1.5 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-[#6d9d87]">
                      <Store className="h-3 w-3" />
                      {p.store}
                    </div>
                    <h3 className="line-clamp-2 text-sm font-medium leading-snug text-[#224c44]">
                      {p.name}
                    </h3>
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
                          add({ id: p.id, name: p.name, price: p.price, image: img });
                        }}
                        aria-label="Add to cart"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2dc088] text-[#043b3b] transition hover:bg-[#24a375]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── Sell everywhere — dark teal section ─── */}
      <section className="bg-[#043b3b] py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-3xl text-3xl font-bold leading-[1.1] tracking-tight text-white md:text-5xl">
            Sell everywhere people shop.{" "}
            <span className="text-[#6d9d87]">
              Online and in person. Across social and search.
            </span>
          </h2>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="group overflow-hidden rounded-3xl bg-white/5 ring-1 ring-white/10">
              <div className="aspect-[4/5] overflow-hidden">
                <img
                  src={lifestyle1}
                  alt="Curated lifestyle products"
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6">
                <span className="text-xs font-medium uppercase tracking-widest text-[#6d9d87]">
                  For shoppers
                </span>
                <h3 className="mt-2 text-xl font-bold text-white">
                  Discover what you love
                </h3>
                <p className="mt-2 text-sm text-white/60">
                  Thousands of independent brands, hand-picked collections, and
                  one frictionless checkout.
                </p>
              </div>
            </div>

            <div className="group overflow-hidden rounded-3xl bg-white/5 ring-1 ring-white/10">
              <div className="aspect-[4/5] overflow-hidden">
                <img
                  src={lifestyle2}
                  alt="Small business owner shipping orders"
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6">
                <span className="text-xs font-medium uppercase tracking-widest text-[#6d9d87]">
                  For sellers
                </span>
                <h3 className="mt-2 text-xl font-bold text-white">
                  Built to grow with you
                </h3>
                <p className="mt-2 text-sm text-white/60">
                  Launch a storefront in minutes, reach a global audience, and
                  ship orders from day one.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA — warm blush section ─── */}
      <section className="bg-[#d1afa2]/30 py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Become a seller */}
            <div className="relative overflow-hidden rounded-3xl bg-[#043b3b] p-8 text-white md:p-10">
              <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#2dc088]/20 blur-3xl" />
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#2dc088]/20">
                <Rocket className="h-5 w-5 text-[#2dc088]" />
              </div>
              <h3 className="text-2xl font-bold tracking-tight">
                Become a seller today
              </h3>
              <p className="mt-2 max-w-md text-sm text-white/65">
                Launch your own branded storefront in minutes. No code, no setup
                fees, instant payouts.
              </p>
              <button className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#2dc088] px-5 py-2.5 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375]">
                <Store className="h-4 w-4" />
                Create store
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Featured store */}
            {featured && (
              <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
                <div className="grid h-full grid-cols-[1fr_160px] md:grid-cols-[1fr_200px]">
                  <div className="flex flex-col justify-center p-7 md:p-8">
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#ccfbc3] px-3 py-1 text-xs font-medium text-[#043b3b]">
                      <Star className="h-3 w-3" /> Featured store
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-[#043b3b]">
                      {featured.name}
                    </h3>
                    {featured.tagline && (
                      <p className="mt-1.5 text-sm text-[#6d9d87]">
                        {featured.tagline}
                      </p>
                    )}
                    <button className="mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#e0ebe4] bg-white px-4 py-2 text-sm font-medium text-[#224c44] transition hover:bg-[#f0f7f0]">
                      <Store className="h-4 w-4" />
                      Visit store
                    </button>
                  </div>
                  <img
                    src={resolveImage(featured.image)}
                    alt={featured.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="bg-[#043b3b] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2dc088] text-[#043b3b]">
              <Store className="h-3.5 w-3.5" />
            </div>
            <span className="text-sm text-white/70">© 2026 Marketly. All rights reserved.</span>
          </div>
          <div className="flex gap-6 text-sm">
            <a href="#" className="text-white/50 transition hover:text-white">About</a>
            <a href="#" className="text-white/50 transition hover:text-white">Sellers</a>
            <a href="#" className="text-white/50 transition hover:text-white">Support</a>
            <a href="#" className="text-white/50 transition hover:text-white">Privacy</a>
          </div>
        </div>
      </footer>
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
      <span>({reviews})</span>
    </div>
  );
}

function CountUp({
  target,
  format,
  duration = 1800,
}: {
  target: number;
  format: "comma" | "decimal";
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && !started.current) {
            started.current = true;
            const start = performance.now();
            const tick = (now: number) => {
              const p = Math.min((now - start) / duration, 1);
              const eased = 1 - Math.pow(1 - p, 3);
              setValue(target * eased);
              if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }
        });
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target, duration]);

  const display =
    format === "comma"
      ? Math.round(value).toLocaleString()
      : value.toFixed(1);

  return <span ref={ref}>{display}</span>;
}
