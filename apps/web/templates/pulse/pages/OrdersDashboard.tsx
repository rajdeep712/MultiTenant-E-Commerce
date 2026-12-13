'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Package, Clock, Truck, CheckCircle2, ChevronRight, ChevronDown, RotateCcw, XCircle } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { CartItem, Order } from '../types';

interface OrdersDashboardProps {
  orders: Order[];
  onReorder: (order: Order) => void;
  onNavigateToShop: () => void;
  initialOrderNumber?: string | null;
  onReturnItem?: (order: Order, item: CartItem) => void;
  onCancelOrder?: (order: Order) => void;
}

function Timeline({ currentStatus }: { currentStatus: string }) {
  if (currentStatus === 'Cancelled' || currentStatus === 'Returned') {
    return (
      <div className="py-6 text-sm text-gray-500">
        This order was {currentStatus.toLowerCase()}.
      </div>
    );
  }

  const steps = ['Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
  const currentIndex = steps.indexOf(currentStatus) === -1 ? 0 : steps.indexOf(currentStatus);

  return (
    <div className="relative py-8">
      <div className="absolute top-1/2 left-0 w-full h-1 -translate-y-1/2 bg-gray-200 rounded-full z-0 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${(currentIndex / (steps.length - 1)) * 100}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="h-full bg-blue-600"
        />
      </div>

      <div className="relative z-10 flex justify-between">
        {steps.map((step, index) => {
          const isCompleted = index <= currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <div key={step} className="flex flex-col items-center group">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: index * 0.2 }}
                className={`w-8 h-8 rounded-full border-4 flex items-center justify-center bg-white transition-colors
                  ${isCompleted ? 'border-blue-600' : 'border-gray-200'}
                `}
              >
                {isCompleted && <div className="w-2.5 h-2.5 bg-blue-600 rounded-full" />}
              </motion.div>
              <span className={`mt-3 text-xs font-medium ${isCurrent ? 'text-blue-600' : isCompleted ? 'text-gray-900' : 'text-gray-500'}`}>
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function OrdersDashboard({
  orders,
  onReorder,
  onNavigateToShop,
  initialOrderNumber,
  onReturnItem,
  onCancelOrder,
}: OrdersDashboardProps) {
  const [expandedOrder, setExpandedOrder] = useState<string | null>(
    orders.find((order) => order.id === initialOrderNumber)?.id ??
      orders[0]?.id ??
      null,
  );

  const toggleOrder = (id: string) => {
    setExpandedOrder(expandedOrder === id ? null : id);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Processing': return <Clock className="w-5 h-5 text-orange-500" />;
      case 'Shipped': return <Truck className="w-5 h-5 text-blue-500" />;
      case 'Delivered': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'Cancelled': return <XCircle className="w-5 h-5 text-red-500" />;
      case 'Returned': return <RotateCcw className="w-5 h-5 text-violet-500" />;
      default: return <Package className="w-5 h-5" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Processing': return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
      case 'Shipped': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      case 'Delivered': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'Cancelled': return 'bg-red-500/10 text-red-600 border-red-500/20';
      case 'Returned': return 'bg-violet-500/10 text-violet-600 border-violet-500/20';
      default: return 'bg-gray-100 text-gray-500';
    }
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-600">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
            <p className="text-gray-500">Track, return, or buy items again.</p>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-gray-500" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders yet</h3>
            <p className="text-gray-500 mb-6">Start shopping to see your orders here.</p>
            <button
              onClick={onNavigateToShop}
              className="h-12 px-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order, index) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                key={order.id}
                className="bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                <button
                  onClick={() => toggleOrder(order.id)}
                  className="w-full p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50/20 hover:bg-gray-50/40 transition-colors text-left"
                >
                  <div className="flex gap-6 flex-wrap">
                    <div>
                      <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Order Placed</p>
                      <p className="font-medium text-gray-900">{order.date}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Total</p>
                      <p className="font-medium text-gray-900">{formatINR(order.total)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Order #</p>
                      <p className="font-medium font-mono text-gray-900">{order.id}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className={`px-4 py-1.5 rounded-full text-sm font-medium flex items-center gap-2 border ${getStatusColor(order.status)}`}>
                      {getStatusIcon(order.status)}
                      {order.status}
                    </div>
                    {expandedOrder === order.id ? (
                      <ChevronDown className="w-5 h-5 text-gray-500" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-500" />
                    )}
                  </div>
                </button>

                <AnimatePresence>
                  {expandedOrder === order.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-6 pt-2 border-t border-gray-200">
                        <Timeline currentStatus={order.status} />

                        <h4 className="font-medium text-lg mt-6 mb-4 text-gray-900">Items in Order</h4>
                        <div className="space-y-4">
                          {order.items.map((item) => (
                            <div key={item.id} className="flex gap-4 p-4 border border-gray-200/50 rounded-2xl bg-gray-50">
                              <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-200 shrink-0">
                                <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover" />
                              </div>
                              <div className="flex-1 flex flex-col justify-center">
                                <h4 className="font-medium text-gray-900 line-clamp-1">{item.product.name}</h4>
                                <p className="text-sm text-gray-500 mt-1">
                                  {item.variantLabel ?? `${item.color ?? ''} ${item.size ? `/ ${item.size}` : ''}`} &middot; Qty: {item.quantity}
                                </p>
                                <p className="font-medium text-gray-900 mt-1">{formatINR(item.unitPrice ?? item.product.price)}</p>
                              </div>
                              <div className="flex flex-col gap-2 justify-center shrink-0">
                                {item.canReturn && onReturnItem ? (
                                  <button
                                    onClick={() => onReturnItem(order, item)}
                                    className="h-9 px-4 rounded-full border border-gray-200 text-sm text-gray-700 hover:bg-gray-50"
                                  >
                                    Return Item
                                  </button>
                                ) : (
                                  <button className="h-9 px-4 rounded-full border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 hidden sm:block">
                                    Write Review
                                  </button>
                                )}
                                <button
                                  onClick={() => onReorder(order)}
                                  className="h-9 px-4 rounded-full bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 text-sm font-medium"
                                >
                                  Buy Again
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex justify-between items-center mt-6 pt-6 border-t border-gray-200">
                          <button className="text-sm text-gray-500 hover:text-blue-600 transition-colors">View Invoice</button>
                          <div className="space-x-3">
                            {order.canCancel && onCancelOrder && (
                              <button
                                onClick={() => onCancelOrder(order)}
                                className="h-10 px-5 rounded-full border border-red-200 text-sm text-red-500 hover:bg-red-50/50"
                              >
                                Cancel Order
                              </button>
                            )}
                            <button
                              onClick={() => onReorder(order)}
                              className="h-10 px-5 rounded-full bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
                            >
                              Reorder
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
