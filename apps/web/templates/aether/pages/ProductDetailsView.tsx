import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Minus,
  Plus,
  Heart,
  Star,
  ShieldCheck,
  Truck,
  ShoppingBag,
  ArrowLeft,
  BadgeCheck,
  Loader2,
  Ruler,
  ThumbsUp,
} from 'lucide-react';
import { formatINR } from '@/lib/format';
import { effectiveSizePrices } from '@/lib/size-price';
import { useProductSizeGuide } from '@/hooks/use-marketplace';
import {
  SizeGuideDialog,
  useSizeGuideSelection,
} from '@/components/marketplace/size-guide-dialog';
import type { StorefrontProductVariant, StorefrontVariantExtra } from '@/lib/storefront-types';
import type { ReviewFeed } from '@/lib/review-types';
import { Product } from '../types';

interface ProductDetailsViewProps {
  product: Product;
  relatedProducts: Product[];
  onBack: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    selectedVariants: Record<string, string>,
    variantId?: string,
    sizeLabel?: string | null,
  ) => Promise<boolean | void> | boolean | void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
  wishlistIds: string[];
  onProductClick: (product: Product) => void;
  reviews?: ReviewFeed;
  variantDetails?: Record<string, StorefrontVariantExtra>;
  warranty?: Record<string, unknown> | null;
  manufacturer?: Record<string, unknown> | null;
  productSlug?: string;
}

const renderValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '-';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(renderValue).join(', ');
  return JSON.stringify(value);
};

const formatReviewDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
};

const reviewStars = (value: number, size = 14) => (
  <span className="inline-flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((i) => (
      <Star
        key={i}
        style={{ width: size, height: size }}
        className={i <= Math.round(value) ? 'fill-amber-400 stroke-amber-400' : 'text-[#ECE8E3]'}
      />
    ))}
  </span>
);

const manufacturerEntries = (
  source: Record<string, unknown> | null,
): { label: string; value: string }[] => {
  if (!source) return [];
  const entries: { label: string; value: string }[] = [];

  for (const [key, value] of Object.entries(source)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [innerKey, innerValue] of Object.entries(value as Record<string, unknown>)) {
        entries.push({ label: innerKey, value: renderValue(innerValue) });
      }
    } else {
      entries.push({ label: key, value: renderValue(value) });
    }
  }

  return entries;
};

