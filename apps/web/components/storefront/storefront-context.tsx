"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Store } from "lucide-react";

import { useStorefront, useStoreProducts } from "@/hooks/use-storefront";
import type {
  CraftLayout,
  StorefrontProduct,
  StorefrontStore,
} from "@/lib/storefront-types";
import type { RenderProduct } from "./product-mapper";
import { getTemplateOverlays } from "./overlay-registry";

export type StorefrontPage = "home" | "shop" | "product";

export interface StoreCartItem {
  id: string;
  productId: string;
  product: RenderProduct;
  quantity: number;
  color?: string;
  size?: string;
  selectedVariants?: Record<string, string>;
}

export interface AddToCartOptions {
  color?: string;
  size?: string;
  selectedVariants?: Record<string, string>;
}

interface StorefrontContextValue {
  slug: string;
  store: StorefrontStore;
  layout: CraftLayout | null;
  products: StorefrontProduct[];
  page: StorefrontPage;
  cart: StoreCartItem[];
  cartCount: number;
  wishlist: RenderProduct[];
  wishlistIds: string[];
  cartOpen: boolean;
  wishlistOpen: boolean;
  searchOpen: boolean;
  navigate: (page: string) => void;
  goHome: () => void;
  goShop: () => void;
  goProduct: (slug: string) => void;
  addToCart: (
    product: RenderProduct,
    quantity?: number,
    options?: AddToCartOptions,
  ) => void;
  updateCartQty: (id: string, quantity: number) => void;
  removeCartItem: (id: string) => void;
  toggleWishlist: (
    product: RenderProduct,
    event?: { stopPropagation?: () => void },
  ) => void;
  openCart: () => void;
  closeCart: () => void;
  openWishlist: () => void;
  closeWishlist: () => void;
  openSearch: () => void;
  closeSearch: () => void;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function useStorefrontContext(): StorefrontContextValue {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error(
      "useStorefrontContext must be used within a StorefrontProvider",
    );
  }
  return ctx;
}

function variantKey(item: {
  color?: string;
  size?: string;
  selectedVariants?: Record<string, string>;
}): string {
  if (item.selectedVariants && Object.keys(item.selectedVariants).length > 0) {
    return `v:${Object.entries(item.selectedVariants)
      .map(([k, v]) => `${k}=${v}`)
      .join("|")}`;
  }
  return `c:${item.color ?? ""}-s:${item.size ?? ""}`;
}

function StoreSkeleton() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
    </div>
  );
}

function StoreMessage({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-white px-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center">
        <Store className="w-6 h-6 text-gray-400" />
      </div>
      <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
      <p className="text-sm text-gray-500 max-w-sm">{description}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 px-5 py-2.5 rounded-full bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function StorefrontProvider({
  slug,
  children,
}: {
  slug: string;
  children: ReactNode;
}) {
  const storefront = useStorefront(slug);
  const catalog = useStoreProducts(slug);
  const router = useRouter();
  const pathname = usePathname();

  const [cart, setCart] = useState<StoreCartItem[]>([]);
  const [wishlist, setWishlist] = useState<RenderProduct[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const store = storefront.data?.store ?? null;
  const layout = storefront.data?.layout ?? null;
  const products = useMemo(
    () => catalog.data?.products ?? storefront.data?.products ?? [],
    [catalog.data, storefront.data],
  );

  const goHome = useCallback(() => router.push(`/store/${slug}`), [router, slug]);
  const goShop = useCallback(
    () => router.push(`/store/${slug}/products`),
    [router, slug],
  );
  const goProduct = useCallback(
    (productSlug: string) => router.push(`/store/${slug}/products/${productSlug}`),
    [router, slug],
  );
  const navigate = useCallback(
    (page: string) => {
      if (page === "shop") goShop();
      else goHome();
    },
    [goShop, goHome],
  );

  const addToCart = useCallback(
    (product: RenderProduct, quantity = 1, options: AddToCartOptions = {}) => {
      const { color, size, selectedVariants } = options;
      const key = variantKey({ color, size, selectedVariants });
      setCart((prev) => {
        const index = prev.findIndex(
          (item) => item.productId === product.id && variantKey(item) === key,
        );
        if (index > -1) {
          const next = [...prev];
          next[index] = {
            ...next[index],
            quantity: next[index].quantity + quantity,
          };
          return next;
        }
        return [
          ...prev,
          {
            id: `${product.id}-${key}-${prev.length}`,
            productId: product.id,
            product,
            quantity,
            color,
            size,
            selectedVariants,
          },
        ];
      });
      setCartOpen(true);
    },
    [],
  );

  const updateCartQty = useCallback((id: string, quantity: number) => {
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((item) => item.id !== id)
        : prev.map((item) =>
            item.id === id ? { ...item, quantity } : item,
          ),
    );
  }, []);

  const removeCartItem = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toggleWishlist = useCallback(
    (product: RenderProduct, event?: { stopPropagation?: () => void }) => {
      event?.stopPropagation?.();
      setWishlist((prev) =>
        prev.some((item) => item.id === product.id)
          ? prev.filter((item) => item.id !== product.id)
          : [...prev, product],
      );
    },
    [],
  );

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const openWishlist = useCallback(() => setWishlistOpen(true), []);
  const closeWishlist = useCallback(() => setWishlistOpen(false), []);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  const page: StorefrontPage = useMemo(() => {
    const base = `/store/${slug}`;
    const rest = pathname.startsWith(base) ? pathname.slice(base.length) : "";
    if (rest === "" || rest === "/") return "home";
    if (rest === "/products" || rest === "/products/") return "shop";
    return "product";
  }, [pathname, slug]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const wishlistIds = wishlist.map((item) => item.id);

  const value = useMemo<StorefrontContextValue | null>(() => {
    if (!store) return null;
    return {
      slug,
      store,
      layout,
      products,
      page,
      cart,
      cartCount,
      wishlist,
      wishlistIds,
      cartOpen,
      wishlistOpen,
      searchOpen,
      navigate,
      goHome,
      goShop,
      goProduct,
      addToCart,
      updateCartQty,
      removeCartItem,
      toggleWishlist,
      openCart,
      closeCart,
      openWishlist,
      closeWishlist,
      openSearch,
      closeSearch,
    };
  }, [
    slug,
    store,
    layout,
    products,
    page,
    cart,
    cartCount,
    wishlist,
    wishlistIds,
    cartOpen,
    wishlistOpen,
    searchOpen,
    navigate,
    goHome,
    goShop,
    goProduct,
    addToCart,
    updateCartQty,
    removeCartItem,
    toggleWishlist,
    openCart,
    closeCart,
    openWishlist,
    closeWishlist,
    openSearch,
    closeSearch,
  ]);

  if (storefront.loading) return <StoreSkeleton />;

  if (storefront.notFound) {
    return (
      <StoreMessage
        title="Store not found"
        description="The store you are looking for does not exist or is no longer available."
      />
    );
  }

  if (storefront.error || !value) {
    return (
      <StoreMessage
        title="Something went wrong"
        description={
          storefront.error ?? "We couldn't load this store right now."
        }
        onRetry={storefront.reload}
      />
    );
  }

  const Overlays = getTemplateOverlays(value.store.template);

  return (
    <StorefrontContext.Provider value={value}>
      {children}
      <Overlays />
    </StorefrontContext.Provider>
  );
}
