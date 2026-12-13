"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Store } from "lucide-react";
import { toast } from "sonner";

import { useStorefront, useStoreProducts } from "@/hooks/use-storefront";
import type {
  CraftLayout,
  StorefrontProduct,
  StorefrontProductVariant,
  StorefrontStore,
} from "@/lib/storefront-types";
import type { AddCartItemInput, CartLine } from "@/lib/cart-types";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";
import {
  toAetherProduct,
  toPulseProduct,
  type RenderProduct,
} from "./product-mapper";
import { getTemplateOverlays } from "./overlay-registry";

export type StorefrontPage = "home" | "shop" | "product" | "orders";

export interface StoreCartItem {
  id: string;
  variantId: string;
  productId: string;
  product: RenderProduct;
  quantity: number;
  maxQuantity: number;
  unitPrice: number;
  variantLabel: string;
  variantImage: string | null;
  color?: string;
  size?: string;
  selectedVariants?: Record<string, string>;
}

export interface AddToCartOptions {
  color?: string;
  size?: string;
  selectedVariants?: Record<string, string>;
  variantId?: string;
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
  goOrders: () => void;
  goCheckout: () => void;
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

const PENDING_ADD_KEY = "marketly.storefront.pending-add.v1";
const PENDING_ADD_TTL = 30 * 60 * 1000;

interface PendingAdd {
  slug: string;
  variantId: string;
  quantity: number;
  at: number;
}

const readPendingAdd = (): PendingAdd | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PENDING_ADD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingAdd>;
    if (
      typeof parsed.slug !== "string" ||
      typeof parsed.variantId !== "string" ||
      typeof parsed.quantity !== "number" ||
      typeof parsed.at !== "number"
    ) {
      window.localStorage.removeItem(PENDING_ADD_KEY);
      return null;
    }
    if (Date.now() - parsed.at > PENDING_ADD_TTL) {
      window.localStorage.removeItem(PENDING_ADD_KEY);
      return null;
    }
    return parsed as PendingAdd;
  } catch {
    return null;
  }
};

const clearPendingAdd = (): void => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PENDING_ADD_KEY);
  } catch {
    // Ignore storage failures.
  }
};

const isAvailable = (variant: StorefrontProductVariant): boolean =>
  variant.variantStatus !== "OUT_OF_STOCK" && variant.quantity > 0;

const variantValue = (variant: StorefrontProductVariant): string =>
  variant.variantValue?.trim() || variant.name;

const matchesType = (
  variant: StorefrontProductVariant,
  type: string,
  value: string,
): boolean => {
  const variantType = variant.variantType?.trim() ?? "";
  return (
    variantType.toLowerCase() === type.toLowerCase() &&
    variantValue(variant).toLowerCase() === value.toLowerCase()
  );
};

function resolveVariant(
  product: RenderProduct,
  options: AddToCartOptions,
): StorefrontProductVariant | null {
  const variants = product.storefrontVariants ?? [];

  if (options.variantId) {
    const exact = variants.find(
      (variant) => variant.variantId === options.variantId,
    );
    if (exact) return exact;
  }

  const selected = options.selectedVariants;
  if (selected && Object.keys(selected).length > 0) {
    const exact = variants.find((variant) =>
      Object.entries(selected).every(([type, value]) =>
        matchesType(variant, type, value),
      ),
    );
    if (exact) return exact;

    const partial = variants.find((variant) =>
      Object.entries(selected).some(([type, value]) =>
        matchesType(variant, type, value),
      ),
    );
    if (partial) return partial;
  }

  if (options.color) {
    const match = variants.find((variant) => {
      const type = variant.variantType?.toLowerCase() ?? "";
      return (
        /colou?r/.test(type) &&
        variantValue(variant).toLowerCase() === options.color!.toLowerCase()
      );
    });
    if (match) return match;
  }

  if (options.size) {
    const match = variants.find((variant) => {
      const type = variant.variantType?.toLowerCase() ?? "";
      return (
        type.includes("size") &&
        variantValue(variant).toLowerCase() === options.size!.toLowerCase()
      );
    });
    if (match) return match;
  }

  return variants.find(isAvailable) ?? variants[0] ?? null;
}