export default function ProductDetailsView({
  product,
  relatedProducts,
  onBack,
  onAddToCart,
  onToggleWishlist,
  wishlistIds,
  onProductClick,
  reviews: reviewsProp,
  variantDetails = {},
  warranty = null,
  manufacturer = null,
  productSlug,
}: ProductDetailsViewProps) {
  const reviews: ReviewFeed = reviewsProp ?? {
    reviews: [],
    summary: {
      rating: product.rating,
      totalReviews: product.reviewCount,
      breakdown: {},
    },
    loading: false,
    error: null,
    hasMore: false,
    loadingMore: false,
    onLoadMore: () => {},
    onReload: () => {},
    onHelpful: () => {},
    isLoggedIn: false,
    onWrite: () => {},
  };
  const [activeImage, setActiveImage] = useState(product.image);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>();
  const [activeTab, setActiveTab] = useState<'description' | 'details' | 'warranty' | 'shipping'>('description');
  const [isAdded, setIsAdded] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const sizeGuide = useProductSizeGuide(productSlug ?? '', Boolean(productSlug));

  const isAvailable = (variant: StorefrontProductVariant) =>
    variant.variantStatus !== 'OUT_OF_STOCK' && variant.quantity > 0;

  // Auto-select first variant options on mount or change
  useEffect(() => {
    const defaults: Record<string, string> = {};
    product.variants.forEach((v) => {
      if (v.options.length > 0) defaults[v.name] = v.options[0];
    });
    setSelectedVariants(defaults);
    const variants = product.storefrontVariants ?? [];
    setSelectedVariantId((variants.find(isAvailable) ?? variants[0])?.variantId);
    setActiveImage(product.image);
    setQuantity(1);
  }, [product]);

  const handleVariantSelect = (variantName: string, option: string) => {
    setSelectedVariants({
      ...selectedVariants,
      [variantName]: option,
    });

    const variants = product.storefrontVariants ?? [];
    const matches = variants.filter((variant) => {
      const type = (variant.variantType?.trim() || 'Option').toLowerCase();
      const value = (variant.variantValue?.trim() || variant.name).toLowerCase();
      return (
        type === variantName.trim().toLowerCase() &&
        value === option.trim().toLowerCase()
      );
    });
    const next = matches.find(isAvailable) ?? matches[0];
    if (next) setSelectedVariantId(next.variantId);
  };

  const activeVariant = (product.storefrontVariants ?? []).find(
    (variant) => variant.variantId === selectedVariantId,
  );
  const guideSelection = useSizeGuideSelection(
    sizeGuide.data,
    activeVariant?.variantId,
  );
  const selectedSizeLabel = guideSelection.nestedEnabled
    ? guideSelection.selectedSize
    : null;
  const activeSku = guideSelection.nestedEnabled
    ? guideSelection.selectedStock?.sku ?? activeVariant?.sku
    : activeVariant?.sku;
  const activePrices = effectiveSizePrices(activeVariant, selectedSizeLabel);
  const price = activeVariant ? activePrices.sellingPrice : product.price;
  const originalPrice = activeVariant
    ? activePrices.actualPrice
    : product.originalPrice;
  const parentInStock = activeVariant
    ? isAvailable(activeVariant)
    : product.inStock !== false;
  const nestedStockMissing =
    guideSelection.nestedEnabled && !guideSelection.selectedStock?.available;
  const inStock = parentInStock && !nestedStockMissing;
  const maxQuantity = guideSelection.nestedEnabled
    ? Math.min(
        guideSelection.selectedStock?.quantity ?? 0,
        activeVariant?.quantity ?? 99,
      )
    : (activeVariant?.quantity ?? 99);
  const showSizeGuideTrigger =
    Boolean(productSlug) &&
    (Boolean(sizeGuide.data) || sizeGuide.loading || Boolean(sizeGuide.error));
  const guidePending =
    Boolean(productSlug) &&
    !sizeGuide.data &&
    !sizeGuide.notFound &&
    !sizeGuide.error;

  const userSelectedImages = selectedVariantId
    ? variantDetails[selectedVariantId]?.images ?? []
    : [];
  const galleryImages =
    userSelectedImages.length > 0 ? userSelectedImages : product.images ?? [];
  const activeSpecifications = selectedVariantId
    ? variantDetails[selectedVariantId]?.specifications ?? null
    : null;
  const maxBreakdown = Math.max(
    1,
    ...Object.values(reviews.summary.breakdown),
  );
  const warrantyEntries = Object.entries(warranty ?? {});
  const manufacturerList = manufacturerEntries(manufacturer);

  useEffect(() => {
    const variant = (product.storefrontVariants ?? []).find(
      (item) => item.variantId === selectedVariantId,
    );
    const images = selectedVariantId
      ? variantDetails[selectedVariantId]?.images ?? []
      : [];

    if (images.length > 0) {
      setActiveImage(images[0]);
    } else if (variant?.image) {
      setActiveImage(variant.image);
    } else {
      setActiveImage(product.image);
    }
  }, [selectedVariantId, product.id, variantDetails]);

  useEffect(() => {
    setQuantity((current) =>
      Math.min(Math.max(1, current), Math.max(1, maxQuantity)),
    );
  }, [maxQuantity]);

  const selectNestedSize = (label: string) => {
    guideSelection.selectSize(label);
    setQuantity(1);
  };

  let stockLabel = 'Out of Stock';
  let stockLow = false;
  if (inStock && activeVariant) {
    if (guideSelection.nestedEnabled && guideSelection.selectedStock) {
      stockLow = guideSelection.selectedStock.lowStock;
      stockLabel = stockLow
        ? `Only ${guideSelection.selectedStock.quantity} left in size ${guideSelection.selectedStock.label}`
        : `In Stock · Size ${guideSelection.selectedStock.label}`;
    } else {
      stockLow = activeVariant.quantity <= 10;
      stockLabel = stockLow
        ? `Only ${activeVariant.quantity} left`
        : 'In Stock';
    }
  } else if (guideSelection.nestedEnabled) {
    stockLabel =
      guideSelection.sizes.length > 0 &&
      !guideSelection.sizes.some((size) => size.available)
        ? 'Out of Stock in all sizes'
        : 'Select an available size';
  }

  const handleAddToCart = async () => {
    if (!inStock || isAdding || guidePending) return;
    setIsAdding(true);
    try {
      const result = await onAddToCart(
        product,
        quantity,
        selectedVariants,
        selectedVariantId,
        guideSelection.nestedEnabled ? guideSelection.selectedSize : null,
      );
      if (result === false) return;
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2000);
    } finally {
      setIsAdding(false);
    }
  };

  const isWishlisted = wishlistIds.includes(product.id);

  return (
    <div id="product-details-page" className="min-h-screen bg-[#FAFAF8] pt-28 lg:pt-36 pb-24 text-left select-none">
      <div id="details-inner" className="max-w-7xl mx-auto px-6 md:px-12">
        
        {/* Back Link Breadcrumb */}
        <button
          id="details-back-breadcrumb"
          onClick={onBack}
          className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-widest text-[#60564C] hover:text-[#0B0805] mb-10 transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>Return to Catalog</span>
        </button>

        {/* 2-Column Desktop Grid (Gallery Left, Sticky Controls Right) */}
        <div id="details-main-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          
          {/* LEFT: GALLERY PORT */}
          <div id="details-gallery-column" className="col-span-1 lg:col-span-7 space-y-6 lg:sticky lg:top-28">
            
            {/* Huge active focus image with smooth scale hover and fade in */}
            <div
              id="details-active-image-frame"
              className="relative aspect-[4/5] rounded-[22px] overflow-hidden bg-white border border-[#ECE8E3] shadow-sm"
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeImage}
                  id="details-active-img"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  src={activeImage}
                  alt={product.name}
                  className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-103 cursor-zoom-in"
                  referrerPolicy="no-referrer"
                />
              </AnimatePresence>
            </div>

            {/* Carousel Thumbnails */}
            {galleryImages.length > 1 && (
              <div id="details-thumbnails-carousel" className="flex items-center space-x-3 overflow-x-auto pb-2">
                {galleryImages.map((img, idx) => {
                  const isCurrent = activeImage === img;
                  return (
                    <button
                      key={idx}
                      id={`thumbnail-btn-${idx}`}
                      onClick={() => setActiveImage(img)}
                      className={`relative w-20 aspect-square rounded-[14px] overflow-hidden bg-white border cursor-pointer transition-all ${
                        isCurrent
                          ? 'border-[#0B0805] ring-1 ring-[#0B0805]'
                          : 'border-[#ECE8E3] hover:border-[#0B0805]/40'
                      }`}
                    >
                      <img
                        id={`thumbnail-img-${idx}`}
                        src={img}
                        alt={`${product.name} view ${idx}`}
                        className="w-full h-full object-cover object-center"
                        referrerPolicy="no-referrer"
                      />
                    </button>
                  );
                })}
              </div>
            )}

          </div>

          {/* RIGHT: PURCHASE CONTROL PANEL */}
          <div id="details-panel-column" className="col-span-1 lg:col-span-5 space-y-8 lg:sticky lg:top-28">
            
            {/* Header / Pricing */}
            <div id="details-header-block" className="space-y-4">
              <div id="details-category-row" className="flex items-center justify-between text-[11px] tracking-wider uppercase text-[#60564C]">
                <span>{product.category} Series</span>
                
                {/* Rating Badge */}
                <div className="flex items-center space-x-1 bg-white border border-[#ECE8E3] px-2.5 py-1 rounded-full shadow-[0_2px_10px_rgba(0,0,0,0.01)]">
                  <Star className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
                  <span className="font-semibold text-[#0B0805]">
                    {reviews.summary.totalReviews > 0
                      ? reviews.summary.rating.toFixed(1)
                      : 'New'}
                  </span>
                  <span className="text-[#60564C]/50 text-[10px]">
                    ({reviews.summary.totalReviews})
                  </span>
                </div>
              </div>

              <h1
                id="details-title"
                className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B0805] leading-tight font-['Space_Grotesk']"
              >
                {product.name}
              </h1>

              <div id="details-pricing" className="flex items-baseline space-x-3 pt-1">
                <span className="text-xl sm:text-2xl font-bold text-[#0B0805] font-mono">
                  {formatINR(price)}
                </span>
                {originalPrice && originalPrice > price && (
                  <span className="text-sm text-[#60564C]/60 line-through font-mono">
                    {formatINR(originalPrice)}
                  </span>
                )}
              </div>

              <div
                id="details-stock-row"
                className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] tracking-wider uppercase text-[#60564C]"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    !inStock
                      ? 'bg-red-500'
                      : stockLow
                        ? 'bg-amber-500'
                        : 'bg-teal-700'
                  }`}
                />
                <span
                  className={
                    !inStock
                      ? 'text-red-600'
                      : stockLow
                        ? 'text-amber-600'
                        : 'text-teal-700'
                  }
                >
                  {stockLabel}
                </span>
                {showSizeGuideTrigger && (
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="ml-auto inline-flex items-center gap-1 cursor-pointer text-[10px] font-semibold uppercase tracking-wider text-[#0B0805] underline underline-offset-4 hover:text-teal-700 transition-colors"
                  >
                    <Ruler className="w-3 h-3" />
                    Size Guide
                  </button>
                )}
                {activeSku && (
                  <span
                    className={`${
                      showSizeGuideTrigger ? '' : 'ml-auto'
                    } font-mono text-[#60564C]/60`}
                  >
                    SKU: {activeSku}
                  </span>
                )}
              </div>
            </div>

            <hr className="border-[#ECE8E3]/60" />

            {/* Dynamic Variant Selector Selectors */}
            {product.variants && product.variants.length > 0 && (
              <div id="details-variants-panel" className="space-y-6">
                {product.variants.map((v) => (
                  <div key={v.name} id={`variant-group-${v.name.toLowerCase()}`} className="space-y-3">
                    <span className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805] block">
                      Select {v.name}: <span className="font-bold text-[#60564C]/80">{selectedVariants[v.name]}</span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {v.options.map((opt) => {
                        const isSelected = selectedVariants[v.name] === opt;
                        return (
                          <button
                            key={opt}
                            id={`variant-option-${v.name.toLowerCase()}-${opt.replace(/\s+/g, '-').toLowerCase()}`}
                            onClick={() => handleVariantSelect(v.name, opt)}
                            className={`px-4 py-2.5 rounded-[12px] text-xs font-medium uppercase tracking-wider transition-all cursor-pointer border ${
                              isSelected
                                ? 'text-white border-transparent font-semibold shadow-sm bg-teal-700'
                                : 'text-[#60564C] bg-white border-[#ECE8E3] hover:border-[#0B0805]/40'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {guideSelection.nestedEnabled && (
              <div id="details-size-chart-panel" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805] block">
                    Select {guideSelection.variant?.name || 'Size'}:{' '}
                    <span className="font-bold text-[#60564C]/80">
                      {guideSelection.selectedSize ?? '—'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 cursor-pointer text-[10px] font-semibold uppercase tracking-wider text-[#0B0805] underline underline-offset-4 hover:text-teal-700 transition-colors"
                  >
                    <Ruler className="w-3 h-3" />
                    Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {guideSelection.sizes.map((size) => {
                    const selected = guideSelection.selectedSize === size.label;
                    return (
                      <button
                        key={size.label}
                        type="button"
                        disabled={!size.available}
                        onClick={() => selectNestedSize(size.label)}
                        aria-pressed={selected}
                        title={
                          size.available
                            ? `${size.label}${size.lowStock ? ` · Only ${size.quantity} left` : ''}`
                            : `${size.label} · Out of stock`
                        }
                        className={`px-4 py-2 rounded-[12px] text-xs font-medium uppercase tracking-wider transition-all border text-left ${
                          selected
                            ? 'text-white border-transparent font-semibold shadow-sm bg-teal-700 cursor-pointer'
                            : size.available
                              ? 'text-[#60564C] bg-white border-[#ECE8E3] hover:border-[#0B0805]/40 cursor-pointer'
                              : 'text-[#60564C]/40 bg-[#FAFAF8] border-[#ECE8E3]/60 line-through cursor-not-allowed'
                        }`}
                      >
                        <span className="block">{size.label}</span>
                        {size.available && size.lowStock && (
                          <span
                            className={`block text-[9px] font-normal tracking-normal normal-case ${
                              selected ? 'text-white/75' : 'text-amber-600'
                            }`}
                          >
                            {size.quantity} left
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {guideSelection.sizes.length > 0 &&
                  !guideSelection.sizes.some((size) => size.available) && (
                    <p className="text-[11px] font-medium text-red-600 normal-case">
                      This option is out of stock in every size.
                    </p>
                  )}
              </div>
            )}

            {/* Quantity Selector */}
            <div id="details-quantity-group" className="space-y-3">
              <span className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805] block">
                Quantity
              </span>
              <div className="flex items-center space-x-4">
                <div className="flex items-center border border-[#ECE8E3] bg-white rounded-[14px] p-1 shadow-sm">
                  <button
                    id="quantity-decrement-btn"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={!inStock || quantity <= 1}
                    className="p-2.5 rounded-lg text-[#60564C] hover:bg-[#FAFAF8] hover:text-[#0B0805] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span id="quantity-display" className="w-10 text-center font-bold font-mono text-sm text-[#0B0805]">
                    {quantity}
                  </span>
                  <button
                    id="quantity-increment-btn"
                    onClick={() =>
                      setQuantity((current) =>
                        Math.min(
                          Math.max(1, maxQuantity),
                          current + 1,
                        ),
                      )
                    }
                    disabled={!inStock || quantity >= maxQuantity}
                    className="p-2.5 rounded-lg text-[#60564C] hover:bg-[#FAFAF8] hover:text-[#0B0805] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Heart wishlist toggle on right side of quantity */}
                <button
                  id="details-wishlist-toggle"
                  onClick={(e) => onToggleWishlist(product, e)}
                  className="p-4 rounded-[14px] bg-white border border-[#ECE8E3] text-[#0B0805] hover:border-red-400 hover:bg-red-50/25 transition-all shadow-sm flex items-center justify-center cursor-pointer"
                  title="Add to Wishlist"
                >
                  <Heart
                    className={`w-4.5 h-4.5 transition-all ${
                      isWishlisted ? 'fill-red-500 stroke-red-500 scale-110' : 'stroke-[#0B0805]/80'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Buy CTA Buttons */}
            <div id="details-cta-actions" className="space-y-3 pt-2">
              <button
                id="details-add-to-cart-btn"
                onClick={handleAddToCart}
                disabled={!inStock || isAdding || guidePending}
                className="w-full py-4.5 px-6 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-white flex items-center justify-center space-x-3 shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer border border-transparent bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAdding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShoppingBag className="w-4 h-4" />
                )}
                <span>
                  {!inStock
                    ? 'Out of Stock'
                    : isAdding
                      ? 'Adding to Cart...'
                      : isAdded
                        ? 'Added to Cart ✓'
                        : 'Add to Cart'}
                </span>
              </button>
            </div>

            {/* Mini Trust Details (Shipping, Guarantee) */}
            <div id="details-micro-trust" className="pt-6 border-t border-[#ECE8E3]/60 grid grid-cols-2 gap-4 text-xs font-sans">
              <div className="flex items-start space-x-3 text-[#60564C]">
                <Truck className="w-4 h-4 text-[#0B0805]/70 stroke-[1.5] mt-0.5 flex-shrink-0" />
                <div className="text-left">
                  <span className="font-semibold text-[#0B0805]">Complimentary Shipping</span>
                  <p className="text-[10px] text-[#60564C]/70 mt-0.5 leading-relaxed">Ground dispatch in 48 hours.</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 text-[#60564C]">
                <ShieldCheck className="w-4 h-4 text-[#0B0805]/70 stroke-[1.5] mt-0.5 flex-shrink-0" />
                <div className="text-left">
                  <span className="font-semibold text-[#0B0805]">Generational Guarantee</span>
                  <p className="text-[10px] text-[#60564C]/70 mt-0.5 leading-relaxed">Built with durable heirloom materials.</p>
                </div>
              </div>
            </div>

            {/* Multi-Tab Editorial content accordion */}
            <div id="details-tabs" className="border-t border-[#ECE8E3]/60 pt-6">
              <div id="details-tabs-nav" className="flex border-b border-[#ECE8E3]/40 pb-2 mb-4 space-x-6 text-[10px] tracking-widest uppercase font-semibold">
                <button
                  onClick={() => setActiveTab('description')}
                  className={`pb-2 border-b-2 cursor-pointer transition-all ${
                    activeTab === 'description' ? 'border-[#0B0805] text-[#0B0805]' : 'border-transparent text-[#60564C]/50 hover:text-[#0B0805]'
                  }`}
                >
                  Story
                </button>
                <button
                  onClick={() => setActiveTab('details')}
                  className={`pb-2 border-b-2 cursor-pointer transition-all ${
                    activeTab === 'details' ? 'border-[#0B0805] text-[#0B0805]' : 'border-transparent text-[#60564C]/50 hover:text-[#0B0805]'
                  }`}
                >
                  Specifications
                </button>
                <button
                  onClick={() => setActiveTab('warranty')}
                  className={`pb-2 border-b-2 cursor-pointer transition-all ${
                    activeTab === 'warranty' ? 'border-[#0B0805] text-[#0B0805]' : 'border-transparent text-[#60564C]/50 hover:text-[#0B0805]'
                  }`}
                >
                  Warranty
                </button>
                <button
                  onClick={() => setActiveTab('shipping')}
                  className={`pb-2 border-b-2 cursor-pointer transition-all ${
                    activeTab === 'shipping' ? 'border-[#0B0805] text-[#0B0805]' : 'border-transparent text-[#60564C]/50 hover:text-[#0B0805]'
                  }`}
                >
                  Delivery
                </button>
              </div>

              {/* Tab Display Window */}
              <div id="details-tabs-content" className="text-xs text-[#60564C] leading-relaxed font-sans max-w-sm">
                {activeTab === 'description' && (
                  <p>{product.description}</p>
                )}
                {activeTab === 'details' && (
                  !activeSpecifications || Object.keys(activeSpecifications).length === 0 ? (
                    <p>No specifications published for this work.</p>
                  ) : (
                    <div className="space-y-5">
                      {Object.entries(activeSpecifications).map(([section, values]) => (
                        <div key={section} className="space-y-2">
                          <span className="text-[10px] tracking-widest uppercase font-semibold text-[#0B0805] block">
                            {section}
                          </span>
                          <dl className="space-y-2">
                            {Object.entries(values as Record<string, unknown>).map(([key, value]) => (
                              <div key={key} className="flex gap-3">
                                <dt className="w-28 shrink-0 text-[#60564C]/60">{key}</dt>
                                <dd className="text-[#0B0805]/80">{renderValue(value)}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      ))}
                    </div>
                  )
                )}
                {activeTab === 'warranty' && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <span className="text-[10px] tracking-widest uppercase font-semibold text-[#0B0805] block">
                        Warranty
                      </span>
                      {warrantyEntries.length === 0 ? (
                        <p>No warranty information.</p>
                      ) : (
                        <dl className="space-y-2">
                          {warrantyEntries.map(([key, value]) => (
                            <div key={key} className="flex gap-3">
                              <dt className="w-28 shrink-0 text-[#60564C]/60">{key}</dt>
                              <dd className="text-[#0B0805]/80">{renderValue(value)}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                    <div className="space-y-2">
                      <span className="text-[10px] tracking-widest uppercase font-semibold text-[#0B0805] block">
                        Manufacturer
                      </span>
                      {manufacturerList.length === 0 ? (
                        <p>No manufacturer information.</p>
                      ) : (
                        <dl className="space-y-2">
                          {manufacturerList.map((entry, index) => (
                            <div key={`${entry.label}-${index}`} className="flex gap-3">
                              <dt className="w-28 shrink-0 text-[#60564C]/60">{entry.label}</dt>
                              <dd className="text-[#0B0805]/80">{entry.value}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                  </div>
                )}
                {activeTab === 'shipping' && (
                  <p>All packaging consists of recycled rigid cardboards. Ground transit is entirely carbon-neutralized, arriving at your doorstep in 3 to 5 business days with full courier tracking details.</p>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* REVIEWS SECTION */}
        <section id="details-reviews-section" className="border-t border-[#ECE8E3] pt-20 mt-20">
          <div id="reviews-header" className="flex flex-wrap items-center justify-between gap-4 mb-12">
            <h3
              className="text-xl md:text-2xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
            >
              Verified Customer Essays
            </h3>
            <div className="flex items-center gap-4">
              <span className="text-xs text-[#60564C]">
                {reviews.summary.totalReviews} written review
                {reviews.summary.totalReviews === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={reviews.onWrite}
                className="px-5 py-2.5 rounded-[12px] text-[10px] uppercase tracking-wider font-semibold border border-[#ECE8E3] bg-white text-[#0B0805] hover:border-[#0B0805] transition-colors cursor-pointer"
              >
                Write a review
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 text-left">
            <div className="lg:col-span-4">
              <div className="bg-white border border-[#ECE8E3]/60 rounded-[18px] p-6 space-y-5 shadow-[0_2px_15px_rgba(0,0,0,0.01)]">
                <div className="flex items-end space-x-3">
                  <span className="text-5xl font-bold text-[#0B0805] font-mono leading-none">
                    {reviews.summary.totalReviews > 0
                      ? reviews.summary.rating.toFixed(1)
                      : 'New'}
                  </span>
                  <div className="pb-1">
                    {reviewStars(reviews.summary.rating, 14)}
                    <p className="text-[10px] text-[#60564C]/60 mt-1">
                      Based on {reviews.summary.totalReviews} review
                      {reviews.summary.totalReviews === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {[5, 4, 3, 2, 1].map((stars) => {
                    const count = reviews.summary.breakdown[String(stars)] ?? 0;
                    return (
                      <div key={stars} className="flex items-center gap-3 text-[10px]">
                        <span className="w-3 text-[#60564C]">{stars}</span>
                        <Star className="w-2.5 h-2.5 fill-amber-400 stroke-amber-400" />
                        <div className="flex-1 h-1.5 rounded-full bg-[#ECE8E3]/60 overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full"
                            style={{ width: `${(count / maxBreakdown) * 100}%` }}
                          />
                        </div>
                        <span className="w-5 text-right text-[#60564C]/60">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-6">
              {reviews.loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-28 rounded-[18px] bg-white border border-[#ECE8E3]/60 animate-pulse"
                    />
                  ))}
                </div>
              ) : reviews.error && reviews.reviews.length === 0 ? (
                <div className="flex items-center gap-3 text-xs text-[#60564C]">
                  <span>{reviews.error}</span>
                  <button
                    type="button"
                    onClick={reviews.onReload}
                    className="underline underline-offset-4 hover:text-[#0B0805]"
                  >
                    Try again
                  </button>
                </div>
              ) : reviews.reviews.length === 0 ? (
                <div
                  id="reviews-empty"
                  className="p-8 rounded-[18px] bg-white border border-[#ECE8E3]/60 text-center max-w-md"
                >
                  <span className="text-xs text-[#60564C]">
                    No reviews published yet for this work.
                  </span>
                </div>
              ) : (
                reviews.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    id={`review-card-${rev.id}`}
                    className="bg-white border border-[#ECE8E3]/50 p-6 rounded-[18px] space-y-4 shadow-[0_2px_15px_rgba(0,0,0,0.01)]"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center space-x-2 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#FAFAF8] border border-[#ECE8E3] flex items-center justify-center font-bold text-[10px] text-[#0B0805] shrink-0">
                          {rev.userName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-[#0B0805] uppercase tracking-wider truncate block">
                            {rev.userName}
                          </span>
                          {rev.isVerifiedPurchase && (
                            <span className="flex items-center text-[10px] text-teal-700">
                              <BadgeCheck className="w-3 h-3 mr-1" />
                              Verified Purchase
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] text-[#60564C]/50 shrink-0">
                        {formatReviewDate(rev.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      {reviewStars(rev.rating, 12)}
                    </div>
                    {rev.title && (
                      <p className="text-sm font-semibold text-[#0B0805]">{rev.title}</p>
                    )}
                    {rev.comment && (
                      <p className="text-xs text-[#60564C] leading-relaxed font-sans italic">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {reviews.isLoggedIn && (
                        <button
                          type="button"
                          onClick={() => void reviews.onHelpful(rev)}
                          disabled={rev.helpfulVoted}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-wider font-semibold transition-colors ${
                            rev.helpfulVoted
                              ? 'cursor-default border-teal-700/30 bg-teal-700/5 text-teal-700'
                              : 'cursor-pointer border-[#ECE8E3] text-[#60564C] hover:border-[#0B0805]/40 hover:text-[#0B0805]'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          {rev.helpfulVoted ? 'You found this helpful' : 'Found this helpful'}
                        </button>
                      )}
                      {rev.helpfulCount > 0 && (
                        <span className="text-[10px] text-[#60564C]/60">
                          {rev.helpfulCount}{' '}
                          {rev.helpfulCount === 1 ? 'person' : 'people'} found this helpful
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}

              {reviews.hasMore && (
                <button
                  type="button"
                  onClick={reviews.onLoadMore}
                  disabled={reviews.loadingMore}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] border border-[#ECE8E3] bg-white text-[10px] uppercase tracking-wider font-semibold text-[#0B0805] hover:border-[#0B0805] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {reviews.loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {reviews.loadingMore ? 'Loading...' : 'Load more reviews'}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* RELATED PRODUCTS */}
        {relatedProducts.length > 0 && (
          <section id="details-related-products" className="border-t border-[#ECE8E3] pt-20 mt-20">
            <div id="related-products-header" className="mb-12">
              <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block mb-2">
                Coordinates
              </span>
              <h3
                className="text-xl md:text-2xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
              >
                Complementary Pieces
              </h3>
            </div>

            <div id="related-grid" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
              {relatedProducts.slice(0, 4).map((rel) => {
                return (
                  <div
                    key={rel.id}
                    id={`related-card-${rel.id}`}
                    onClick={() => onProductClick(rel)}
                    className="group cursor-pointer flex flex-col text-left space-y-3"
                  >
                    <div className="relative aspect-[3/4] rounded-[18px] overflow-hidden bg-white border border-[#ECE8E3]/60 shadow-sm group-hover:shadow-md transition-shadow">
                      <img
                        id={`rel-img-${rel.id}`}
                        src={rel.image}
                        alt={rel.name}
                        className="w-full h-full object-cover object-center group-hover:scale-104 transition-transform duration-700"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex flex-col space-y-1 text-xs">
                      <h4 className="font-semibold text-[#0B0805] tracking-tight line-clamp-1">{rel.name}</h4>
                      <span className="font-bold text-[#0B0805] font-mono">{formatINR(rel.price)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      </div>

      <SizeGuideDialog
        open={sizeGuideOpen}
        onOpenChange={setSizeGuideOpen}
        guide={sizeGuide.data}
        loading={sizeGuide.loading}
        error={sizeGuide.error}
        notFound={sizeGuide.notFound}
        onRetry={() => void sizeGuide.reload()}
        activeVariantId={activeVariant?.variantId}
        selectedSize={guideSelection.selectedSize}
        onSelectSize={selectNestedSize}
      />
    </div>
  );
}
