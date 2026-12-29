'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Star,
  Heart,
  Truck,
  RotateCcw,
  ChevronRight,
  Minus,
  Plus,
  BadgeCheck,
  Loader2,
  ThumbsUp,
} from 'lucide-react';
import { formatINR } from '@/lib/format';
import {
  discountPercentFor,
  effectiveSizePrices,
} from '@/lib/size-price';
import { useProductSizeGuide } from '@/hooks/use-marketplace';
import {
  SizeGuideDialog,
  useSizeGuideSelection,
} from '@/components/marketplace/size-guide-dialog';
import type { StorefrontProductVariant, StorefrontVariantExtra } from '@/lib/storefront-types';
import type { ReviewFeed } from '@/lib/review-types';
import { Product } from '../types';
import ProductCard from '../sections/ProductCard';

interface ProductDetailsViewProps {
  product: Product;
  relatedProducts: Product[];
  wishlistIds: string[];
  onBack: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    color?: string,
    size?: string,
    variantId?: string,
    sizeLabel?: string | null,
  ) => Promise<boolean | void> | boolean | void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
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
        className={i <= Math.round(value) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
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

const slideUp = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const }
  }
};

export default function ProductDetailsView({
  product,
  relatedProducts,
  wishlistIds,
  onBack,
  onAddToCart,
  onToggleWishlist,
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
  const [mainImage, setMainImage] = useState(product.image);
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0]);
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0]);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [activeTab, setActiveTab] = useState('description');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const isWishlisted = wishlistIds.includes(product.id);
  const sizeGuide = useProductSizeGuide(productSlug ?? '', Boolean(productSlug));

  const variantGroups = product.variants ?? [];
  const colorGroup = variantGroups.find((group) => /colou?r/i.test(group.name));
  const sizeGroup = variantGroups.find((group) => /size/i.test(group.name));
  const otherGroups = variantGroups.filter(
    (group) => !/colou?r/i.test(group.name) && !/size/i.test(group.name),
  );

  const isAvailable = (variant: StorefrontProductVariant) =>
    variant.variantStatus !== 'OUT_OF_STOCK' && variant.quantity > 0;

  const pickVariant = (type: string, value: string) => {
    const variants = product.storefrontVariants ?? [];
    const matches = variants.filter((variant) => {
      const variantType = (variant.variantType?.trim() || 'Option').toLowerCase();
      const variantValue = (variant.variantValue?.trim() || variant.name).toLowerCase();
      return variantType === type.trim().toLowerCase() && variantValue === value.trim().toLowerCase();
    });
    const next = matches.find(isAvailable) ?? matches[0];
    if (next) setSelectedVariantId(next.variantId);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    setMainImage(product.image);
    setSelectedColor(product.colors?.[0]);
    setSelectedSize(product.sizes?.[0]);
    const defaults = (product.variants ?? []).reduce(
      (acc, group) => ({ ...acc, [group.name]: group.options[0] }),
      {} as Record<string, string>,
    );
    setSelectedOptions(defaults);
    const variants = product.storefrontVariants ?? [];
    setSelectedVariantId((variants.find(isAvailable) ?? variants[0])?.variantId);
    setQuantity(1);
    setActiveTab('description');
  }, [product.id]);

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
  const discount = activeVariant
    ? discountPercentFor(price, originalPrice ?? price)
    : product.discount;
  const parentInStock = activeVariant
    ? isAvailable(activeVariant)
    : product.inStock;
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
      setMainImage(images[0]);
    } else if (variant?.image) {
      setMainImage(variant.image);
    } else {
      setMainImage(product.image);
    }
  }, [selectedVariantId, product.id, variantDetails]);

  const selectColor = (color: string) => {
    setSelectedColor(color);
    if (colorGroup) pickVariant(colorGroup.name, color);
  };

  const selectSize = (size: string) => {
    setSelectedSize(size);
    if (sizeGroup) pickVariant(sizeGroup.name, size);
  };

  const selectOption = (groupName: string, value: string) => {
    setSelectedOptions((prev) => ({ ...prev, [groupName]: value }));
    pickVariant(groupName, value);
  };

  useEffect(() => {
    setQuantity((current) =>
      Math.min(Math.max(1, current), Math.max(1, maxQuantity)),
    );
  }, [maxQuantity]);

  const selectNestedSize = (label: string) => {
    guideSelection.selectSize(label);
    setQuantity(1);
  };

  let stockLabel = 'Out of stock';
  let stockLow = false;
  if (inStock && activeVariant) {
    if (guideSelection.nestedEnabled && guideSelection.selectedStock) {
      stockLow = guideSelection.selectedStock.lowStock;
      stockLabel = stockLow
        ? `Only ${guideSelection.selectedStock.quantity} left in size ${guideSelection.selectedStock.label}`
        : `In stock · Size ${guideSelection.selectedStock.label}`;
    } else {
      stockLow = activeVariant.quantity <= 10;
      stockLabel = stockLow
        ? `Only ${activeVariant.quantity} left in stock`
        : 'In stock';
    }
  } else if (guideSelection.nestedEnabled) {
    stockLabel =
      guideSelection.sizes.length > 0 &&
      !guideSelection.sizes.some((size) => size.available)
        ? 'Out of stock in all sizes'
        : 'Select an available size';
  }

  const handleAddToCart = async () => {
    if (adding || !inStock || guidePending) return;
    setAdding(true);
    try {
      const result = await onAddToCart(
        product,
        quantity,
        selectedColor,
        selectedSize,
        selectedVariantId,
        guideSelection.nestedEnabled ? guideSelection.selectedSize : null,
      );
      if (result === false) return;
      setAdded(true);
      window.setTimeout(() => setAdded(false), 2000);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        <div className="flex items-center text-sm text-gray-500">
          <button onClick={onBack} className="hover:text-blue-600 transition-colors">Home</button>
          <ChevronRight className="w-4 h-4 mx-2" />
          <button onClick={onBack} className="hover:text-blue-600 transition-colors">{product.category}</button>
          <ChevronRight className="w-4 h-4 mx-2" />
          <span className="text-gray-900 font-medium truncate max-w-[200px] sm:max-w-none">{product.name}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-24">
          <div className="space-y-4">
            <div className="aspect-square rounded-[32px] overflow-hidden bg-gray-100 border border-gray-200 group relative">
              <AnimatePresence mode="wait">
                <motion.img
                  key={mainImage}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  src={mainImage}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </AnimatePresence>
              {product.badge && (
                <div className="absolute top-6 left-6">
                  <span className={`px-4 py-1.5 rounded-full text-sm font-bold text-white shadow-sm
                    ${product.badge === 'Sale' ? 'bg-red-500' :
                      product.badge === 'New' ? 'bg-blue-600' :
                      product.badge === 'Hot' ? 'bg-orange-500' : 'bg-zinc-800'}
                  `}>
                    {product.badge}
                  </span>
                </div>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {galleryImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setMainImage(img)}
                    className={`w-20 shrink-0 aspect-square rounded-2xl overflow-hidden border-2 transition-all ${
                      mainImage === img
                        ? 'border-blue-600 ring-2 ring-blue-500/20 ring-offset-2 ring-offset-white'
                        : 'border-transparent hover:border-gray-200'
                    }`}
                  >
                    <img src={img} alt={`${product.name} ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <motion.div initial="hidden" animate="visible" variants={slideUp}>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-1 bg-yellow-400/10 text-yellow-600 px-3 py-1 rounded-full text-sm font-bold">
                  <Star className="w-4 h-4 fill-current" />
                  {reviews.summary.totalReviews > 0
                    ? reviews.summary.rating.toFixed(1)
                    : 'New'}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById('product-reviews')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="text-gray-500 text-sm underline decoration-dotted underline-offset-4 hover:text-gray-900 cursor-pointer transition-colors"
                >                  {reviews.summary.totalReviews > 0
                    ? `${reviews.summary.totalReviews} review${reviews.summary.totalReviews === 1 ? '' : 's'}`
                    : 'No reviews yet'}
                </button>
              </div>

              <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 leading-tight mb-4">{product.name}</h1>

              <div className="flex items-end gap-3 mb-6">
                <span className="text-3xl font-bold text-gray-900">{formatINR(price)}</span>
                {originalPrice && originalPrice > price && (
                  <>
                    <span className="text-lg text-gray-500 line-through mb-1">{formatINR(originalPrice)}</span>
                    {discount ? (
                      <span className="text-sm font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded-md mb-1">Save {discount}%</span>
                    ) : null}
                  </>
                )}
              </div>

              <p className="text-gray-500 text-lg mb-8 leading-relaxed">{product.description}</p>

              <div className="h-px w-full bg-gray-200 mb-8" />

              <div className="space-y-6 mb-8">
                {product.colors && product.colors.length > 0 && (
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-medium text-gray-900">Color</span>
                      <span className="text-sm text-gray-500">{selectedColor}</span>
                    </div>
                    <div className="flex gap-3">
                      {product.colors.map((color) => (
                        <button
                          key={color}
                          onClick={() => selectColor(color)}
                          className={`w-10 h-10 rounded-full border-2 transition-all ${
                            selectedColor === color
                              ? 'border-blue-600 ring-2 ring-blue-500/20 ring-offset-2 ring-offset-white'
                              : 'border-gray-200/50 hover:border-gray-200'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {product.sizes && product.sizes.length > 0 && product.sizes[0] !== 'One Size' && (
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-medium text-gray-900">Size</span>
                      <button
                        type="button"
                        onClick={() => setSizeGuideOpen(true)}
                        className="text-sm text-blue-600 underline underline-offset-4 font-medium hover:text-blue-700 transition-colors cursor-pointer"
                      >
                        Size Guide
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {product.sizes.map((size) => (
                        <button
                          key={size}
                          onClick={() => selectSize(size)}
                          className={`h-12 px-6 rounded-xl font-medium transition-all ${
                            selectedSize === size
                              ? 'bg-gray-900 text-white shadow-md'
                              : 'bg-gray-50 border border-gray-200 hover:border-blue-500/50 text-gray-700'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {guideSelection.nestedEnabled && (
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-medium text-gray-900">
                        {guideSelection.variant?.name || 'Size'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSizeGuideOpen(true)}
                        className="text-sm text-blue-600 underline underline-offset-4 font-medium hover:text-blue-700 transition-colors cursor-pointer"
                      >
                        Size Guide
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-3">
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
                            className={`min-h-12 px-5 py-1.5 rounded-xl font-medium transition-all text-left ${
                              selected
                                ? 'bg-gray-900 text-white shadow-md'
                                : size.available
                                  ? 'bg-gray-50 border border-gray-200 hover:border-blue-500/50 text-gray-700'
                                  : 'bg-gray-100 text-gray-400 line-through cursor-not-allowed'
                            }`}
                          >
                            <span className="block">{size.label}</span>
                            {size.available && size.lowStock && (
                              <span
                                className={`block text-[10px] font-normal ${
                                  selected ? 'text-white/70' : 'text-amber-600'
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
                        <p className="mt-2 text-xs font-medium text-red-600">
                          This option is out of stock in every size.
                        </p>
                      )}
                  </div>
                )}

                {otherGroups.map((group) => (
                  <div key={group.name}>
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-medium text-gray-900">{group.name}</span>
                      <span className="text-sm text-gray-500">{selectedOptions[group.name]}</span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {group.options.map((option) => (
                        <button
                          key={option}
                          onClick={() => selectOption(group.name, option)}
                          className={`h-12 px-6 rounded-xl font-medium transition-all ${
                            selectedOptions[group.name] === option
                              ? 'bg-gray-900 text-white shadow-md'
                              : 'bg-gray-50 border border-gray-200 hover:border-blue-500/50 text-gray-700'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 text-sm mb-6">
                <span
                  className={`w-2 h-2 rounded-full ${
                    !inStock
                      ? 'bg-red-500'
                      : stockLow
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                />
                <span
                  className={
                    !inStock
                      ? 'text-red-600'
                      : stockLow
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                  }
                >
                  {stockLabel}
                </span>
                {activeSku && (
                  <span className="text-xs text-gray-500 ml-auto font-mono">
                    SKU: {activeSku}
                  </span>
                )}
              </div>

              {showSizeGuideTrigger &&
                !guideSelection.nestedEnabled &&
                !(
                  product.sizes &&
                  product.sizes.length > 0 &&
                  product.sizes[0] !== 'One Size'
                ) && (
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="-mt-3 mb-6 w-fit text-sm font-medium text-blue-600 underline underline-offset-4 hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    Size Guide
                  </button>
                )}

              <div className="flex flex-col sm:flex-row gap-4 mb-10">
                <div className="flex items-center justify-between border border-gray-200 rounded-2xl h-14 w-full sm:w-36 bg-white px-4">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={!inStock || quantity <= 1}
                    className="p-1 hover:text-blue-600 transition-colors text-gray-500 disabled:opacity-40"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="font-bold text-gray-900 text-lg">{quantity}</span>
                  <button
                    onClick={() =>
                      setQuantity((current) =>
                        Math.min(
                          Math.max(1, maxQuantity),
                          current + 1,
                        ),
                      )
                    }
                    disabled={!inStock || quantity >= maxQuantity}
                    className="p-1 hover:text-blue-600 transition-colors text-gray-500 disabled:opacity-40"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                <button
                  onClick={handleAddToCart}
                  disabled={!inStock || adding || guidePending}
                  className="flex-1 h-14 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-lg font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                >
                  {!inStock ? (
                    'Out of Stock'
                  ) : adding ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Adding to cart...
                    </>
                  ) : added ? (
                    'Added to Cart ✓'
                  ) : (
                    <>Add to Cart &mdash; {formatINR(price * quantity)}</>
                  )}
                </button>

                <button
                  onClick={(e) => onToggleWishlist(product, e as any)}
                  className="h-14 w-14 rounded-2xl border border-gray-200 bg-white flex items-center justify-center hover:border-blue-500/50 transition-colors shrink-0"
                >
                  <Heart className={`w-6 h-6 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-700'}`} />
                </button>
              </div>

            </motion.div>
          </div>
        </div>

        <div className="mb-24">
          <div className="flex space-x-8 border-b border-gray-200 mb-8 overflow-x-auto">
            {['description', 'specifications', 'warranty', 'shipping'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-4 text-lg font-medium capitalize whitespace-nowrap transition-colors relative ${
                  activeTab === tab ? 'text-gray-900' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'shipping'
                  ? 'Shipping & Returns'
                  : tab === 'warranty'
                    ? 'Warranty & Manufacturer'
                    : tab}
                {activeTab === tab && (
                  <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
                )}
              </button>
            ))}
          </div>

          <div className="py-4">
            {activeTab === 'description' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-gray-500 max-w-none">
                <p>Designed with meticulous attention to detail, the {product.name} represents the pinnacle of modern craftsmanship. Every aspect has been considered to provide you with an exceptional experience, from the premium materials to the intuitive functionality.</p>
                <h3 className="text-gray-900 font-bold mt-8 mb-4">Key Features</h3>
                <ul className="space-y-2 list-disc pl-5">
                  <li>Premium quality construction built to last</li>
                  <li>Thoughtful design tailored for everyday use</li>
                  <li>Ethically sourced materials and manufacturing</li>
                  <li>Seamless integration into your lifestyle</li>
                </ul>
              </motion.div>
            )}

            {activeTab === 'specifications' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {!activeSpecifications || Object.keys(activeSpecifications).length === 0 ? (
                  <p className="text-sm text-gray-500">No specifications available.</p>
                ) : (
                  <div className="space-y-8 max-w-3xl">
                    {Object.entries(activeSpecifications).map(([section, values]) => (
                      <div key={section}>
                        <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-3">
                          {section}
                        </h3>
                        <dl className="grid sm:grid-cols-2 border border-gray-200 rounded-2xl overflow-hidden bg-white">
                          {Object.entries(values as Record<string, unknown>).map(([key, value]) => (
                            <div
                              key={key}
                              className="flex gap-4 px-4 py-3 border-b border-gray-100"
                            >
                              <dt className="text-xs text-gray-500 w-32 shrink-0">{key}</dt>
                              <dd className="text-sm text-gray-900 flex-1">{renderValue(value)}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'warranty' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid md:grid-cols-2 gap-8 max-w-4xl"
              >
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-3">
                    Warranty
                  </h3>
                  {warrantyEntries.length === 0 ? (
                    <p className="text-sm text-gray-500">No warranty information.</p>
                  ) : (
                    <dl className="border border-gray-200 rounded-2xl overflow-hidden bg-white">
                      {warrantyEntries.map(([key, value]) => (
                        <div key={key} className="flex gap-4 px-4 py-3 border-b border-gray-100 last:border-b-0">
                          <dt className="text-xs text-gray-500 w-36 shrink-0">{key}</dt>
                          <dd className="text-sm text-gray-900 flex-1">{renderValue(value)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-3">
                    Manufacturer
                  </h3>
                  {manufacturerList.length === 0 ? (
                    <p className="text-sm text-gray-500">No manufacturer information.</p>
                  ) : (
                    <dl className="border border-gray-200 rounded-2xl overflow-hidden bg-white">
                      {manufacturerList.map((entry, index) => (
                        <div
                          key={`${entry.label}-${index}`}
                          className="flex gap-4 px-4 py-3 border-b border-gray-100 last:border-b-0"
                        >
                          <dt className="text-xs text-gray-500 w-36 shrink-0">{entry.label}</dt>
                          <dd className="text-sm text-gray-900 flex-1">{entry.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'shipping' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 text-gray-500">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <Truck className="w-5 h-5 text-blue-600" /> Shipping Information
                  </h3>
                  <p className="mb-2">We offer free standard shipping on all orders over {formatINR(499)}.</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Standard Shipping (3-5 business days): {formatINR(49)}</li>
                    <li>Express Shipping (1-2 business days): Calculated at checkout</li>
                    <li>International Shipping (7-14 business days): Calculated at checkout</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <RotateCcw className="w-5 h-5 text-blue-600" /> Returns Policy
                  </h3>
                  <p>We want you to be completely satisfied with your purchase. If for any reason you are not, we gladly accept returns of unused, unwashed, and undamaged merchandise within 30 days of delivery.</p>
                  <p className="mt-2">Refunds will be processed to the original form of payment within 5-7 business days of receiving your return.</p>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        <section
          id="product-reviews"
          className="border-t border-gray-200 pt-16 mb-24 scroll-mt-28"
        >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-12"
              >
                <div className="col-span-1">
                  <div className="text-6xl font-bold text-gray-900 mb-2">
                    {reviews.summary.totalReviews > 0
                      ? reviews.summary.rating.toFixed(1)
                      : 'New'}
                  </div>
                  <div className="mb-2">{reviewStars(reviews.summary.rating, 20)}</div>
                  <p className="text-gray-500 mb-6">
                    Based on {reviews.summary.totalReviews} review
                    {reviews.summary.totalReviews === 1 ? '' : 's'}
                  </p>
                  <div className="space-y-3">
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = reviews.summary.breakdown[String(stars)] ?? 0;
                      return (
                        <div key={stars} className="flex items-center gap-3">
                          <span className="w-3 text-sm font-medium text-gray-700">{stars}</span>
                          <Star className="w-3 h-3 text-yellow-400 fill-current" />
                          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-yellow-400 rounded-full"
                              style={{ width: `${(count / maxBreakdown) * 100}%` }}
                            />
                          </div>
                          <span className="w-5 text-right text-xs text-gray-500">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="col-span-1 md:col-span-2 space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-lg font-bold text-gray-900">Customer Reviews</h3>
                    <button
                      type="button"
                      onClick={reviews.onWrite}
                      className="px-4 py-2 rounded-full border border-gray-300 text-sm font-medium text-gray-900 hover:border-gray-500 transition-colors"
                    >
                      Write a review
                    </button>
                  </div>

                  {reviews.loading ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="h-24 rounded-2xl bg-gray-100 animate-pulse" />
                      ))}
                    </div>
                  ) : reviews.error && reviews.reviews.length === 0 ? (
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <span>{reviews.error}</span>
                      <button
                        type="button"
                        onClick={reviews.onReload}
                        className="underline underline-offset-4 hover:text-gray-900"
                      >
                        Try again
                      </button>
                    </div>
                  ) : reviews.reviews.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      No written reviews yet. Be the first to review this product.
                    </p>
                  ) : (
                    reviews.reviews.map((review) => (
                      <div key={review.id} className="pb-6 border-b border-gray-200 last:border-0">
                        <div className="flex justify-between items-start mb-2 gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-sm font-medium text-gray-700 shrink-0">
                              {review.userName.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 truncate">{review.userName}</p>
                              {review.isVerifiedPurchase && (
                                <span className="flex items-center text-[11px] text-emerald-600">
                                  <BadgeCheck className="w-3.5 h-3.5 mr-1" />
                                  Verified Purchase
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="text-sm text-gray-500 shrink-0">
                            {formatReviewDate(review.createdAt)}
                          </span>
                        </div>
                        <div className="mt-2">{reviewStars(review.rating, 14)}</div>
                        {review.title && (
                          <p className="font-medium text-gray-900 mt-2">{review.title}</p>
                        )}
                        {review.comment && (
                          <p className="text-gray-500 mt-1.5">{review.comment}</p>
                        )}
                        <div className="mt-3 flex items-center gap-3">
                          {reviews.isLoggedIn && (
                            <button
                              type="button"
                              onClick={() => void reviews.onHelpful(review)}
                              disabled={review.helpfulVoted}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                review.helpfulVoted
                                  ? 'cursor-default border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
                                  : 'cursor-pointer border-gray-300 text-gray-500 hover:border-gray-500 hover:text-gray-900'
                              }`}
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                              {review.helpfulVoted ? 'You found this helpful' : 'Found this helpful'}
                            </button>
                          )}
                          {review.helpfulCount > 0 && (
                            <span className="text-xs text-gray-500">
                              {review.helpfulCount}{' '}
                              {review.helpfulCount === 1 ? 'person' : 'people'} found this helpful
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
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-gray-300 text-sm font-medium text-gray-900 hover:border-gray-500 transition-colors disabled:opacity-60"
                    >
                      {reviews.loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {reviews.loadingMore ? 'Loading...' : 'Load more reviews'}
                    </button>
                  )}
                </div>
              </motion.div>
        </section>

        {relatedProducts.length > 0 && (
          <div>
            <div className="flex justify-between items-end mb-8">
              <h2 className="text-3xl font-bold text-gray-900">You Might Also Like</h2>
              <button onClick={onBack} className="text-blue-600 hover:underline font-medium hidden sm:block">View All</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  index={i}
                  wishlistIds={wishlistIds}
                  onQuickAdd={(prod, _event, variantId) => {
                    const available = (prod.storefrontVariants ?? []).find(
                      (variant) =>
                        variant.variantStatus !== 'OUT_OF_STOCK' &&
                        variant.quantity > 0,
                    ) ?? prod.storefrontVariants?.[0];
                    return onAddToCart(
                      prod,
                      1,
                      prod.colors?.[0],
                      prod.sizes?.[0],
                      variantId ?? available?.variantId,
                    );
                  }}
                  onToggleWishlist={onToggleWishlist}
                  onClick={onProductClick}
                />
              ))}
            </div>
          </div>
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
