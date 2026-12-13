'use client';

import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Filter, SlidersHorizontal, ChevronDown, Check } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { useDebouncedValue } from '@/hooks/use-instant-search';
import { Product } from '../types';
import ProductCard from '../sections/ProductCard';

interface ProductsPageProps {
  products: Product[];
  wishlistIds: string[];
  onProductClick: (product: Product) => void;
  onAddToCart: (
    product: Product,
    event: React.MouseEvent,
    variantId?: string,
  ) => void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
}

export default function ProductsPage({
  products,
  wishlistIds,
  onProductClick,
  onAddToCart,
  onToggleWishlist,
}: ProductsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [priceRange, setPriceRange] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState('featured');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);

  const categories = ['all', ...Array.from(new Set(products.map((p) => p.category)))];

  const maxPrice = useMemo(() => {
    const highest = products.reduce(
      (max, product) => Math.max(max, product.price),
      0,
    );
    return Math.max(100, Math.ceil(highest / 100) * 100);
  }, [products]);

  const activePriceRange = priceRange ?? maxPrice;
  const debouncedPriceRange = useDebouncedValue(activePriceRange, 250);

  const filteredProducts = useMemo(() => {
    let result = [...products];
    if (selectedCategory !== 'all') {
      result = result.filter((p) => p.category === selectedCategory);
    }
    result = result.filter((p) => p.price <= debouncedPriceRange);
    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
    }
    return result;
  }, [products, selectedCategory, debouncedPriceRange, sortBy]);

  const sortOptions = [
    { value: 'featured', label: 'Featured' },
    { value: 'price-low', label: 'Price: Low to High' },
    { value: 'price-high', label: 'Price: High to Low' },
    { value: 'rating', label: 'Top Rated' },
  ];

  const FilterPanel = () => (
    <div className="space-y-8">
      <div>
        <h3 className="font-semibold mb-4 text-gray-900">Categories</h3>
        <div className="space-y-2">
          {categories.map((cat) => (
            <label key={cat} className="flex items-center gap-3 cursor-pointer group">
              <div
                className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                  selectedCategory === cat
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'border-gray-200 group-hover:border-blue-500/50'
                }`}
              >
                {selectedCategory === cat && <Check className="w-3 h-3" />}
              </div>
              <input
                type="radio"
                name="category"
                value={cat}
                checked={selectedCategory === cat}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="hidden"
              />
              <span
                className={`text-sm ${
                  selectedCategory === cat ? 'font-medium text-gray-900' : 'text-gray-500 group-hover:text-gray-900'
                }`}
              >
                {cat === 'all' ? 'All Categories' : cat}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-4 text-gray-900 flex justify-between">
          Price Range
          <span className="text-sm font-normal text-gray-500">
            Up to {formatINR(activePriceRange)}
          </span>
        </h3>
        <input
          type="range"
          min="0"
          max={maxPrice}
          step="100"
          value={activePriceRange}
          onChange={(e) => setPriceRange(Number(e.target.value))}
          className="w-full accent-blue-600"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-2">
          <span>{formatINR(0)}</span>
          <span>{formatINR(maxPrice)}+</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <div className="bg-gray-50 border-b border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 capitalize">
                {selectedCategory === 'all' ? 'All Products' : selectedCategory}
              </h1>
              <p className="text-gray-500 mt-2">Showing {filteredProducts.length} results</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative md:hidden">
                <button
                  onClick={() => setShowMobileFilters(true)}
                  className="h-11 px-4 rounded-full border border-gray-200 bg-white text-gray-700 font-medium text-sm inline-flex items-center"
                >
                  <Filter className="w-4 h-4 mr-2" /> Filters
                </button>
              </div>

              <div className="relative">
                <button
                  onClick={() => setShowSortMenu(!showSortMenu)}
                  className="h-11 px-4 rounded-full border border-gray-200 bg-white text-gray-700 font-medium text-sm inline-flex items-center min-w-[160px] justify-between"
                >
                  <span className="flex items-center">
                    <SlidersHorizontal className="w-4 h-4 mr-2" /> Sort by
                  </span>
                  <ChevronDown className="w-4 h-4 opacity-50" />
                </button>
                {showSortMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowSortMenu(false)} />
                    <div className="absolute right-0 top-full mt-2 w-[160px] bg-white rounded-xl border border-gray-200 shadow-lg z-20 py-2">
                      {sortOptions.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => {
                            setSortBy(opt.value);
                            setShowSortMenu(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            sortBy === opt.value ? 'text-blue-600 font-medium' : 'text-gray-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full flex gap-8">
        <div className="hidden md:block w-64 flex-shrink-0">
          <div className="sticky top-24">
            <FilterPanel />
          </div>
        </div>

        <div className="flex-1">
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product, i) => (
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
          ) : (
            <div className="text-center py-24 bg-gray-50 rounded-[32px] border border-gray-200">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Filter className="w-8 h-8 text-gray-500" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-gray-900">No products found</h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">We couldn't find any products matching your current filters. Try adjusting your criteria.</p>
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setPriceRange(null);
                }}
                className="h-11 px-6 rounded-full border border-gray-200 text-gray-700 font-medium hover:bg-gray-50"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters */}
      {showMobileFilters && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50 md:hidden" onClick={() => setShowMobileFilters(false)} />
          <div className="fixed inset-y-0 left-0 w-[300px] sm:w-[400px] bg-white z-50 p-6 shadow-xl md:hidden overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Filters</h3>
              <button onClick={() => setShowMobileFilters(false)} className="text-gray-500 hover:text-gray-900">
                <ChevronDown className="w-5 h-5 rotate-90" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </>
      )}
    </div>
  );
}
