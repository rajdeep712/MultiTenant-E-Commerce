"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Store } from "lucide-react";
import { toast } from "sonner";

import { useStorefront, useStoreProducts } from "@/hooks/use-storefront";
import { fetchProductSizeGuide } from "@/hooks/use-marketplace";
import { trackEvent } from "@/lib/analytics";
import type {
  CraftLayout,
  StorefrontData,
  StorefrontProduct,
  StorefrontProductList,
  StorefrontProductVariant,
  StorefrontStore,
} from "@/lib/storefront-types";
import {
  cartLineKey,
  normalizeSizeLabel,
  type CartLine,
} from "@/lib/cart-types";
import { useAuthStore } from "@/stores/auth-store";
import { useStoreCartStore } from "@/stores/store-cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import {
  toAetherProduct,
  toPulseProduct,
  type RenderProduct,
} from "./product-mapper";
import { getTemplateOverlays } from "./overlay-registry";

export type StorefrontPage = "home" | "shop" | "product";

export interface StoreCartItem {
  id: string;
  variantId: string;
  sizeLabel: string | null;
  productId: string;
  productSlug: string;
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
  sizeLabel?: string | null;
  selectedVariants?: Record<string, string>;
  variantId?: string;
}

interface StorefrontContextValue {
  slug: string;
  store: StorefrontStore;
  layout: CraftLayout | null;
  products: StorefrontProduct[];
  catalogLoading: boolean;
  catalogError: string | null;
  reloadCatalog: () => void;
  page: StorefrontPage;
  cart: StoreCartItem[];
  cartCount: number;
  wishlist: RenderProduct[];
  wishlistIds: string[];
  cartOpen: boolean;
  wishlistOpen: boolean;
  searchOpen: boolean;
  isAuthenticated: boolean;
  authLoading: boolean;
  cartLoading: boolean;
  cartBusy: Record<string, boolean>;
  goLogin: () => void;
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
  ) => Promise<boolean>;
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
  initialStorefront = null,
  initialCatalog = null,
  children,
}: {
  slug: string;
  initialStorefront?: StorefrontData | null;
  initialCatalog?: StorefrontProductList | null;
  children: ReactNode;
}) {
  const storefront = useStorefront(slug, initialStorefront);
  const catalog = useStoreProducts(slug, initialCatalog);
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const authLoading = useAuthStore((state) => state.isLoading);
  const cartLines = useStoreCartStore((state) => state.items);
  const cartStatus = useStoreCartStore((state) => state.status);
  const cartBusy = useStoreCartStore((state) => state.busy);
  const loadStoreCart = useStoreCartStore((state) => state.load);
  const addStoreItem = useStoreCartStore((state) => state.addItem);
  const updateStoreItem = useStoreCartStore((state) => state.updateQuantity);
  const removeStoreItem = useStoreCartStore((state) => state.removeItem);
  const resetStoreCart = useStoreCartStore((state) => state.reset);
  const globalWishlistIds = useWishlistStore((state) => state.ids);
  const wishlistStatus = useWishlistStore((state) => state.status);
  const toggleWishlistItem = useWishlistStore((state) => state.toggle);
  const pendingAddHandled = useRef(false);
  const addInFlight = useRef<Set<string>>(new Set());

  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const store = storefront.data?.store ?? null;
  const layout = storefront.data?.layout ?? null;
  const products = useMemo(
    () => catalog.data?.products ?? storefront.data?.products ?? [],
    [catalog.data, storefront.data],
  );

  const catalogLoading = catalog.loading;
  const catalogError = catalog.error;
  const reloadCatalog = catalog.reload;

  useEffect(() => {
    if (!store || authLoading) return;

    if (!isAuthenticated) {
      if (useStoreCartStore.getState().storeId) {
        resetStoreCart();
      }
      return;
    }

    void loadStoreCart(store.id);
  }, [
    authLoading,
    isAuthenticated,
    loadStoreCart,
    resetStoreCart,
    store,
  ]);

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
      .filter((line) => line.group.storeId === store.id)
      .map((line) => {
        const source = products.find(
          (product) => product.slug === line.group.slug,
        );
        const product = toRenderProduct(source ?? fallbackProduct(line));
        const variantLabel =
          line.variant.name || line.variant.variantValue || "Default";

        return {
          id: cartLineKey(line.variantId, line.sizeLabel),
          variantId: line.variantId,
          sizeLabel: line.sizeLabel,
          productId: product.id,
          productSlug: line.group.slug,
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

  const wishlist = useMemo<RenderProduct[]>(() => {
    if (!store) return [];
    const productsById = new Map(products.map((product) => [product.id, product]));

    return globalWishlistIds.flatMap((id) => {
      const product = productsById.get(id);
      return product ? [toRenderProduct(product)] : [];
    });
  }, [globalWishlistIds, products, store, toRenderProduct]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const wishlistIds = useMemo(
    () => wishlist.map((item) => item.id),
    [wishlist],
  );

  useEffect(() => {
    if (!store) return;
    trackEvent({
      storeId: store.id,
      type: "PAGE_VIEW",
      channel: "STOREFRONT",
      path: pathname,
    });
  }, [store, pathname]);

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
    if (pendingAddHandled.current) return;

    const params = new URLSearchParams(window.location.search);
    const variantId = params.get("addVariant");
    if (!variantId) return;

    pendingAddHandled.current = true;

    const sizeLabel = normalizeSizeLabel(params.get("sizeLabel"));
    const rawQuantity = Number(
      params.get("qty") ?? params.get("quantity") ?? 1,
    );
    const quantity = Number.isFinite(rawQuantity)
      ? Math.max(1, Math.min(Math.floor(rawQuantity), 99))
      : 1;

    params.delete("addVariant");
    params.delete("sizeLabel");
    params.delete("qty");
    params.delete("quantity");
    params.delete("cart");
    const query = params.toString();
    router.replace(`/store/${slug}${query ? `?${query}` : ""}`, {
      scroll: false,
    });

    void addStoreItem(store.id, variantId, quantity, sizeLabel || undefined)
      .then(() => {
        setCartOpen(true);
        toast.success("Added to your cart.");
      })
      .catch(() => {
        toast.error("Couldn't add this item to your cart.");
      });
  }, [
    authLoading,
    isAuthenticated,
    store,
    addStoreItem,
    router,
    slug,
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
    (productSlug: string) => {
      if (store) {
        const product = products.find((item) => item.slug === productSlug);
        trackEvent({
          storeId: store.id,
          type: "PRODUCT_CLICK",
          channel: "STOREFRONT",
          productGroupId: product?.id,
          path: `/store/${slug}/products/${productSlug}`,
        });
      }
      router.push(`/store/${slug}/products/${productSlug}`);
    },
    [router, slug, store, products],
  );
  const goOrders = useCallback(() => {
    if (!store) return;
    router.push(`/account/orders?storeId=${encodeURIComponent(store.id)}`);
  }, [router, store]);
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
    if (!store) return;
    const target = `/checkout?storeId=${encodeURIComponent(store.id)}`;
    if (!useAuthStore.getState().isAuthenticated) {
      router.push(
        `/login?redirect_url=${encodeURIComponent(target)}&reason=checkout`,
      );
      return;
    }
    router.push(target);
  }, [router, store]);

  const goLogin = useCallback(() => {
    setCartOpen(false);
    router.push(
      `/login?redirect_url=${encodeURIComponent(
        `/store/${slug}?cart=1`,
      )}&reason=cart`,
    );
  }, [router, slug]);

  const addToCart = useCallback(
    async (
      product: RenderProduct,
      quantity = 1,
      options: AddToCartOptions = {},
    ): Promise<boolean> => {
      if (!store) return false;

      const variant = resolveVariant(product, options);
      if (!variant) {
        toast.error("This product is not available right now.");
        return false;
      }
      if (!isAvailable(variant)) {
        toast.error("This variant is out of stock.");
        return false;
      }

      if (options.sizeLabel === undefined) {
        try {
          const guide = await fetchProductSizeGuide(product.slug);
          const nestedVariant =
            guide?.variants.find(
              (entry) => entry.id === variant.variantId,
            ) ??
            (guide?.variants.length === 1 ? guide.variants[0] : null);
          if (nestedVariant?.nestedSizeEnabled) {
            toast.info("Select a size to add this item.");
            setCartOpen(false);
            goProduct(product.slug);
            return false;
          }
        } catch {
          toast.error("Couldn't check available sizes for this item.");
          return false;
        }
      }

      const sizeLabel = normalizeSizeLabel(options.sizeLabel);
      const lineKey = cartLineKey(variant.variantId, sizeLabel);
      const qty = Math.max(
        1,
        Math.min(Math.floor(quantity), Math.max(1, variant.quantity)),
      );

      if (authLoading) return false;

      if (!isAuthenticated) {
        const sizeParam = sizeLabel
          ? `&sizeLabel=${encodeURIComponent(sizeLabel)}`
          : "";
        router.push(
          `/login?redirect_url=${encodeURIComponent(
            `/store/${slug}?addVariant=${encodeURIComponent(
              variant.variantId,
            )}${sizeParam}&qty=${qty}&cart=1`,
          )}&reason=cart`,
        );
        return false;
      }

      if (addInFlight.current.has(lineKey)) return false;
      addInFlight.current.add(lineKey);

      try {
        await addStoreItem(
          store.id,
          variant.variantId,
          qty,
          sizeLabel || undefined,
        );
      } catch {
        toast.error("Couldn't add this item to your cart.");
        return false;
      } finally {
        addInFlight.current.delete(lineKey);
      }

      setCartOpen(true);
      toast.success("Added to your cart.");
      return true;
    },
    [
      addStoreItem,
      authLoading,
      goProduct,
      isAuthenticated,
      router,
      slug,
      store,
    ],
  );

  const updateCartQty = useCallback(
    (id: string, quantity: number) => {
      if (!store) return;
      const line = cartLines.find(
        (entry) => cartLineKey(entry.variantId, entry.sizeLabel) === id,
      );
      if (!line) return;
      if (quantity <= 0) {
        void removeStoreItem(store.id, line.variantId, line.sizeLabel).catch(
          () => toast.error("Couldn't update your cart."),
        );
        return;
      }
      void updateStoreItem(
        store.id,
        line.variantId,
        line.sizeLabel,
        Math.floor(quantity),
      ).catch(() => toast.error("Couldn't update your cart."));
    },
    [cartLines, removeStoreItem, store, updateStoreItem],
  );

  const removeCartItem = useCallback(
    (id: string) => {
      if (!store) return;
      const line = cartLines.find(
        (entry) => cartLineKey(entry.variantId, entry.sizeLabel) === id,
      );
      if (!line) return;
      void removeStoreItem(store.id, line.variantId, line.sizeLabel).catch(
        () => toast.error("Couldn't remove this item."),
      );
    },
    [cartLines, removeStoreItem, store],
  );

  const toggleWishlist = useCallback(
    (product: RenderProduct, event?: { stopPropagation?: () => void }) => {
      event?.stopPropagation?.();

      if (authLoading) return;

      if (!isAuthenticated) {
        const search =
          typeof window !== "undefined" ? window.location.search : "";
        const target = `${pathname}${search}`;
        router.push(
          `/login?redirect_url=${encodeURIComponent(target)}&reason=wishlist`,
        );
        return;
      }

      if (
        wishlistStatus === "loading" ||
        useWishlistStore.getState().busy[product.id]
      ) {
        return;
      }

      void toggleWishlistItem(product.id).catch(() => {
        toast.error("Couldn't update your wishlist.");
      });
    },
    [
      authLoading,
      isAuthenticated,
      pathname,
      router,
      toggleWishlistItem,
      wishlistStatus,
    ],
  );

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const openWishlist = useCallback(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      const search =
        typeof window !== "undefined" ? window.location.search : "";
      const target = `${pathname}${search}`;
      router.push(
        `/login?redirect_url=${encodeURIComponent(target)}&reason=wishlist`,
      );
      return;
    }

    setWishlistOpen(true);
  }, [authLoading, isAuthenticated, pathname, router]);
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

  const cartLoading =
    Boolean(store) &&
    isAuthenticated &&
    (cartStatus === "idle" ||
      (cartStatus === "loading" && cartLines.length === 0));

  const value = useMemo<StorefrontContextValue | null>(() => {
    if (!store) return null;
    return {
      slug,
      store,
      layout,
      products,
      catalogLoading,
      catalogError,
      reloadCatalog,
      page,
      cart,
      cartCount,
      wishlist,
      wishlistIds,
      cartOpen,
      wishlistOpen,
      searchOpen,
      isAuthenticated,
      authLoading,
      cartLoading,
      cartBusy,
      goLogin,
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
    catalogLoading,
    catalogError,
    reloadCatalog,
    page,
    cart,
    cartCount,
    wishlist,
    wishlistIds,
    cartOpen,
    wishlistOpen,
    searchOpen,
    isAuthenticated,
    authLoading,
    cartLoading,
    cartBusy,
    goLogin,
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
      <div className="storefront-root">
        {children}
        <Overlays />
      </div>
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
      catalogLoading: false,
      catalogError: null,
      reloadCatalog: noop,
      page: "home",
      cart: [],
      cartCount: 0,
      wishlist: [],
      wishlistIds: [],
      cartOpen: false,
      wishlistOpen: false,
      searchOpen: false,
      isAuthenticated: true,
      authLoading: false,
      cartLoading: false,
      cartBusy: {},
      goLogin: noop,
      navigate: noop,
      goHome: noop,
      goShop: noop,
      goProduct: noop,
      goOrders: noop,
      goCheckout: noop,
      addToCart: async () => false,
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
      <div className="storefront-root">{children}</div>
    </StorefrontContext.Provider>
  );
}