function fallbackProduct(line: CartLine): StorefrontProduct {
  const selling = line.variant.sellingPrice;
  const actual = line.variant.actualPrice;
  const image = line.variant.image;

  return {
    id: line.group.slug,
    slug: line.group.slug,
    name: line.group.title,
    price: selling,
    originalPrice: actual > selling ? actual : selling,
    discount:
      actual > selling && actual > 0
        ? Math.round(((actual - selling) / actual) * 100)
        : 0,
    rating: 0,
    reviewCount: 0,
    category: "",
    image,
    hoverImage: image,
    images: image ? [image] : [],
    description: null,
    inStock:
      line.variantStatus !== "OUT_OF_STOCK" && line.maxQuantity > 0,
    variants: [],
  };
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
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const authLoading = useAuthStore((state) => state.isLoading);
  const cartLines = useCartStore((state) => state.items);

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

  const toRenderProduct = useCallback(
    (product: StorefrontProduct): RenderProduct =>
      (store?.template ?? "pulse") === "aether"
        ? toAetherProduct(product)
        : toPulseProduct(product),
    [store?.template],
  );

  const cart = useMemo<StoreCartItem[]>(() => {
    if (!store) return [];

    return cartLines
      .filter((line) => line.group.storeSlug === store.slug)
      .map((line) => {
        const source = products.find(
          (product) => product.slug === line.group.slug,
        );
        const product = toRenderProduct(source ?? fallbackProduct(line));
        const variantLabel =
          line.variant.name || line.variant.variantValue || "Default";

        return {
          id: line.variantId,
          variantId: line.variantId,
          productId: product.id,
          product,
          quantity: line.quantity,
          maxQuantity: line.maxQuantity,
          unitPrice: line.variant.sellingPrice,
          variantLabel,
          variantImage: line.variant.image,
          selectedVariants: { Variant: variantLabel },
        };
      });
  }, [cartLines, products, store, toRenderProduct]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const wishlistIds = wishlist.map((item) => item.id);

  useEffect(() => {
    if (!store) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("cart") !== "1") return;

    setCartOpen(true);
    params.delete("cart");
    const query = params.toString();
    router.replace(`/store/${slug}${query ? `?${query}` : ""}`, {
      scroll: false,
    });
  }, [store, slug, router]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !store) return;

    const pending = readPendingAdd();
    if (!pending || pending.slug !== store.slug) return;
    clearPendingAdd();

    const source = products.find((product) =>
      product.variants.some(
        (variant) => variant.variantId === pending.variantId,
      ),
    );
    const variant = source?.variants.find(
      (item) => item.variantId === pending.variantId,
    );

    const input: AddCartItemInput = variant
      ? {
          variantId: variant.variantId,
          maxQuantity: variant.quantity,
          variantStatus: variant.variantStatus,
          returnPeriodDays: variant.returnPeriodDays,
          variant: {
            name: variant.name,
            variantValue: variant.variantValue,
            sellingPrice: variant.sellingPrice,
            actualPrice: variant.actualPrice,
            image: variant.image,
          },
          group: {
            slug: source?.slug ?? "",
            title: source?.name ?? "",
            brand: "",
            storeId: store.id,
            storeSlug: store.slug,
            storeName: store.name,
          },
          quantity: pending.quantity,
        }
      : {
          variantId: pending.variantId,
          maxQuantity: pending.quantity,
          variantStatus: "IN_STOCK",
          returnPeriodDays: 0,
          variant: {
            name: "Saved item",
            variantValue: null,
            sellingPrice: 0,
            actualPrice: 0,
            image: null,
          },
          group: {
            slug: "",
            title: "",
            brand: "",
            storeId: store.id,
            storeSlug: store.slug,
            storeName: store.name,
          },
          quantity: pending.quantity,
        };

    void useCartStore
      .getState()
      .addItem(input)
      .then(() => setCartOpen(true))
      .catch(() => toast.error("Couldn't restore your cart item."));
  }, [
    authLoading,
    isAuthenticated,
    store,
    products,
    catalog.loading,
  ]);

  const goHome = useCallback(
    () => router.push(`/store/${slug}`),
    [router, slug],
  );
  const goShop = useCallback(
    () => router.push(`/store/${slug}/products`),
    [router, slug],
  );
  const goProduct = useCallback(
    (productSlug: string) =>
      router.push(`/store/${slug}/products/${productSlug}`),
    [router, slug],
  );
  const goOrders = useCallback(
    () => router.push(`/store/${slug}/orders`),
    [router, slug],
  );
  const navigate = useCallback(
    (page: string) => {
      if (page === "shop") goShop();
      else if (page === "orders") goOrders();
      else goHome();
    },
    [goShop, goOrders, goHome],
  );

  const goCheckout = useCallback(() => {
    setCartOpen(false);
    const target = `/checkout?storeSlug=${encodeURIComponent(slug)}`;
    if (!useAuthStore.getState().isAuthenticated) {
      router.push(
        `/login?redirect_url=${encodeURIComponent(target)}&reason=checkout`,
      );
      return;
    }
    router.push(target);
  }, [router, slug]);

  const addToCart = useCallback(
    (
      product: RenderProduct,
      quantity = 1,
      options: AddToCartOptions = {},
    ) => {
      if (!store) return;

      const variant = resolveVariant(product, options);
      if (!variant) {
        toast.error("This product is not available right now.");
        return;
      }
      if (!isAvailable(variant)) {
        toast.error("This variant is out of stock.");
        return;
      }

      const qty = Math.max(
        1,
        Math.min(Math.floor(quantity), Math.max(1, variant.quantity)),
      );

      if (!useAuthStore.getState().isAuthenticated) {
        try {
          const pending: PendingAdd = {
            slug,
            variantId: variant.variantId,
            quantity: qty,
            at: Date.now(),
          };
          window.localStorage.setItem(PENDING_ADD_KEY, JSON.stringify(pending));
        } catch {
          // Ignore storage failures and continue to login.
        }
        toast.error("Please login first.");
        router.push(
          `/login?redirect_url=${encodeURIComponent(
            `/store/${slug}?cart=1`,
          )}&reason=cart`,
        );
        return;
      }

      const input: AddCartItemInput = {
        variantId: variant.variantId,
        maxQuantity: variant.quantity,
        variantStatus: variant.variantStatus,
        returnPeriodDays: variant.returnPeriodDays,
        variant: {
          name: variant.name,
          variantValue: variant.variantValue,
          sellingPrice: variant.sellingPrice,
          actualPrice: variant.actualPrice,
          image: variant.image,
        },
        group: {
          slug: product.slug,
          title: product.name,
          brand: "",
          storeId: store.id,
          storeSlug: store.slug,
          storeName: store.name,
        },
        quantity: qty,
      };

      void useCartStore
        .getState()
        .addItem(input)
        .then(() => setCartOpen(true))
        .catch(() => toast.error("Couldn't add this item to your cart."));
    },
    [router, slug, store],
  );

  const updateCartQty = useCallback((id: string, quantity: number) => {
    const storeApi = useCartStore.getState();
    if (quantity <= 0) {
      void storeApi
        .removeItem(id)
        .catch(() => toast.error("Couldn't update your cart."));
      return;
    }
    void storeApi
      .updateQuantity(id, Math.floor(quantity))
      .catch(() => toast.error("Couldn't update your cart."));
  }, []);

  const removeCartItem = useCallback((id: string) => {
    void useCartStore
      .getState()
      .removeItem(id)
      .catch(() => toast.error("Couldn't remove this item."));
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
    if (rest === "/orders" || rest.startsWith("/orders/")) return "orders";
    return "product";
  }, [pathname, slug]);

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
      goOrders,
      goCheckout,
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
    goOrders,
    goCheckout,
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

  if (!value) {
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

export function StorefrontStaticProvider({
  store,
  products,
  children,
}: {
  store: StorefrontStore;
  products: StorefrontProduct[];
  children: ReactNode;
}) {
  const value = useMemo<StorefrontContextValue>(() => {
    const noop = () => {};
    return {
      slug: store.slug,
      store,
      layout: null,
      products,
      page: "home",
      cart: [],
      cartCount: 0,
      wishlist: [],
      wishlistIds: [],
      cartOpen: false,
      wishlistOpen: false,
      searchOpen: false,
      navigate: noop,
      goHome: noop,
      goShop: noop,
      goProduct: noop,
      goOrders: noop,
      goCheckout: noop,
      addToCart: noop,
      updateCartQty: noop,
      removeCartItem: noop,
      toggleWishlist: noop,
      openCart: noop,
      closeCart: noop,
      openWishlist: noop,
      closeWishlist: noop,
      openSearch: noop,
      closeSearch: noop,
    };
  }, [store, products]);

  return (
    <StorefrontContext.Provider value={value}>
      {children}
    </StorefrontContext.Provider>
  );
}
