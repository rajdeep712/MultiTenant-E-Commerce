import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Heart, Star, ShoppingBag, Eye, Loader2 } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { Product } from '../types';
import { EditableText } from '@/components/editor/editable-text';

interface FeaturedProductsProps {
  products: Product[];
  onProductClick: (product: Product) => void;
  onAddToCart: (product: Product, event: React.MouseEvent) => Promise<boolean | void> | boolean | void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
  wishlistIds: string[];
  badgeText?: string;
  heading?: string;
  description?: string;
}

function QuickAddButton({
  product,
  onAddToCart,
}: {
  product: Product;
  onAddToCart: (product: Product, event: React.MouseEvent) => Promise<boolean | void> | boolean | void;
}) {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (adding) return;
    setAdding(true);
    try {
      const result = await onAddToCart(product, e);
      if (result === false) return;
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    } finally {
      setAdding(false);
    }
  };

  return (
    <button
      id={`product-quick-add-${product.id}`}
      onClick={handleClick}
      disabled={adding}
      className="flex-1 py-3 px-4 rounded-[14px] text-[10px] tracking-wider uppercase font-semibold text-white flex items-center justify-center space-x-2 hover:shadow-lg transition-all duration-300 cursor-pointer border border-transparent bg-teal-700 hover:bg-teal-800 disabled:opacity-70 disabled:cursor-not-allowed"
    >
      {adding ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : added ? (
        <Check className="w-3.5 h-3.5" />
      ) : (
        <ShoppingBag className="w-3.5 h-3.5" />
      )}
      <span>{adding ? 'Adding...' : added ? 'Added' : 'Quick Add'}</span>
    </button>
  );
}

