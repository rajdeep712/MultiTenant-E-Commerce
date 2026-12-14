'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Heart, Loader2, ShoppingCart, Star } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  index?: number;
  wishlistIds: string[];
  onQuickAdd: (
    product: Product,
    event: React.MouseEvent,
    variantId?: string,
  ) => Promise<boolean | void> | boolean | void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
  onClick: (product: Product) => void;
}

export default function ProductCard({
  product,
  index = 0,
  wishlistIds,
  onQuickAdd,
  onToggleWishlist,
  onClick,
}: ProductCardProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const isWishlisted = wishlistIds.includes(product.id);

  const variants = product.storefrontVariants ?? [];
  const hasChoices = variants.length > 1;
  const activeVariant = variants[selectedIndex] ?? variants[0];
  const outOfStock = activeVariant
    ? activeVariant.variantStatus === 'OUT_OF_STOCK' ||
      activeVariant.quantity <= 0
    : product.inStock === false;

  const price = activeVariant?.sellingPrice ?? product.price;
  const originalPrice = activeVariant?.actualPrice ?? product.originalPrice;
  const discount = activeVariant?.discountPercent ?? product.discount;
  const image = activeVariant?.image ?? product.image;

  useEffect(() => {
    setSelectedIndex(0);
    setAdding(false);
    setAdded(false);
  }, [product.id]);

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock || adding) return;
    setAdding(true);
    try {
      const result = await onQuickAdd(product, e, activeVariant?.variantId);
      if (result === false) return;
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="group"
    >
      <div
        onClick={() => onClick(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(product); } }}
        className="block w-full text-left relative bg-white rounded-[24px] shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer"
      >
        <div className="relative aspect-[4/5] rounded-[24px] overflow-hidden bg-gray-100 m-2">
          <img
            src={image}
            alt={product.name}
            className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${
              outOfStock ? 'opacity-60' : ''
            }`}
            loading="lazy"
          />

          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {product.badge && (
              <span className={`px-3 py-1 rounded-full text-xs font-bold text-white
                ${product.badge === 'Sale' ? 'bg-red-500' :
                  product.badge === 'New' ? 'bg-blue-600' :
                  product.badge === 'Hot' ? 'bg-orange-500' : 'bg-zinc-800'}
              `}>
                {product.badge}
              </span>
            )}
            {discount ? (
              <span className="px-3 py-1 rounded-full text-xs font-bold text-white bg-red-500">
                -{discount}%
              </span>
            ) : null}
            {outOfStock && (
              <span className="px-3 py-1 rounded-full text-xs font-bold text-gray-900 bg-white/90 backdrop-blur-sm shadow-sm">
                Out of stock
              </span>
            )}
          </div>

          <button
            onClick={(e) => onToggleWishlist(product, e)}
            className="absolute top-3 right-3 p-2.5 rounded-full bg-white/80 backdrop-blur-sm hover:bg-white text-gray-900 transition-colors z-10"
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
          </button>

          <div className="absolute inset-x-0 bottom-0 p-4 translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
            <button
              onClick={handleQuickAdd}
              disabled={outOfStock || adding}
              className="w-full bg-white/90 backdrop-blur-md text-black hover:bg-white rounded-full shadow-lg h-11 font-medium text-sm inline-flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {adding ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : added ? (
                <Check className="w-4 h-4 mr-2" />
              ) : (
                <ShoppingCart className="w-4 h-4 mr-2" />
              )}
              {outOfStock ? 'Out of stock' : adding ? 'Adding...' : added ? 'Added' : 'Quick Add'}
            </button>
          </div>
        </div>

        <div className="p-5 pt-3">
          <div className="flex items-center gap-1 mb-2">
            <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
            <span className="text-sm font-medium text-gray-700">{product.rating}</span>
            <span className="text-xs text-gray-500 ml-1">({product.reviewCount})</span>
          </div>

          <h3 className="font-medium text-lg leading-tight mb-1 text-gray-900 line-clamp-1">
            {product.name}
          </h3>
          <p className="text-sm text-gray-500 mb-3">{product.category}</p>

          {hasChoices && (
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-medium uppercase tracking-wide text-gray-500">
                  {activeVariant?.variantType ?? 'Options'}
                </span>
                <span className="text-[10px] text-gray-400">
                  {variants.length} options
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {variants.map((option, i) => {
                  const unavailable =
                    option.variantStatus === 'OUT_OF_STOCK' ||
                    option.quantity <= 0;
                  return (
                    <button
                      key={option.variantId}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedIndex(i);
                      }}
                      aria-pressed={i === selectedIndex}
                      className={`px-2.5 py-1 rounded-full border text-[11px] transition-colors ${
                        i === selectedIndex
                          ? 'border-gray-900 bg-gray-900 text-white'
                          : 'border-gray-200 text-gray-500 hover:border-gray-400 hover:text-gray-900'
                      } ${unavailable && i !== selectedIndex ? 'line-through opacity-60' : ''}`}
                    >
                      {option.variantValue ?? `Option ${i + 1}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-gray-900">{formatINR(price)}</span>
            {originalPrice && originalPrice > price && (
              <span className="text-sm text-gray-500 line-through">{formatINR(originalPrice)}</span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
