import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Minus, Plus, Heart, Star, ShieldCheck, Truck, ShoppingBag, ArrowLeft } from 'lucide-react';
import { Product } from '../types';

interface ProductDetailsViewProps {
  product: Product;
  relatedProducts: Product[];
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number, selectedVariants: Record<string, string>) => void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
  wishlistIds: string[];
  onProductClick: (product: Product) => void;
}

export default function ProductDetailsView({
  product,
  relatedProducts,
  onBack,
  onAddToCart,
  onToggleWishlist,
  wishlistIds,
  onProductClick,
}: ProductDetailsViewProps) {
  const [activeImage, setActiveImage] = useState(product.image);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'description' | 'details' | 'shipping'>('description');
  const [isAdded, setIsAdded] = useState(false);

  // Auto-select first variant options on mount or change
  useEffect(() => {
    const defaults: Record<string, string> = {};
    product.variants.forEach((v) => {
      if (v.options.length > 0) defaults[v.name] = v.options[0];
    });
    setSelectedVariants(defaults);
    setActiveImage(product.image);
    setQuantity(1);
  }, [product]);

  const handleVariantSelect = (variantName: string, option: string) => {
    setSelectedVariants({
      ...selectedVariants,
      [variantName]: option,
    });
  };

  const handleAddToCart = () => {
    onAddToCart(product, quantity, selectedVariants);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 3000);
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
            {product.images && product.images.length > 1 && (
              <div id="details-thumbnails-carousel" className="flex items-center space-x-3 overflow-x-auto pb-2">
                {product.images.map((img, idx) => {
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
                  <span className="font-semibold text-[#0B0805]">{product.rating}</span>
                  <span className="text-[#60564C]/50 text-[10px]">({product.reviewCount})</span>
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
                  ${product.price}.00
                </span>
                {product.originalPrice && (
                  <span className="text-sm text-[#60564C]/60 line-through font-mono">
                    ${product.originalPrice}.00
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
                    className="p-2.5 rounded-lg text-[#60564C] hover:bg-[#FAFAF8] hover:text-[#0B0805] transition-colors"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span id="quantity-display" className="w-10 text-center font-bold font-mono text-sm text-[#0B0805]">
                    {quantity}
                  </span>
                  <button
                    id="quantity-increment-btn"
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-2.5 rounded-lg text-[#60564C] hover:bg-[#FAFAF8] hover:text-[#0B0805] transition-colors"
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
                className="w-full py-4.5 px-6 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-white flex items-center justify-center space-x-3 shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer border border-transparent bg-teal-700 hover:bg-teal-800"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isAdded ? 'Added to Cart ✓' : 'Add to Cart'}</span>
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
                  <ul className="space-y-2 list-disc pl-4">
                    <li>Materials: Traceable, sustainable components.</li>
                    <li>Sustainably built in collaboration with local craftsmen.</li>
                    <li>Chemical free processing, safe skin-touch certified.</li>
                    <li>Designed exclusively for Aether Storefront catalog.</li>
                  </ul>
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
          <div id="reviews-header" className="flex items-center justify-between mb-12">
            <h3
              className="text-xl md:text-2xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
            >
              Verified Customer Essays
            </h3>
            <span className="text-xs text-[#60564C]">{product.reviews.length} written reviews</span>
          </div>

          {product.reviews.length === 0 ? (
            <div id="reviews-empty" className="p-8 rounded-[18px] bg-white border border-[#ECE8E3]/60 text-center max-w-md mx-auto">
              <span className="text-xs text-[#60564C]">No reviews published yet for this work.</span>
            </div>
          ) : (
            <div id="reviews-list" className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
              {product.reviews.map((rev) => (
                <div key={rev.id} id={`review-card-${rev.id}`} className="bg-white border border-[#ECE8E3]/50 p-6 rounded-[18px] space-y-4 shadow-[0_2px_15px_rgba(0,0,0,0.01)]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-full bg-[#FAFAF8] border border-[#ECE8E3] flex items-center justify-center font-bold text-[10px] text-[#0B0805]">
                        {rev.author[0]}
                      </div>
                      <span className="text-xs font-semibold text-[#0B0805] uppercase tracking-wider">{rev.author}</span>
                    </div>
                    <span className="text-[10px] text-[#60564C]/50">{rev.date}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    {[...Array(rev.rating)].map((_, idx) => (
                      <Star key={idx} className="w-3 h-3 fill-amber-400 stroke-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs text-[#60564C] leading-relaxed font-sans italic">"{rev.content}"</p>
                </div>
              ))}
            </div>
          )}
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
                      <span className="font-bold text-[#0B0805] font-mono">${rel.price}.00</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      </div>
    </div>
  );
}
