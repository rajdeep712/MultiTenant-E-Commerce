"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Search, Heart, X, ShoppingBag, Eye, ArrowRight } from "lucide-react";

import CartDrawer from "@/templates/aether/sections/CartDrawer";
import type {
  CartItem as AetherCartItem,
  Product as AetherProduct,
} from "@/templates/aether/types";
import { formatINR } from "@/lib/format";
import { useStorefrontContext } from "../storefront-context";
import {
  firstAvailableVariant,
  toAetherProduct,
  type RenderAetherProduct,
} from "../product-mapper";

const defaultVariants = (
  product: AetherProduct,
): Record<string, string> =>
  product.variants.reduce(
    (acc, variant) => ({ ...acc, [variant.name]: variant.options[0] }),
    {} as Record<string, string>,
  );

export default function AetherStoreOverlays() {
  const ctx = useStorefrontContext();
  const { cart, wishlist, cartOpen, wishlistOpen, searchOpen } = ctx;
  const [query, setQuery] = useState("");

  const cartItems: AetherCartItem[] = cart.map((item) => ({
    id: item.id,
    product: item.product as AetherProduct,
    quantity: item.quantity,
    selectedVariants: item.selectedVariants ?? {},
    variantId: item.variantId,
    sizeLabel: item.sizeLabel,
    unitPrice: item.unitPrice,
    variantLabel: item.variantLabel,
    variantImage: item.variantImage,
    maxQuantity: item.maxQuantity,
    productSlug: item.productSlug,
  }));

  const inCart = new Set(cart.map((item) => item.productId));
  const suggestedProducts = ctx.products
    .filter((product) => !inCart.has(product.id))
    .map(toAetherProduct);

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
        suggestedProducts={suggestedProducts}
        onAddSuggested={(product) => {
          const mapped = product as RenderAetherProduct;
          ctx.addToCart(mapped, 1, {
            selectedVariants: defaultVariants(mapped),
          });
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
              className="fixed inset-0 bg-[#0B0805] z-50 cursor-pointer"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.35 }}
              className="fixed inset-y-0 right-0 w-full sm:max-w-md bg-[#FAFAF8] z-50 p-6 flex flex-col justify-between shadow-2xl text-left border-l border-[#ECE8E3]"
            >
              <div className="space-y-6 flex-1 overflow-y-auto">
                <div className="flex items-center justify-between pb-4 border-b border-[#ECE8E3]">
                  <div className="flex items-center space-x-2">
                    <Heart className="w-5 h-5 text-red-500 fill-red-500" />
                    <h3 className="text-base font-bold text-[#0B0805] tracking-tight">
                      Your Wishlist ({wishlist.length})
                    </h3>
                  </div>
                  <button onClick={ctx.closeWishlist} className="p-1">
                    <X className="w-5 h-5 text-[#60564C]" />
                  </button>
                </div>

                {wishlist.length === 0 ? (
                  <div className="py-16 text-center text-xs text-[#60564C]">
                    No favorited works yet. Tap the heart badge on cards to
                    remember them.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {wishlist.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-3.5 rounded-[16px] bg-white border border-[#ECE8E3]/60 hover:border-[#0B0805]/30 transition-colors"
                      >
                        <div className="flex items-center space-x-3 text-left">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-10 h-12 object-cover rounded-[8px]"
                          />
                          <div>
                            <h4 className="text-xs font-semibold text-[#0B0805] line-clamp-1">
                              {item.name}
                            </h4>
                            <span className="text-[10px] font-mono font-bold text-[#60564C]">
                              {formatINR(item.price)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => {
                              ctx.goProduct(
                                (item as AetherProduct & { slug: string }).slug,
                              );
                              ctx.closeWishlist();
                            }}
                            className="p-2.5 rounded-full bg-[#FAFAF8] border border-[#ECE8E3] hover:border-[#0B0805] text-[#0B0805] transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              ctx.addToCart(item, 1, {
                                selectedVariants: defaultVariants(
                                  item as AetherProduct,
                                ),
                                variantId: firstAvailableVariant(item)
                                  ?.variantId,
                              });
                              ctx.toggleWishlist(item);
                            }}
                            className="p-2.5 rounded-full text-white bg-teal-700 hover:bg-teal-800 transition-colors"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-6 border-t border-[#ECE8E3]">
                <Link
                  href="/account/wishlist"
                  onClick={ctx.closeWishlist}
                  className="w-full py-4 mb-3 bg-teal-700 text-white rounded-[14px] text-xs font-semibold uppercase tracking-widest hover:bg-teal-800 transition-colors flex items-center justify-center gap-2"
                >
                  View all wishlist
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  onClick={ctx.closeWishlist}
                  className="w-full py-4 bg-white border border-[#ECE8E3] rounded-[14px] text-xs font-semibold uppercase tracking-widest text-[#0B0805]"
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
            className="fixed inset-0 bg-[#FAFAF8]/95 backdrop-blur-md z-50 p-6 flex flex-col justify-start select-none"
          >
            <div className="max-w-4xl mx-auto w-full flex justify-between items-center py-6">
              <span className="text-[10px] uppercase tracking-[0.25em] font-semibold text-[#60564C]">
                Global Catalogue Search
              </span>
              <button
                onClick={closeSearch}
                className="p-2 rounded-full border border-[#ECE8E3] bg-white text-[#0B0805] hover:border-[#0B0805] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-w-4xl mx-auto w-full pt-12 space-y-8 flex-grow overflow-y-auto">
              <div className="relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-[#60564C] stroke-[1.5]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type product names or tags..."
                  className="w-full pl-16 pr-6 py-6 rounded-[22px] bg-white border border-[#ECE8E3] placeholder-[#60564C]/35 text-lg md:text-xl text-[#0B0805] shadow-lg focus:outline-none focus:border-[#0B0805]"
                  autoFocus
                />
              </div>

              <div className="space-y-4 text-left pt-4">
                {query && (
                  <h4 className="text-[10px] tracking-widest uppercase font-semibold text-[#60564C]">
                    Matching Results ({results.length})
                  </h4>
                )}

                {query && results.length === 0 ? (
                  <p className="text-sm text-[#60564C] italic">
                    No items matched your query terms.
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
                        className="flex items-center space-x-4 p-4 rounded-[18px] bg-white border border-[#ECE8E3] hover:border-[#0B0805] cursor-pointer shadow-sm transition-all hover:shadow-md"
                      >
                        <img
                          src={product.image ?? ""}
                          alt={product.name}
                          className="w-12 h-16 object-cover rounded-[10px]"
                        />
                        <div className="text-left flex-grow">
                          <span className="text-[9px] uppercase tracking-wider text-[#60564C]">
                            {product.category}
                          </span>
                          <h5 className="text-sm font-semibold text-[#0B0805] line-clamp-1">
                            {product.name}
                          </h5>
                          <span className="text-xs font-bold text-[#0B0805] font-mono">
                            {formatINR(product.price)}
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#60564C]" />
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
