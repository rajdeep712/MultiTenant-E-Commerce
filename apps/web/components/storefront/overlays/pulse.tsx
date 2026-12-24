"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Search, Heart, X, ShoppingBag, Eye, ArrowRight } from "lucide-react";

import CartDrawer from "@/templates/pulse/sections/CartDrawer";
import type {
  CartItem as PulseCartItem,
  Product as PulseProduct,
} from "@/templates/pulse/types";
import { formatINR } from "@/lib/format";
import { firstAvailableVariant } from "../product-mapper";
import { useStorefrontContext } from "../storefront-context";

export default function PulseStoreOverlays() {
  const ctx = useStorefrontContext();
  const { cart, wishlist, cartOpen, wishlistOpen, searchOpen } = ctx;
  const [query, setQuery] = useState("");

  const cartItems: PulseCartItem[] = cart.map((item) => ({
    id: item.id,
    productId: item.productId,
    product: item.product as PulseProduct,
    quantity: item.quantity,
    color: item.color,
    size: item.size,
    selectedVariants: item.selectedVariants,
    variantId: item.variantId,
    sizeLabel: item.sizeLabel,
    unitPrice: item.unitPrice,
    variantLabel: item.variantLabel,
    variantImage: item.variantImage,
    maxQuantity: item.maxQuantity,
    productSlug: item.productSlug,
  }));

  const results = query.trim()
    ? ctx.products.filter(
        (product) =>
          product.name.toLowerCase().includes(query.toLowerCase()) ||
          product.category.toLowerCase().includes(query.toLowerCase()),
      )
    : [];

  const closeSearch = () => {
    ctx.closeSearch();
    setQuery("");
  };

  return (
    <>
      <CartDrawer
        isOpen={cartOpen}
        onClose={ctx.closeCart}
        cartItems={cartItems}
        onUpdateQuantity={ctx.updateCartQty}
        onRemoveItem={ctx.removeCartItem}
        onCheckout={ctx.goCheckout}
        isAuthenticated={ctx.isAuthenticated}
        authLoading={ctx.authLoading}
        cartLoading={ctx.cartLoading}
        busy={ctx.cartBusy}
        onLogin={ctx.goLogin}
        onProductClick={(productSlug) => {
          ctx.goProduct(productSlug);
          ctx.closeCart();
        }}
      />

      <AnimatePresence>
        {wishlistOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={ctx.closeWishlist}
              className="fixed inset-0 bg-black z-50 cursor-pointer"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.35 }}
              className="fixed inset-y-0 right-0 w-full sm:max-w-md bg-white z-50 p-6 flex flex-col shadow-xl border-l border-gray-200"
            >
              <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-500 fill-red-500" />
                  <h3 className="text-base font-bold text-gray-900">
                    Wishlist ({wishlist.length})
                  </h3>
                </div>
                <button onClick={ctx.closeWishlist} className="p-1">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-6 space-y-4">
                {wishlist.length === 0 ? (
                  <div className="py-16 text-center text-sm text-gray-500">
                    No favorited items yet. Tap the heart badge on cards to save
                    them.
                  </div>
                ) : (
                  wishlist.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3.5 rounded-[16px] bg-gray-50 border border-gray-200/60 hover:border-gray-300 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-10 h-12 object-cover rounded-[8px]"
                        />
                        <div>
                          <h4 className="text-xs font-semibold text-gray-900 line-clamp-1">
                            {item.name}
                          </h4>
                          <span className="text-[10px] font-bold text-gray-500">
                            {formatINR(item.price)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            ctx.goProduct((item as PulseProduct & { slug: string }).slug);
                            ctx.closeWishlist();
                          }}
                          className="p-2.5 rounded-full bg-white border border-gray-200 hover:border-gray-900 text-gray-700 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const product = item as PulseProduct;
                            ctx.addToCart(item, 1, {
                              color: product.colors?.[0],
                              size: product.sizes?.[0],
                              variantId: firstAvailableVariant(item)?.variantId,
                            });
                            ctx.toggleWishlist(item);
                          }}
                          className="p-2.5 rounded-full text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-6 border-t border-gray-200">
                <Link
                  href="/account/wishlist"
                  onClick={ctx.closeWishlist}
                  className="w-full py-4 mb-3 bg-blue-600 text-white rounded-[14px] text-xs font-semibold uppercase tracking-widest hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                >
                  View all wishlist
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  onClick={ctx.closeWishlist}
                  className="w-full py-4 bg-white border border-gray-200 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Continue Browsing
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white/95 backdrop-blur-md z-50 p-6 flex flex-col justify-start select-none"
          >
            <div className="max-w-4xl mx-auto w-full flex justify-between items-center py-6">
              <span className="text-[10px] uppercase tracking-[0.25em] font-semibold text-gray-500">
                Search Products
              </span>
              <button
                onClick={closeSearch}
                className="p-2 rounded-full border border-gray-200 bg-white text-gray-700 hover:border-gray-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-w-4xl mx-auto w-full pt-12 space-y-8 flex-grow overflow-y-auto">
              <div className="relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-500 stroke-[1.5]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type product names or categories..."
                  className="w-full pl-16 pr-6 py-6 rounded-[22px] bg-white border border-gray-200 placeholder-gray-400 text-lg md:text-xl text-gray-900 shadow-lg focus:outline-none focus:border-gray-900"
                  autoFocus
                />
              </div>

              <div className="space-y-4 text-left pt-4">
                {query && (
                  <h4 className="text-[10px] tracking-widest uppercase font-semibold text-gray-500">
                    Matching Results ({results.length})
                  </h4>
                )}

                {query && results.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">
                    No items matched your query.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {results.slice(0, 6).map((product) => (
                      <div
                        key={product.id}
                        onClick={() => {
                          ctx.goProduct(product.slug);
                          closeSearch();
                        }}
                        className="flex items-center space-x-4 p-4 rounded-[18px] bg-white border border-gray-200 hover:border-gray-900 cursor-pointer shadow-sm transition-all hover:shadow-md"
                      >
                        <img
                          src={product.image ?? ""}
                          alt={product.name}
                          className="w-12 h-16 object-cover rounded-[10px]"
                        />
                        <div className="flex-grow">
                          <span className="text-[9px] uppercase tracking-wider text-gray-500">
                            {product.category}
                          </span>
                          <h5 className="text-sm font-semibold text-gray-900 line-clamp-1">
                            {product.name}
                          </h5>
                          <span className="text-xs font-bold text-gray-900">
                            {formatINR(product.price)}
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-500" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
