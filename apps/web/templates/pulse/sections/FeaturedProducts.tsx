'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { EditableText } from '@/components/editor/editable-text';
import { Product } from '../types';
import ProductCard from './ProductCard';

interface FeaturedProductsProps {
  products: Product[];
  wishlistIds: string[];
  onProductClick: (product: Product) => void;
  onAddToCart: (
    product: Product,
    event: React.MouseEvent,
    variantId?: string,
  ) => void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
  onViewAll: () => void;
  heading?: string;
  subheading?: string;
}

const slideUp = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const }
  }
};

export default function FeaturedProducts({
  products,
  wishlistIds,
  onProductClick,
  onAddToCart,
  onToggleWishlist,
  onViewAll,
  heading = 'Trending Now',
  subheading = "Hand-picked selections from our newest arrivals and most popular items.",
}: FeaturedProductsProps) {
  return (
    <section className="py-24 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex justify-between items-end mb-12">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={slideUp}
          >
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 mb-4"><EditableText propKey="heading" tagName="span">{heading}</EditableText></h2>
            <p className="text-gray-500 text-lg max-w-2xl"><EditableText propKey="subheading">{subheading}</EditableText></p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="hidden md:block"
          >
            <button onClick={onViewAll} className="inline-flex items-center text-blue-600 font-medium hover:underline">
              View all products <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 gap-y-12">
          {products.map((product, i) => (
            <ProductCard
              key={product.id}
              product={product}
              index={i}
              wishlistIds={wishlistIds}
              onQuickAdd={onAddToCart}
              onToggleWishlist={onToggleWishlist}
              onClick={onProductClick}
            />
          ))}
        </div>

        <div className="mt-12 text-center md:hidden">
          <button onClick={onViewAll} className="inline-flex items-center text-blue-600 font-medium hover:underline bg-blue-500/5 px-6 py-3 rounded-full">
            View all products <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>
    </section>
  );
}