export default function FeaturedProducts({
  products,
  onProductClick,
  onAddToCart,
  onToggleWishlist,
  wishlistIds,
  badgeText = 'The Edit',
  heading = 'Featured Works',
  description = 'Minimal aesthetics, carefully calculated ergonomics, and uncompromised quality, built for everyday integration.',
}: FeaturedProductsProps) {
  return (
    <section id="featured-products-section" className="py-24 bg-white border-t border-[#ECE8E3]">
      <div id="featured-products-inner" className="max-w-7xl mx-auto px-6 md:px-12">
        
        {/* Section Header */}
        <div id="featured-products-header" className="flex flex-col md:flex-row md:items-end justify-between mb-16 space-y-4 md:space-y-0">
          <div>
            <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block mb-2">
              <EditableText propKey="badgeText" tagName="span">{badgeText}</EditableText>
            </span>
            <h2
              id="featured-products-title"
              className="text-3xl md:text-4xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
            >
              <EditableText propKey="heading" tagName="span">{heading}</EditableText>
            </h2>
          </div>
          <p className="text-sm text-[#60564C] max-w-sm leading-relaxed font-sans">
            <EditableText propKey="description">{description}</EditableText>
          </p>
        </div>

        {/* 4-Column Grid of Products */}
        <div id="featured-products-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
          {products.map((product, index) => {
            const isWishlisted = wishlistIds.includes(product.id);
            return (
              <motion.div
                key={product.id}
                id={`product-card-container-${product.id}`}
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.6, delay: index * 0.08, ease: 'easeOut' }}
                onClick={() => onProductClick(product)}
                className="group cursor-pointer flex flex-col h-full"
              >
                {/* Product Image Frame */}
                <div
                  id={`product-card-image-frame-${product.id}`}
                  className="relative aspect-[3/4] w-full rounded-[22px] overflow-hidden bg-[#FAFAF8] border border-[#ECE8E3]/40 shadow-[0_4px_24px_rgba(0,0,0,0.01)] transition-all duration-300 group-hover:shadow-[0_8px_30px_rgba(0,0,0,0.02)] mb-5"
                >
                  
                  {/* Primary & Hover Secondary Image Switch */}
                  <div id={`product-card-image-swap-${product.id}`} className="absolute inset-0">
                    {/* Primary Image */}
                    <img
                      id={`product-primary-img-${product.id}`}
                      src={product.image}
                      alt={product.name}
                      className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-104 group-hover:opacity-0"
                      referrerPolicy="no-referrer"
                    />
                    {/* Secondary Image on Hover */}
                    <img
                      id={`product-hover-img-${product.id}`}
                      src={product.hoverImage || product.image}
                      alt={`${product.name} Alternate`}
                      className="absolute inset-0 w-full h-full object-cover object-center opacity-0 scale-102 transition-all duration-700 ease-out group-hover:scale-104 group-hover:opacity-100"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {/* Hot tag badges */}
                  {product.originalPrice && (
                  <div
                    id={`product-sale-badge-${product.id}`}
                    className="absolute top-4 left-4 px-3 py-1.5 rounded-full text-[9px] tracking-widest font-semibold uppercase text-white shadow-sm bg-teal-700"
                  >
                      SAVINGS
                    </div>
                  )}

                  {/* Top-Right Quick Wishlist Button */}
                  <button
                    id={`product-wishlist-toggle-${product.id}`}
                    onClick={(e) => onToggleWishlist(product, e)}
                    className="absolute top-4 right-4 p-2.5 rounded-full bg-white/80 backdrop-blur-md text-[#0B0805] hover:bg-white transition-all duration-300 shadow-sm border border-[#ECE8E3]/30 z-10"
                    aria-label="Add to Wishlist"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 transition-all duration-300 ${
                        isWishlisted
                          ? 'fill-red-500 stroke-red-500 scale-110'
                          : 'stroke-[#0B0805]/80 hover:stroke-red-500'
                      }`}
                    />
                  </button>

                  {/* Hover Quick View / Add overlay container */}
                  <div id={`product-hover-actions-${product.id}`} className="absolute bottom-4 left-4 right-4 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 flex space-x-2 z-10">
                    
                    {/* Quick Add To Cart Button */}
                    <QuickAddButton product={product} onAddToCart={onAddToCart} />

                    {/* View Details Button */}
                    <div
                      id={`product-quick-view-badge-${product.id}`}
                      className="p-3 rounded-[14px] bg-white border border-[#ECE8E3] hover:border-[#0B0805]/40 text-[#0B0805] transition-all duration-300 flex items-center justify-center shadow-sm"
                    >
                      <Eye className="w-3.5 h-3.5 stroke-[1.5]" />
                    </div>

                  </div>

                </div>

                {/* Product Metadata Details */}
                <div id={`product-info-container-${product.id}`} className="flex flex-col flex-1 text-left space-y-2 select-none">
                  
                  {/* Category & Ratings row */}
                  <div id={`product-meta-row-${product.id}`} className="flex items-center justify-between text-[11px] tracking-wider uppercase text-[#60564C]/70">
                    <span>{product.category}</span>
                    <div className="flex items-center space-x-1">
                      <Star className="w-3 h-3 fill-amber-400 stroke-amber-400" />
                      <span className="font-medium text-[#0B0805]">{product.rating}</span>
                    </div>
                  </div>

                  {/* Title */}
                  <h3
                    id={`product-title-${product.id}`}
                    className="text-sm font-semibold text-[#0B0805] tracking-tight group-hover:opacity-85 transition-opacity line-clamp-1 font-sans"
                  >
                    {product.name}
                  </h3>

                  {/* Price Row */}
                  <div id={`product-price-row-${product.id}`} className="flex items-baseline space-x-2 pt-0.5">
                    <span className="text-sm font-bold text-[#0B0805] font-mono">
                      {formatINR(product.price)}
                    </span>
                    {product.originalPrice && (
                      <span className="text-xs text-[#60564C]/60 line-through font-mono">
                        {formatINR(product.originalPrice)}
                      </span>
                    )}
                  </div>

                </div>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
