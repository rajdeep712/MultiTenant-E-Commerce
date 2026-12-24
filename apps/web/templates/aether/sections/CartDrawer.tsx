import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, Trash2, ArrowRight, Minus, Plus, Sparkles, Loader2, LogIn } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { CartItem, Product } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: () => void;
  suggestedProducts: Product[];
  onAddSuggested: (product: Product) => void;
  isAuthenticated?: boolean;
  authLoading?: boolean;
  cartLoading?: boolean;
  busy?: Record<string, boolean>;
  onLogin?: () => void;
  onProductClick?: (productSlug: string) => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  suggestedProducts,
  onAddSuggested,
  isAuthenticated = true,
  authLoading = false,
  cartLoading = false,
  busy = {},
  onLogin,
  onProductClick,
}: CartDrawerProps) {
  const linePrice = (item: CartItem) => item.unitPrice ?? item.product.price;
  const subtotal = cartItems.reduce((acc, item) => acc + linePrice(item) * item.quantity, 0);
  const signedOut = !authLoading && !isAuthenticated;
  const anyBusy = Object.values(busy).some(Boolean);
  const freeShippingThreshold = 499;
  const flatShippingFee = 49;
  const progressToFreeShipping = Math.min((subtotal / freeShippingThreshold) * 100, 100);
  const remainingForFreeShipping = freeShippingThreshold - subtotal;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            id="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B0805] z-50 cursor-pointer"
          />

          {/* Drawer Panel */}
          <motion.div
            id="cart-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', ease: 'easeOut', duration: 0.35 }}
            className="fixed inset-y-0 right-0 w-full sm:max-w-md bg-white z-50 flex flex-col shadow-2xl text-left select-none border-l border-[#ECE8E3]"
          >
            {/* Header */}
            <div id="cart-drawer-header" className="p-6 border-b border-[#ECE8E3] flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <ShoppingBag className="w-5 h-5 text-[#0B0805]" />
                <h3 className="text-base font-bold text-[#0B0805] tracking-tight font-sans">
                  Your Cart ({cartItems.reduce((acc, i) => acc + i.quantity, 0)})
                </h3>
              </div>
              <button
                id="cart-drawer-close"
                onClick={onClose}
                className="p-1 rounded-full hover:bg-[#FAFAF8] text-[#60564C] transition-colors"
                aria-label="Close Cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Progress Progress Bar */}
            {cartItems.length > 0 && (
              <div id="cart-shipping-progress" className="px-6 py-4 bg-[#FAFAF8] border-b border-[#ECE8E3]/60 text-xs text-[#60564C]">
                {remainingForFreeShipping > 0 ? (
                  <p className="mb-2 leading-relaxed font-sans">
                     Add <span className="font-bold text-[#0B0805]">{formatINR(remainingForFreeShipping)}</span> more to qualify for <span className="font-bold text-[#0B0805]">complimentary shipping</span>.
                  </p>
                ) : (
                  <p className="mb-2 text-emerald-800 font-semibold leading-relaxed font-sans flex items-center">
                    <Sparkles className="w-4.5 h-4.5 text-emerald-600 mr-2 animate-bounce" />
                    <span>Complimentary carbon-neutral dispatch qualified!</span>
                  </p>
                )}
                <div className="w-full h-1 bg-[#ECE8E3] rounded-full overflow-hidden">
                  <div
                    id="shipping-progress-fill"
                    className="h-full transition-all duration-500 bg-teal-700"
                    style={{
                      width: `${progressToFreeShipping}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Main scrollable body */}
            <div id="cart-drawer-body" className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {authLoading || cartLoading ? (
                <div className="py-20 text-center flex flex-col items-center justify-center space-y-3">
                  <Loader2 className="w-6 h-6 animate-spin text-[#60564C]/50" />
                  <p className="text-xs text-[#60564C]">
                    {authLoading ? "Checking your session..." : "Loading your cart..."}
                  </p>
                </div>
              ) : signedOut ? (
                <div id="cart-login-view" className="py-20 text-center flex flex-col items-center justify-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-[#FAFAF8] border border-[#ECE8E3] flex items-center justify-center">
                    <LogIn className="w-7 h-7 stroke-[1.4] text-[#60564C]/60" />
                  </div>
                  <h4 className="text-base font-bold text-[#0B0805] tracking-tight">Log in to start shopping</h4>
                  <p className="text-xs text-[#60564C] max-w-[250px] leading-relaxed font-sans">
                    Your store cart is saved securely to your Marketly account.
                  </p>
                  <button
                    id="cart-login-btn"
                    onClick={onLogin}
                    className="px-6 py-3 rounded-[12px] text-[10px] tracking-wider uppercase font-semibold text-white cursor-pointer bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Log in
                  </button>
                  <p className="text-[10px] text-[#60564C]/60 max-w-[230px]">
                    This will take you to Marketly Secured Authentication.
                  </p>
                </div>
              ) : cartItems.length === 0 ? (
                /* Empty state */
                <div id="cart-empty-view" className="py-20 text-center flex flex-col items-center justify-center space-y-4">
                  <ShoppingBag className="w-12 h-12 stroke-[1.2] text-[#60564C]/40 mb-2" />
                  <h4 className="text-base font-bold text-[#0B0805] tracking-tight">Your Cart is Empty</h4>
                  <p className="text-xs text-[#60564C] max-w-[240px] leading-relaxed font-sans">
                    Explore our curated product series and add exceptional craftsmanship to your daily environment.
                  </p>
                  <button
                    id="cart-empty-explore-btn"
                    onClick={onClose}
                    className="px-6 py-3 rounded-[12px] text-[10px] tracking-wider uppercase font-semibold text-white cursor-pointer bg-teal-700"
                  >
                    Continue Browsing
                  </button>
                </div>
              ) : (
                /* Shopping List items */
                <div id="cart-items-list" className="space-y-6">
                  {cartItems.map((item) => {
                    const variantsKey = item.variantLabel || Object.values(item.selectedVariants).join(' / ');
                    const sizeText = item.sizeLabel ? `Size: ${item.sizeLabel}` : '';
                    const detailText = [variantsKey, sizeText].filter(Boolean).join(' · ');
                    const itemBusy = Boolean(busy[item.id]);
                    const atMax = item.quantity >= (item.maxQuantity ?? item.quantity + 1);
                    return (
                      <div
                        key={item.id}
                        id={`cart-item-${item.id}`}
                        className="flex items-stretch space-x-4 pb-6 border-b border-[#ECE8E3]/60 last:border-0 last:pb-0"
                      >
                        {/* Thumbnail image */}
                        <button
                          type="button"
                          id={`cart-item-image-frame-${item.id}`}
                          onClick={() => item.productSlug && onProductClick?.(item.productSlug)}
                          disabled={!item.productSlug || !onProductClick}
                          aria-label={`View ${item.product.name}`}
                          className="block w-20 aspect-[3/4] rounded-[12px] overflow-hidden bg-[#FAFAF8] border border-[#ECE8E3]/50 flex-shrink-0 p-0 cursor-pointer disabled:cursor-default"
                        >
                          <img
                            id={`cart-item-img-${item.id}`}
                            src={item.variantImage ?? item.product.image}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </button>

                        {/* Title, cost, variants details */}
                        <div id={`cart-item-meta-${item.id}`} className="flex-1 flex flex-col justify-between space-y-2">
                          <div className="space-y-1">
                            <h4 className="text-xs font-semibold text-[#0B0805] leading-tight line-clamp-1 font-sans">
                              <button
                                type="button"
                                onClick={() => item.productSlug && onProductClick?.(item.productSlug)}
                                disabled={!item.productSlug || !onProductClick}
                                className="block w-full text-left cursor-pointer hover:underline underline-offset-2 disabled:cursor-default disabled:no-underline"
                              >
                                {item.product.name}
                              </button>
                            </h4>
                            {detailText && (
                              <span className="text-[10px] text-[#60564C]/70 uppercase tracking-wider block">
                                {detailText}
                              </span>
                            )}
                            <span className="text-xs font-bold text-[#0B0805] font-mono block">
                              {formatINR(linePrice(item))}
                            </span>
                          </div>

                          {/* Increment & Decrement row */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center border border-[#ECE8E3] rounded-[8px] bg-white p-0.5">
                              <button
                                id={`cart-item-dec-${item.id}`}
                                onClick={() => onUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}
                                disabled={itemBusy || item.quantity <= 1}
                                className="p-1.5 cursor-pointer rounded-md text-[#60564C] hover:bg-[#FAFAF8] disabled:cursor-not-allowed disabled:opacity-50"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <span id={`cart-item-qty-${item.id}`} className="w-6 text-center text-xs font-mono font-bold text-[#0B0805]">
                                {item.quantity}
                              </span>
                              <button
                                id={`cart-item-inc-${item.id}`}
                                onClick={() => onUpdateQuantity(item.id, Math.min(item.quantity + 1, item.maxQuantity ?? item.quantity + 1))}
                                disabled={itemBusy || atMax}
                                title={atMax ? "Maximum available quantity reached" : undefined}
                                className="p-1.5 cursor-pointer rounded-md text-[#60564C] hover:bg-[#FAFAF8] disabled:cursor-not-allowed disabled:opacity-50"
                                aria-label="Increase quantity"
                              >
                                {itemBusy ? (
                                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                ) : (
                                  <Plus className="w-2.5 h-2.5" />
                                )}
                              </button>
                            </div>

                            {/* Trash button */}
                            <button
                              id={`cart-item-remove-${item.id}`}
                              onClick={() => onRemoveItem(item.id)}
                              disabled={itemBusy}
                              className="text-[#60564C]/50 hover:text-red-500 p-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Upsell Cross-Sells Section */}
              {cartItems.length > 0 && suggestedProducts.length > 0 && (
                <div id="cart-drawer-upsell" className="pt-6 border-t border-[#ECE8E3] space-y-4 text-left">
                  <h4 className="text-[10px] tracking-[0.2em] font-semibold uppercase text-[#0B0805]">
                    Add Complementary Work
                  </h4>
                  <div className="space-y-3">
                    {suggestedProducts.slice(0, 2).map((prod) => (
                      <div
                        key={prod.id}
                        id={`upsell-item-${prod.id}`}
                        className="flex items-center justify-between p-3.5 rounded-[14px] border border-[#ECE8E3]/60 bg-[#FAFAF8]/50 hover:bg-[#FAFAF8] transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <img
                            id={`upsell-img-${prod.id}`}
                            src={prod.image}
                            alt={prod.name}
                            className="w-10 h-12 object-cover rounded-[8px]"
                            referrerPolicy="no-referrer"
                          />
                          <div className="text-left">
                            <h5 className="text-[11px] font-semibold text-[#0B0805] line-clamp-1">{prod.name}</h5>
                            <span className="text-[10px] font-mono font-bold text-[#60564C]">{formatINR(prod.price)}</span>
                          </div>
                        </div>
                        <button
                          id={`upsell-add-btn-${prod.id}`}
                          onClick={() => onAddSuggested(prod)}
                          className="px-3 py-2 rounded-[8px] text-[9px] font-bold uppercase tracking-wider text-white hover:opacity-95 transition-all cursor-pointer bg-teal-700"
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* Bottom summary and checkouts */}
            {cartItems.length > 0 && (
              <div id="cart-drawer-footer" className="p-6 border-t border-[#ECE8E3] space-y-4 bg-white shadow-lg">
                <div className="space-y-1.5 text-xs text-[#60564C]">
                  <div className="flex justify-between items-center">
                    <span>Shipping fee</span>
                    <span className="font-medium text-[#0B0805]">{remainingForFreeShipping > 0 ? formatINR(flatShippingFee) : 'FREE'}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm pt-1.5 border-t border-[#ECE8E3]/60">
                    <span className="font-semibold text-[#0B0805]">Subtotal</span>
                    <span className="text-base font-bold text-[#0B0805] font-mono">{formatINR(subtotal)}</span>
                  </div>
                </div>

                <button
                  id="cart-checkout-btn"
                  onClick={onCheckout}
                  disabled={anyBusy || cartLoading}
                  className="w-full py-4 px-6 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-white flex items-center justify-center space-x-3 hover:shadow-lg transition-all duration-300 cursor-pointer bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Initiate Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                
                <p className="text-[10px] text-center text-[#60564C]/50 font-sans">
                  Taxation and custom duty rates computed during checkout details entry.
                </p>
              </div>
            )}

          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
