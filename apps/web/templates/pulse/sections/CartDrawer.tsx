'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, Trash2, ShoppingBag, X } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { CartItem } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: () => void;
  suggestedProducts?: { id: string; name: string; price: number; image: string }[];
  onAddSuggested?: (product: any) => void;
}

const linePrice = (item: CartItem) => item.unitPrice ?? item.product.price;

const cartTotal = (items: CartItem[]) =>
  items.reduce((total, item) => total + linePrice(item) * item.quantity, 0);

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  const total = cartTotal(cartItems);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-50 cursor-pointer"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.35 }}
            className="fixed inset-y-0 right-0 w-full sm:max-w-md bg-white z-50 flex flex-col shadow-xl border-l border-gray-200"
          >
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
                <ShoppingBag className="w-5 h-5" />
                Your Cart
              </h2>
              <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
              {cartItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-4 text-gray-500">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                    <ShoppingBag className="w-10 h-10" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-lg">Your cart is empty</p>
                    <p className="text-sm mt-1">Looks like you haven't added anything yet.</p>
                  </div>
                  <button
                    onClick={onClose}
                    className="mt-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full px-8 h-11 font-medium"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                cartItems.map((item) => (
                  <div key={item.id} className="flex gap-4 p-3 bg-gray-50 rounded-2xl border border-gray-200/50">
                    <div className="w-24 h-24 bg-white rounded-xl overflow-hidden flex-shrink-0">
                      <img src={item.variantImage ?? item.product.image} alt={item.product.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 flex flex-col">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium text-sm line-clamp-2 pr-2 text-gray-900">{item.product.name}</h4>
                          <p className="text-xs text-gray-500 mt-1">
                            {item.variantLabel
                              ? <span>{item.variantLabel}</span>
                              : <>
                                  {item.color && <span className="mr-2">Color: {item.color}</span>}
                                  {item.size && <span>Size: {item.size}</span>}
                                </>
                            }
                          </p>
                        </div>
                        <button
                          onClick={() => onRemoveItem(item.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between">
                        <span className="font-bold text-gray-900">{formatINR(linePrice(item))}</span>
                        <div className="flex items-center gap-3 bg-white border rounded-full px-2 py-1">
                          <button
                            onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                            className="p-1 hover:bg-gray-100 rounded-full text-gray-700"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-sm font-medium w-4 text-center text-gray-900">{item.quantity}</span>
                          <button
                            onClick={() => onUpdateQuantity(item.id, Math.min(item.quantity + 1, item.maxQuantity ?? item.quantity + 1))}
                            className="p-1 hover:bg-gray-100 rounded-full text-gray-700"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="border-t border-gray-200 p-6 space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-gray-500">
                    <span>Subtotal</span>
                    <span className="text-gray-900 font-medium">{formatINR(total)}</span>
                  </div>
                  <div className="flex justify-between text-gray-500">
                    <span>Shipping</span>
                    <span>Calculated at checkout</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg pt-2 border-t border-gray-200 mt-2">
                    <span className="text-gray-900">Total</span>
                    <span className="text-gray-900">{formatINR(total)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={onClose}
                    className="w-full h-12 rounded-full border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                  >
                    View Cart
                  </button>
                  <button
                    onClick={onCheckout}
                    className="w-full h-12 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium hover:opacity-90 transition-opacity"
                  >
                    Checkout
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
