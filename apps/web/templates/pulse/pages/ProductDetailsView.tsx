'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Heart, Share2, Shield, Truck, RotateCcw, ChevronRight, Minus, Plus, CheckCircle2 } from 'lucide-react';
import { Product } from '../types';
import ProductCard from '../sections/ProductCard';

interface ProductDetailsViewProps {
  product: Product;
  relatedProducts: Product[];
  wishlistIds: string[];
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number, color?: string, size?: string) => void;
  onToggleWishlist: (product: Product, event: React.MouseEvent) => void;
  onProductClick: (product: Product) => void;
}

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
}: ProductDetailsViewProps) {
  const [mainImage, setMainImage] = useState(product.image);
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0]);
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0]);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const isWishlisted = wishlistIds.includes(product.id);

  useEffect(() => {
    window.scrollTo(0, 0);
    setMainImage(product.image);
    setSelectedColor(product.colors?.[0]);
    setSelectedSize(product.sizes?.[0]);
    setQuantity(1);
    setActiveTab('description');
  }, [product.id]);

  const handleAddToCart = () => {
    onAddToCart(product, quantity, selectedColor, selectedSize);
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

            {product.images && product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-4">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setMainImage(img)}
                    className={`aspect-square rounded-2xl overflow-hidden border-2 transition-all ${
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
                  {product.rating}
                </div>
                <span className="text-gray-500 text-sm underline decoration-dotted underline-offset-4 hover:text-gray-900 cursor-pointer transition-colors">
                  {product.reviewCount} reviews
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 leading-tight mb-4">{product.name}</h1>

              <div className="flex items-end gap-3 mb-6">
                <span className="text-3xl font-bold text-gray-900">${product.price}</span>
                {product.originalPrice && (
                  <>
                    <span className="text-lg text-gray-500 line-through mb-1">${product.originalPrice}</span>
                    <span className="text-sm font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded-md mb-1">Save {product.discount}%</span>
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
                          onClick={() => setSelectedColor(color)}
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
                      <button className="text-sm text-blue-600 underline underline-offset-4 font-medium hover:text-blue-700 transition-colors">Size Guide</button>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {product.sizes.map((size) => (
                        <button
                          key={size}
                          onClick={() => setSelectedSize(size)}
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
              </div>

              <div className="flex flex-col sm:flex-row gap-4 mb-10">
                <div className="flex items-center justify-between border border-gray-200 rounded-2xl h-14 w-full sm:w-36 bg-white px-4">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="p-1 hover:text-blue-600 transition-colors text-gray-500">
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="font-bold text-gray-900 text-lg">{quantity}</span>
                  <button onClick={() => setQuantity(quantity + 1)} className="p-1 hover:text-blue-600 transition-colors text-gray-500">
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                <button
                  onClick={handleAddToCart}
                  className="flex-1 h-14 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-lg font-medium shadow-lg hover:shadow-xl transition-all"
                >
                  Add to Cart &mdash; ${(product.price * quantity).toFixed(2)}
                </button>

                <button
                  onClick={(e) => onToggleWishlist(product, e as any)}
                  className="h-14 w-14 rounded-2xl border border-gray-200 bg-white flex items-center justify-center hover:border-blue-500/50 transition-colors shrink-0"
                >
                  <Heart className={`w-6 h-6 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-700'}`} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50/50 p-6 rounded-2xl border border-gray-200/50">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-blue-600 shrink-0" />
                  <span className="text-sm font-medium text-gray-700">1 Year Warranty</span>
                </div>
                <div className="flex items-center gap-3">
                  <Truck className="w-5 h-5 text-blue-600 shrink-0" />
                  <span className="text-sm font-medium text-gray-700">Free Shipping over $75</span>
                </div>
                <div className="flex items-center gap-3">
                  <RotateCcw className="w-5 h-5 text-blue-600 shrink-0" />
                  <span className="text-sm font-medium text-gray-700">30-Day Free Returns</span>
                </div>
                <div className="flex items-center gap-3 text-gray-500 hover:text-gray-900 cursor-pointer transition-colors">
                  <Share2 className="w-5 h-5 shrink-0" />
                  <span className="text-sm font-medium">Share Product</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="mb-24">
          <div className="flex space-x-8 border-b border-gray-200 mb-8 overflow-x-auto">
            {['description', 'reviews', 'shipping'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-4 text-lg font-medium capitalize whitespace-nowrap transition-colors relative ${
                  activeTab === tab ? 'text-gray-900' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'shipping' ? 'Shipping & Returns' : tab}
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

            {activeTab === 'reviews' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-3 gap-12">
                <div className="col-span-1">
                  <div className="text-6xl font-bold text-gray-900 mb-2">{product.rating}</div>
                  <div className="flex text-yellow-400 mb-2">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star key={i} className="w-5 h-5 fill-current" />
                    ))}
                  </div>
                  <p className="text-gray-500 mb-6">Based on {product.reviewCount} reviews</p>
                  <div className="space-y-3">
                    {[5, 4, 3, 2, 1].map((stars) => (
                      <div key={stars} className="flex items-center gap-3">
                        <span className="w-3 text-sm font-medium text-gray-700">{stars}</span>
                        <Star className="w-3 h-3 text-yellow-400 fill-current" />
                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-yellow-400 rounded-full"
                            style={{ width: stars === 5 ? '80%' : stars === 4 ? '15%' : '2%' }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="col-span-1 md:col-span-2 space-y-6">
                  {[1, 2].map((i) => (
                    <div key={i} className="pb-6 border-b border-gray-200 last:border-0">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-bold text-gray-900">Amazing product!</p>
                          <div className="flex text-yellow-400 mt-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star key={s} className="w-3 h-3 fill-current" />
                            ))}
                          </div>
                        </div>
                        <span className="text-sm text-gray-500">2 weeks ago</span>
                      </div>
                      <p className="text-gray-500 mt-3">This completely exceeded my expectations. The quality is fantastic and it arrived much faster than anticipated. Highly recommend!</p>
                      <p className="text-sm font-medium mt-3 flex items-center text-gray-900">
                        Verified Buyer <CheckCircle2 className="w-3 h-3 ml-1 text-blue-600" />
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'shipping' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 text-gray-500">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <Truck className="w-5 h-5 text-blue-600" /> Shipping Information
                  </h3>
                  <p className="mb-2">We offer free standard shipping on all orders over $75.</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Standard Shipping (3-5 business days): $5.99</li>
                    <li>Express Shipping (1-2 business days): $14.99</li>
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
                  onQuickAdd={(prod, e) => onAddToCart(prod, 1, prod.colors?.[0], prod.sizes?.[0])}
                  onToggleWishlist={onToggleWishlist}
                  onClick={onProductClick}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
