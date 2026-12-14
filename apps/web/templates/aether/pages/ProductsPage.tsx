import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Heart, Star, SlidersHorizontal, ArrowUpDown, X, ShoppingBag, Check, Loader2 } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { useDebouncedValue } from '@/hooks/use-instant-search';
import { Product } from '../types';

interface ProductsPageProps {
  products: Product[];
  onProductClick: (product: Product) => void;
  onAddToCart: (
    product: Product,
    event: React.MouseEvent,
    variantId?: string,
  ) => Promise<boolean | void> | boolean | void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
  wishlistIds: string[];
  selectedCategoryFilter: string | null;
  onClearCategoryFilter: () => void;
}

export default function ProductsPage({
  products,
  onProductClick,
  onAddToCart,
  onToggleWishlist,
  wishlistIds,
  selectedCategoryFilter,
  onClearCategoryFilter,
}: ProductsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(selectedCategoryFilter);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating'>('featured');
  const [isLoading, setIsLoading] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const debouncedSearch = useDebouncedValue(searchQuery, 250);

  const maxPrice = useMemo(() => {
    const highest = products.reduce(
      (max, product) => Math.max(max, product.price),
      0,
    );
    return Math.max(100, Math.ceil(highest / 100) * 100);
  }, [products]);

  const activePriceRange = priceRange ?? maxPrice;
  const debouncedPriceRange = useDebouncedValue(activePriceRange, 250);

  // Sync selectedCategoryFilter from parent (e.g. from Home category cards)
  useEffect(() => {
    setActiveCategory(selectedCategoryFilter);
  }, [selectedCategoryFilter]);

  // Extract all unique categories and tags for filter panels
  const allCategories = Array.from(new Set(products.map((p) => p.category)));
  const allTags = Array.from(new Set(products.flatMap((p) => p.tags)));

  // Mock skeleton loader delay on filter change
  const triggerLoading = () => {
    setIsLoading(true);
    const timer = setTimeout(() => setIsLoading(false), 450);
    return () => clearTimeout(timer);
  };

  const handleCategoryChange = (cat: string | null) => {
    triggerLoading();
    setActiveCategory(cat);
    if (!cat) onClearCategoryFilter();
  };

  const toggleTag = (tag: string) => {
    triggerLoading();
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  // Main Filter Logic
  const filteredProducts = products.filter((product) => {
    const term = debouncedSearch.toLowerCase();
    const matchesSearch = product.name.toLowerCase().includes(term) || 
                          product.description.toLowerCase().includes(term);
    
    const matchesCategory = activeCategory ? product.category === activeCategory : true;
    
    const matchesTags = selectedTags.length > 0
      ? selectedTags.every((tag) => product.tags.includes(tag))
      : true;
    
    const matchesPrice = product.price <= debouncedPriceRange;

    return matchesSearch && matchesCategory && matchesTags && matchesPrice;
  });

  // Sorting Logic
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-low') return a.price - b.price;
    if (sortBy === 'price-high') return b.price - a.price;
    if (sortBy === 'rating') return b.rating - a.rating;
    return 0; // Default Featured
  });

  const clearAllFilters = () => {
    triggerLoading();
    setSearchQuery('');
    setActiveCategory(null);
    setSelectedTags([]);
    setPriceRange(null);
    setSortBy('featured');
    onClearCategoryFilter();
  };

  return (
    <div id="products-catalog-page" className="min-h-screen bg-[#FAFAF8] pt-28 lg:pt-36 pb-24 select-none">
      <div id="catalog-inner" className="max-w-7xl mx-auto px-6 md:px-12">
        
        {/* Title and Top Search Bar Container */}
        <div id="catalog-header" className="border-b border-[#ECE8E3] pb-10 mb-12 flex flex-col md:flex-row md:items-end justify-between space-y-6 md:space-y-0">
          <div className="text-left">
            <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block mb-2">
              Browse Entire Selection
            </span>
            <h1
              id="catalog-title"
              className="text-3xl md:text-5xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
            >
              The Catalogue
            </h1>
          </div>

          {/* Search bar input with dynamic filter feedback */}
          <div id="catalog-search-frame" className="relative w-full md:max-w-md">
            <Search className="absolute left-4.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#60564C]/60 stroke-[1.5]" />
            <input
              type="text"
              id="catalog-search-input"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              placeholder="Search product names, notes, or dimensions..."
              className="w-full pl-12 pr-5 py-4 rounded-[14px] bg-white border border-[#ECE8E3] placeholder-[#60564C]/40 text-sm text-[#0B0805] shadow-[0_4px_20px_rgba(0,0,0,0.01)] transition-all focus:outline-none focus:border-[#0B0805] focus:ring-1 focus:ring-[#0B0805]"
            />
            {searchQuery && (
              <button
                id="search-clear-btn"
                onClick={() => setSearchQuery('')}
                className="absolute right-4.5 top-1/2 -translate-y-1/2 text-[#60564C]/50 hover:text-[#0B0805]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Toolbar row (Filter status & Sorting triggers) */}
        <div id="catalog-toolbar" className="flex items-center justify-between pb-6 mb-8 border-b border-[#ECE8E3]/60">
          
          {/* Active stats counter */}
          <div className="text-xs text-[#60564C] font-sans">
            Showing <span className="font-semibold text-[#0B0805]">{sortedProducts.length}</span> works
            {activeCategory && (
              <span> in <span className="font-semibold text-[#0B0805]">{activeCategory}</span></span>
            )}
          </div>

          <div className="flex items-center space-x-4">
            
            {/* Mobile Filter Toggle Button */}
            <button
              id="mobile-filter-toggle"
              onClick={() => setShowMobileFilters(true)}
              className="lg:hidden px-4 py-2.5 rounded-[12px] border border-[#ECE8E3] text-xs font-semibold uppercase tracking-wider text-[#0B0805] bg-white hover:bg-[#FAFAF8] flex items-center space-x-2 transition-all cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>

            {/* Sort Menu */}
            <div id="sort-dropdown-container" className="flex items-center space-x-2 text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#60564C]" />
              <select
                id="catalog-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent text-[#0B0805] font-semibold uppercase tracking-wider text-[11px] focus:outline-none py-1 cursor-pointer"
              >
                <option value="featured">Featured Works</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>

          </div>

        </div>

        {/* Core Layout: Filters (Left) + Products Grid (Right) */}
        <div id="catalog-content-wrapper" className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* LEFT SIDEBAR FILTERS (DESKTOP) */}
          <aside id="desktop-filters-sidebar" className="hidden lg:block lg:col-span-3 space-y-8 sticky top-28 self-start text-left">
            
            {/* Category Filter Group */}
            <div id="filter-group-category" className="space-y-4">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-[#0B0805] pb-2 border-b border-[#ECE8E3]">
                Series Collections
              </h4>
              <div className="flex flex-col space-y-3">
                <button
                  id="cat-filter-all"
                  onClick={() => handleCategoryChange(null)}
                  className={`text-xs font-medium text-left flex items-center justify-between ${
                    activeCategory === null ? 'text-[#0B0805] font-bold' : 'text-[#60564C] hover:text-[#0B0805]'
                  }`}
                >
                  <span>All Collections</span>
                  {activeCategory === null && <span className="w-1.5 h-1.5 rounded-full bg-teal-700" />}
                </button>
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    id={`cat-filter-${cat.replace(/\s+/g, '-').toLowerCase()}`}
                    onClick={() => handleCategoryChange(cat)}
                    className={`text-xs font-medium text-left flex items-center justify-between ${
                      activeCategory === cat ? 'text-[#0B0805] font-bold' : 'text-[#60564C] hover:text-[#0B0805]'
                    }`}
                  >
                    <span>{cat}</span>
                    {activeCategory === cat && <span className="w-1.5 h-1.5 rounded-full bg-teal-700" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Slider Filter Group */}
            <div id="filter-group-price" className="space-y-4">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-[#0B0805] pb-2 border-b border-[#ECE8E3]">
                Price Matrix
              </h4>
              <div className="space-y-2">
                <input
                  type="range"
                  id="price-range-slider"
                  min="0"
                  max={maxPrice}
                  step="100"
                  value={activePriceRange}
                  onChange={(e) => setPriceRange(Number(e.target.value))}
                  className="w-full accent-emerald-700 h-1 bg-[#ECE8E3] rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-[#60564C]">
                  <span>{formatINR(0)}</span>
                  <span className="font-bold text-[#0B0805]">{formatINR(activePriceRange)} max</span>
                </div>
              </div>
            </div>

            {/* Tags Filter Group */}
            <div id="filter-group-tags" className="space-y-4">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-[#0B0805] pb-2 border-b border-[#ECE8E3]">
                Architectural Tags
              </h4>
              <div className="flex flex-wrap gap-2">
                {allTags.map((tag) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      id={`tag-badge-${tag.replace(/\s+/g, '-').toLowerCase()}`}
                      onClick={() => toggleTag(tag)}
                      className={`text-[10px] uppercase tracking-wider font-semibold py-2 px-3 rounded-[8px] transition-all cursor-pointer border ${
                        isSelected
                          ? 'text-white border-transparent bg-teal-700'
                          : 'text-[#60564C] bg-white border-[#ECE8E3] hover:border-[#0B0805]/40'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reset Button */}
            {(activeCategory !== null || selectedTags.length > 0 || priceRange !== null || searchQuery) && (
              <button
                id="filter-reset-desktop"
                onClick={clearAllFilters}
                className="w-full py-3 rounded-[12px] border border-dashed border-[#ECE8E3] text-[10px] tracking-wider uppercase font-semibold text-[#0B0805] hover:bg-white hover:border-[#0B0805] transition-colors cursor-pointer"
              >
                Clear Applied Filters
              </button>
            )}

          </aside>

          {/* RIGHT PRODUCTS GRID PANEL */}
          <main id="catalog-products-main" className="col-span-1 lg:col-span-9">
            
            {/* Elegant Skeleton Loading Shimmer Simulation */}
            {isLoading ? (
              <div id="skeleton-grid" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="animate-pulse flex flex-col space-y-4 text-left">
                    <div className="aspect-[3/4] w-full rounded-[22px] bg-zinc-200" />
                    <div className="h-4 w-1/3 bg-zinc-200 rounded" />
                    <div className="h-4 w-2/3 bg-zinc-200 rounded" />
                    <div className="h-4 w-1/4 bg-zinc-200 rounded" />
                  </div>
                ))}
              </div>
            ) : sortedProducts.length === 0 ? (
              
              /* Beautiful Empty States when nothing matches filters */
              <motion.div
                id="catalog-empty-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-24 px-8 rounded-[22px] border border-dashed border-[#ECE8E3] bg-white text-center flex flex-col items-center justify-center max-w-lg mx-auto"
              >
                <SlidersHorizontal className="w-10 h-10 stroke-[1.2] text-[#60564C]/50 mb-4" />
                <h3 className="text-base font-bold text-[#0B0805] tracking-tight mb-2">No Matching Works Found</h3>
                <p className="text-xs text-[#60564C] max-w-xs mx-auto leading-relaxed mb-6">
                  We could not find any items matching your selected criteria. Try easing your price restrictions or resetting tag filters.
                </p>
                <button
                  id="empty-state-reset-btn"
                  onClick={clearAllFilters}
                  className="px-6 py-3 rounded-[12px] text-[10px] tracking-wider uppercase font-semibold text-white cursor-pointer bg-teal-700"
                >
                  Reset Catalog filters
                </button>
              </motion.div>

            ) : (

              /* The Live Filtered Product Cards Grid */
              <motion.div
                id="catalog-grid"
                layout
                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-12"
              >
                {sortedProducts.map((product) => (
                  <CatalogCard
                    key={product.id}
                    product={product}
                    wishlistIds={wishlistIds}
                    onProductClick={onProductClick}
                    onAddToCart={onAddToCart}
                    onToggleWishlist={onToggleWishlist}
                  />
                ))}
              </motion.div>
            )}

          </main>

        </div>

      </div>

      {/* MOBILE FILTER SIDE DRAWER */}
      <AnimatePresence>
        {showMobileFilters && (
          <>
            {/* Backdrop */}
            <motion.div
              id="mobile-filters-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileFilters(false)}
              className="fixed inset-0 bg-black z-50 lg:hidden"
            />

            {/* Mobile filters drawer */}
            <motion.div
              id="mobile-filters-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', ease: 'easeOut', duration: 0.35 }}
              className="fixed inset-y-0 right-0 w-[85%] max-w-[340px] bg-white z-50 p-6 flex flex-col justify-between overflow-y-auto lg:hidden text-left"
            >
              <div className="space-y-8">
                <div className="flex items-center justify-between pb-4 border-b border-[#ECE8E3]">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#0B0805]">Filter Catalog</h3>
                  <button onClick={() => setShowMobileFilters(false)} className="p-1">
                    <X className="w-5 h-5 text-[#60564C]" />
                  </button>
                </div>

                {/* Series selector */}
                <div className="space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-[#0B0805]">Collections</h4>
                  <div className="flex flex-col space-y-3">
                    <button
                      onClick={() => {
                        handleCategoryChange(null);
                        setShowMobileFilters(false);
                      }}
                      className={`text-xs text-left ${activeCategory === null ? 'font-bold text-[#0B0805]' : 'text-[#60564C]'}`}
                    >
                      All Series
                    </button>
                    {allCategories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          handleCategoryChange(cat);
                          setShowMobileFilters(false);
                        }}
                        className={`text-xs text-left ${activeCategory === cat ? 'font-bold text-[#0B0805]' : 'text-[#60564C]'}`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price range */}
                <div className="space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-[#0B0805]">Price Limit</h4>
                  <input
                    type="range"
                    min="0"
                    max={maxPrice}
                    step="100"
                    value={activePriceRange}
                    onChange={(e) => setPriceRange(Number(e.target.value))}
                    className="w-full accent-emerald-700 h-1 bg-[#ECE8E3] rounded-lg appearance-none"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-[#60564C]">
                    <span>{formatINR(0)}</span>
                    <span className="font-bold text-[#0B0805]">{formatINR(activePriceRange)} max</span>
                  </div>
                </div>

                {/* Tags */}
                <div className="space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-[#0B0805]">Tags</h4>
                  <div className="flex flex-wrap gap-2">
                    {allTags.map((tag) => {
                      const isSelected = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          onClick={() => toggleTag(tag)}
                          className={`text-[10px] uppercase tracking-wider font-semibold py-2 px-3 rounded-[8px] border ${
                            isSelected ? 'text-white border-transparent bg-teal-700' : 'text-[#60564C] bg-white border-[#ECE8E3]'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Mobile Filter drawer triggers */}
              <div className="pt-6 border-t border-[#ECE8E3] mt-8 flex space-x-3">
                <button
                  onClick={() => {
                    clearAllFilters();
                    setShowMobileFilters(false);
                  }}
                  className="flex-1 py-3 text-center text-[10px] tracking-wider uppercase font-semibold border border-[#ECE8E3] rounded-[12px] text-[#60564C]"
                >
                  Reset
                </button>
                <button
                  onClick={() => setShowMobileFilters(false)}
                  className="flex-1 py-3 text-center text-[10px] tracking-wider uppercase font-semibold text-white rounded-[12px] bg-teal-700"
                >
                  Apply
                </button>
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}


function CatalogCard({
  product,
  wishlistIds,
  onProductClick,
  onAddToCart,
  onToggleWishlist,
}: {
  product: Product;
  wishlistIds: string[];
  onProductClick: (product: Product) => void;
  onAddToCart: (
    product: Product,
    event: React.MouseEvent,
    variantId?: string,
  ) => Promise<boolean | void> | boolean | void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
}) {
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
  const image = activeVariant?.image ?? product.image;
  const price = activeVariant?.sellingPrice ?? product.price;
  const originalPrice = activeVariant?.actualPrice ?? product.originalPrice;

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
      const result = await onAddToCart(product, e, activeVariant?.variantId);
      if (result === false) return;
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.div
      id={`catalog-product-card-${product.id}`}
      layout
      onClick={() => onProductClick(product)}
      className="group cursor-pointer flex flex-col h-full text-left"
    >
      {/* Card visual frame */}
      <div className="relative aspect-[3/4] w-full rounded-[22px] overflow-hidden bg-white border border-[#ECE8E3]/50 shadow-[0_4px_24px_rgba(0,0,0,0.01)] transition-all duration-300 group-hover:shadow-[0_8px_30px_rgba(0,0,0,0.02)] mb-4">
        {/* Image swap on hover */}
        <img
          id={`cat-primary-img-${product.id}`}
          src={image}
          alt={product.name}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-104 group-hover:opacity-0 ${
            outOfStock ? 'opacity-60' : ''
          }`}
          referrerPolicy="no-referrer"
        />
        <img
          id={`cat-hover-img-${product.id}`}
          src={product.hoverImage || image}
          alt={`${product.name} Alternate`}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-0 scale-102 transition-all duration-700 ease-out group-hover:scale-104 group-hover:opacity-100"
          referrerPolicy="no-referrer"
        />

        {outOfStock && (
          <span className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-semibold uppercase tracking-wider text-[#0B0805] border border-[#ECE8E3]/60">
            Out of stock
          </span>
        )}

        {/* Top-Right Wishlist icon */}
        <button
          id={`cat-wishlist-${product.id}`}
          onClick={(e) => onToggleWishlist(product, e)}
          className="absolute top-4 right-4 p-2.5 rounded-full bg-white/80 backdrop-blur-md text-[#0B0805] hover:bg-white transition-all duration-300 shadow-sm border border-[#ECE8E3]/30 z-10"
          aria-label="Add to Wishlist"
        >
          <Heart
            className={`w-3.5 h-3.5 transition-all duration-300 ${
              isWishlisted
                ? 'fill-red-500 stroke-red-500 scale-110'
                : 'stroke-[#0B0805]/80'
            }`}
          />
        </button>

        {/* Quick action buttons on hover */}
        <div className="absolute bottom-4 left-4 right-4 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 flex space-x-2 z-10">
          <button
            id={`cat-quickadd-${product.id}`}
            onClick={handleQuickAdd}
            disabled={outOfStock || adding}
            className="flex-1 py-3 px-4 rounded-[14px] text-[10px] tracking-wider uppercase font-semibold text-white flex items-center justify-center space-x-2 transition-all duration-300 cursor-pointer border border-transparent bg-teal-700 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {adding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : added ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <ShoppingBag className="w-3.5 h-3.5" />
            )}
            <span>
              {outOfStock
                ? 'Out of stock'
                : adding
                  ? 'Adding...'
                  : added
                    ? 'Added'
                    : 'Quick Add'}
            </span>
          </button>
        </div>
      </div>

      {/* Card meta row */}
      <div className="flex flex-col space-y-1.5">
        <div className="flex items-center justify-between text-[11px] tracking-wider uppercase text-[#60564C]/70">
          <span>{product.category}</span>
          <div className="flex items-center space-x-1">
            <Star className="w-3 h-3 fill-amber-400 stroke-amber-400" />
            <span className="font-semibold text-[#0B0805]">{product.rating}</span>
            <span className="text-[#60564C]/50">({product.reviewCount})</span>
          </div>
        </div>

        <h3 className="text-sm font-semibold text-[#0B0805] tracking-tight line-clamp-1 font-sans">
          {product.name}
        </h3>

        {hasChoices && (
          <div className="flex flex-wrap gap-1.5 pt-1">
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
                  className={`px-2.5 py-1 rounded-[8px] border text-[10px] uppercase tracking-wider font-semibold transition-all ${
                    i === selectedIndex
                      ? 'border-transparent bg-[#0B0805] text-white'
                      : 'border-[#ECE8E3] bg-white text-[#60564C] hover:border-[#0B0805]/40'
                  } ${unavailable && i !== selectedIndex ? 'line-through opacity-60' : ''}`}
                >
                  {option.variantValue ?? `Option ${i + 1}`}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-baseline gap-2 pt-0.5">
          <span className="text-sm font-bold text-[#0B0805] font-mono">
            {formatINR(price)}
          </span>
          {originalPrice && originalPrice > price && (
            <span className="text-xs text-[#60564C]/60 line-through font-mono">
              {formatINR(originalPrice)}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
