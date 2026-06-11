import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useDocumentMeta } from "@/hooks/use-document-meta";
import {
  Store as StoreIcon,
  ShoppingCart,
  Heart,
  Plus,
  Minus,
  Truck,
  RotateCcw,
  ShieldCheck,
  Star,
  ChevronRight,
  Zap,
} from "lucide-react";
import { useCart } from "@/stores/cart";
import Navbar from "@/components/layout/Navbar";
import {
  getProduct,
  getRelatedProducts,
  type ProductDetail,
  type TrendingProduct,
} from "@/lib/home.functions";

import pHeadphones from "@/assets/p-headphones.jpg";
import pTote from "@/assets/p-tote.jpg";
import pWatch from "@/assets/p-watch.jpg";
import pSkincare from "@/assets/p-skincare.jpg";

const IMAGE_MAP: Record<string, string> = {
  "/src/assets/p-headphones.jpg": pHeadphones,
  "/src/assets/p-tote.jpg": pTote,
  "/src/assets/p-watch.jpg": pWatch,
  "/src/assets/p-skincare.jpg": pSkincare,
};
const resolveImage = (src: string | null | undefined) =>
  (src && IMAGE_MAP[src]) || src || "";

export default function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<TrendingProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const add = useCart((s) => s.add);

  useEffect(() => {
    if (!productId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setNotFound(false);
      const p = await getProduct(productId);
      if (cancelled) return;
      if (!p) { setNotFound(true); setLoading(false); return; }
      const rel = await getRelatedProducts(productId);
      if (cancelled) return;
      setProduct(p);
      setRelated(rel);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [productId]);

  const gallery = useMemo(
    () => product?.gallery.map(resolveImage).filter(Boolean) ?? [],
    [product],
  );
  const [activeImage, setActiveImage] = useState("");
  const [color, setColor] = useState<string | undefined>();
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<"description" | "specs" | "reviews">("description");

  useEffect(() => {
    if (!product) return;
    setActiveImage(gallery[0] ?? "");
    setColor(product.colors[0]);
    setQty(1);
    setTab("description");
  }, [product, gallery]);

  useDocumentMeta(
    product ? `${product.name} — Marketly` : "Product — Marketly",
    product?.description?.split("\n\n")[0],
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-[#6d9d87]">Loading...</p>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#043b3b]">Product not found</h1>
          <Link to="/" className="mt-3 inline-block text-sm text-[#2dc088] underline">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  const savings = product.original != null ? product.original - product.price : 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="mx-auto max-w-7xl px-6 py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-[#6d9d87]">
          <Link to="/" className="hover:text-[#224c44]">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/products" className="hover:text-[#224c44]">Products</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-[#224c44] font-medium">{product.name}</span>
        </nav>

        {/* Product */}
        <section className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          {/* Gallery */}
          <div className="flex flex-col items-center">
            <div className="relative w-full max-w-md aspect-[4/5] overflow-hidden rounded-2xl bg-[#f0f7f0]">
              <img src={activeImage} alt={product.name} className="h-full w-full object-cover" />
              {product.badge && (
                <span className={`absolute left-4 top-4 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  product.badgeTone === "new" ? "bg-[#2dc088] text-[#043b3b]" : "bg-[#043b3b] text-white"
                }`}>
                  {product.badge}
                </span>
              )}
              <button aria-label="Save" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 backdrop-blur transition hover:bg-white">
                <Heart className="h-4 w-4 text-[#224c44]" />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-center gap-2">
              {gallery.concat(Array(Math.max(0, 4 - gallery.length)).fill(gallery[0])).slice(0, 4).map((img: string, i: number) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(img)}
                  className={`h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    activeImage === img ? "border-[#2dc088]" : "border-[#e0ebe4] hover:border-[#6d9d87]"
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Details */}
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#6d9d87]">
              <StoreIcon className="h-3 w-3" />
              {product.store.name}
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#043b3b] md:text-4xl">
              {product.name}
            </h1>
            <div className="mt-3 flex items-center gap-2">
              <Stars rating={product.rating} />
              <span className="text-xs text-[#6d9d87]">
                {product.rating} ({product.reviews} reviews)
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-[#043b3b]">${product.price}</span>
              {product.original && (
                <span className="text-base text-[#6d9d87] line-through">${product.original}</span>
              )}
              {savings > 0 && (
                <span className="rounded-full bg-[#ccfbc3] px-2.5 py-1 text-xs font-semibold text-[#043b3b]">
                  Save ${savings.toFixed(0)}
                </span>
              )}
            </div>

            {product.description && (
              <p className="mt-5 text-sm leading-relaxed text-[#6d9d87]">
                {product.description.split("\n\n")[0]}
              </p>
            )}

            {product.colors.length > 0 && (
              <div className="mt-6">
                <div className="text-sm font-medium text-[#224c44]">Color</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.colors.map((c: string) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                        color === c
                          ? "border-[#2dc088] bg-[#ccfbc3]/40 text-[#043b3b]"
                          : "border-[#e0ebe4] text-[#224c44] hover:border-[#6d9d87]"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex items-center gap-5">
              <div className="text-sm font-medium text-[#224c44]">Quantity</div>
              <div className="flex items-center rounded-full border border-[#e0ebe4]">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center text-[#6d9d87] hover:text-[#224c44]"
                  aria-label="Decrease"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-medium text-[#043b3b]">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(product.stock || 99, q + 1))}
                  className="flex h-9 w-9 items-center justify-center text-[#6d9d87] hover:text-[#224c44]"
                  aria-label="Increase"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {product.stock > 0 && (
                <span className="text-xs text-[#6d9d87]">in stock · {product.stock} left</span>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() =>
                  add({ id: product.id, name: product.name, price: product.price, image: activeImage }, qty)
                }
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#2dc088] px-6 py-3 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375]"
              >
                <ShoppingCart className="h-4 w-4" />
                Add to cart
              </button>
              <button className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#e0ebe4] bg-white px-6 py-3 text-sm font-semibold text-[#224c44] transition hover:bg-[#f0f7f0]">
                <Zap className="h-4 w-4" />
                Buy now
              </button>
              <button
                aria-label="Save"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e0ebe4] bg-white transition hover:bg-[#f0f7f0]"
              >
                <Heart className="h-4 w-4 text-[#224c44]" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-[#ccfbc3]/20 p-5">
              <Feature icon={Truck} label="Free shipping" />
              <Feature icon={RotateCcw} label="30-day returns" />
              <Feature icon={ShieldCheck} label="2-year warranty" />
            </div>
          </div>
        </section>

        {/* Tabs */}
        <section className="mt-10">
          <div className="flex gap-1 border-b border-[#e0ebe4]">
            {([
              { key: "description", label: "Description" },
              { key: "specs", label: "Specifications" },
              { key: "reviews", label: `Reviews (${product.reviews})` },
            ] as const).map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`relative px-4 py-2.5 text-sm font-medium transition ${
                  tab === t.key ? "text-[#043b3b]" : "text-[#6d9d87] hover:text-[#224c44]"
                }`}
              >
                {t.label}
                {tab === t.key && (
                  <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#2dc088]" />
                )}
              </button>
            ))}
          </div>
          <div className="mt-5 rounded-2xl bg-white p-7 text-sm leading-relaxed text-[#6d9d87] shadow-sm">
            {tab === "description" &&
              (product.description ?? "No description available.")
                .split("\n\n")
                .map((para: string, i: number) => (
                  <p key={i} className={i > 0 ? "mt-4" : undefined}>{para}</p>
                ))}
            {tab === "specs" && (
              <ul className="grid gap-2 sm:grid-cols-2">
                <Spec k="Store" v={product.store.name} />
                {product.category && <Spec k="Category" v={product.category.label} />}
                <Spec k="In stock" v={`${product.stock}`} />
                {product.colors.length > 0 && <Spec k="Available colors" v={product.colors.join(", ")} />}
              </ul>
            )}
            {tab === "reviews" && (
              <div className="text-center">Average rating {product.rating} from {product.reviews} buyers.</div>
            )}
          </div>
        </section>

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-12">
            <div className="mb-5 flex items-end justify-between">
              <h2 className="text-xl font-bold tracking-tight text-[#043b3b]">You may also like</h2>
              <Link to="/products" className="flex items-center gap-1 text-sm font-medium text-[#6d9d87] hover:text-[#224c44]">
                Browse all <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => {
                const img = resolveImage(p.image);
                return (
                  <Link
                    to={`/products/${p.id}`}
                    key={p.id}
                    className="group overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-lg hover:-translate-y-0.5"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#f0f7f0]">
                      <img src={img} alt={p.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                      {p.badge && (
                        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          p.badgeTone === "new" ? "bg-[#2dc088] text-[#043b3b]" : "bg-[#043b3b] text-white"
                        }`}>
                          {p.badge}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-[#6d9d87]">
                        <StoreIcon className="h-3 w-3" />
                        {p.store}
                      </div>
                      <h3 className="line-clamp-1 text-sm font-medium text-[#224c44]">{p.name}</h3>
                      <div className="flex items-center justify-between pt-0.5">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-sm font-bold text-[#043b3b]">${p.price}</span>
                          {p.original && <span className="text-xs text-[#6d9d87] line-through">${p.original}</span>}
                        </div>
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2dc088] text-[#043b3b]">
                          <Plus className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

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

function Feature({ icon: Icon, label }: { icon: typeof Truck; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 text-xs text-[#6d9d87]">
      <Icon className="h-5 w-5 text-[#2dc088]" />
      <span>{label}</span>
    </div>
  );
}

function Spec({ k, v }: { k: string; v: string }) {
  return (
    <li className="flex items-center justify-between gap-3 border-b border-[#e0ebe4] py-2 last:border-none">
      <span className="text-[#6d9d87]">{k}</span>
      <span className="font-medium text-[#224c44]">{v}</span>
    </li>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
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
  );
}
