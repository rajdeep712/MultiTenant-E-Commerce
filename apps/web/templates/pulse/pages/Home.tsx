'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Heart, X, ShoppingBag, Eye, ArrowRight } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { Product, CartItem, Order } from '../types';
import { PRESETS } from '../data';

import AnnouncementBar from '../sections/AnnouncementBar';
import Navbar from '../sections/Navbar';
import Hero from '../sections/Hero';
import Categories from '../sections/Categories';
import PromoBanner from '../sections/PromoBanner';
import FeaturedProducts from '../sections/FeaturedProducts';
import BentoFeatures from '../sections/BentoFeatures';
import Statistics from '../sections/Statistics';
import Testimonials from '../sections/Testimonials';
import FAQ from '../sections/FAQ';
import Newsletter from '../sections/Newsletter';
import Footer from '../sections/Footer';
import CartDrawer from '../sections/CartDrawer';

import ProductsPage from './ProductsPage';
import ProductDetailsView from './ProductDetailsView';
import CheckoutPage from './CheckoutPage';
import OrdersDashboard from './OrdersDashboard';

export default function Home() {
  const [activePage, setActivePage] = useState<'home' | 'shop' | 'details' | 'checkout' | 'orders'>('home');

  const [showAnnouncement, setShowAnnouncement] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const activePreset = PRESETS.electronics;
  const {
    products, categories, heroImage, heroTagline, heroHeading, heroDescription,
    bannerImage, bannerHeading, bannerText, brandStoryText, storyImage,
  } = activePreset;

  useEffect(() => {
    const presetProduct = products[0];
    const initialOrder: Order = {
      id: 'PLS-472901',
      date: 'June 15, 2026',
      status: 'Delivered',
      items: [
        {
          id: presetProduct.id + '-default',
          productId: presetProduct.id,
          product: presetProduct,
          quantity: 1,
          color: presetProduct.colors?.[0],
          size: presetProduct.sizes?.[0],
        },
      ],
      total: presetProduct.price,
      trackingNumber: 'PLS-59281903-US',
      shippingAddress: {
        fullName: 'Alex Morgan',
        email: 'alex.morgan@example.com',
        addressLine: '123 Main Street',
        city: 'San Francisco',
        postalCode: '94105',
        country: 'United States',
      },
      timeline: [
        { status: 'Order Placed', date: 'June 15, 2026', description: 'Order verified.', completed: true },
        { status: 'Quality Checked', date: 'June 15, 2026', description: 'Quality audit approved.', completed: true },
        { status: 'Dispatched', date: 'June 16, 2026', description: 'Transit carrier registered.', completed: true },
        { status: 'Delivered', date: 'June 18, 2026', description: 'Delivered successfully.', completed: true },
      ],
    };
    setOrders([initialOrder]);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage, selectedProduct]);

  const handleAddToCart = (product: Product, quantity: number = 1, color?: string, size?: string) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.productId === product.id && item.color === color && item.size === size
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }
      return [
        ...prev,
        {
          id: Math.random().toString(36).substr(2, 9),
          productId: product.id,
          product,
          quantity,
          color,
          size,
        },
      ];
    });
    setIsCartOpen(true);
  };

  const handleUpdateCartQty = (id: string, newQty: number) => {
    if (newQty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== id));
    } else {
      setCart((prev) => prev.map((item) => (item.id === id ? { ...item, quantity: newQty } : item)));
    }
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleWishlist = (product: Product, event: React.MouseEvent) => {
    event.stopPropagation();
    setWishlistIds((prev) =>
      prev.includes(product.id) ? prev.filter((id) => id !== product.id) : [...prev, product.id]
    );
  };

  const searchedProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(globalSearchQuery.toLowerCase())
  );

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <div className="min-h-screen bg-white text-gray-900 relative antialiased flex flex-col">
      <AnnouncementBar
        visible={showAnnouncement}
        onClose={() => setShowAnnouncement(false)}
      />

      <Navbar
        activePage={activePage}
        setActivePage={(page) => {
          setActivePage(page as any);
          setSelectedProduct(null);
        }}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      <div className="flex-grow">
        <AnimatePresence mode="wait">
          {activePage === 'home' && !selectedProduct && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Hero
                heroTagline={heroTagline}
                heroHeading={heroHeading}
                heroDescription={heroDescription}
                heroImage={heroImage}
                onCtaClick={() => setActivePage('shop')}
                onSecondaryCtaClick={() => setActivePage('shop')}
              />
              <Categories
                onSelectCategory={(cat) => {
                  setActivePage('shop');
                }}
              />
              <PromoBanner
                bannerImage={bannerImage}
                bannerHeading={bannerHeading}
                bannerText={bannerText}
                onCtaClick={() => setActivePage('shop')}
              />
              <FeaturedProducts
                products={products.slice(0, 4)}
                wishlistIds={wishlistIds}
                onProductClick={(p) => {
                  setSelectedProduct(p);
                  setActivePage('details');
                }}
                onAddToCart={(p, e) => {
                  e.stopPropagation();
                  handleAddToCart(p, 1, p.colors?.[0], p.sizes?.[0]);
                }}
                onToggleWishlist={handleToggleWishlist}
                onViewAll={() => setActivePage('shop')}
              />
              <BentoFeatures />
              <Statistics />
              <Testimonials rev1Text="The quality exceeded my expectations. Incredibly soft and fits perfectly." rev1Name="Sarah M." rev2Text="I have been searching for this product everywhere. Exactly what I wanted." rev2Name="James K." rev3Text="Beautiful design and amazing quality. Shipping was faster than expected!" rev3Name="Priya L." />
              <FAQ faq1Q="How long does shipping take?" faq1A="Standard shipping typically takes 3-5 business days. We also offer express shipping and next-day delivery options." faq2Q="What is your return policy?" faq2A="We offer a 30-day hassle-free return policy. If you are not completely satisfied, you can return it within 30 days for a full refund." faq3Q="Do you ship internationally?" faq3A="Yes, we ship to over 50 countries worldwide. International shipping rates vary depending on the destination." faq4Q="What payment methods do you accept?" faq4A="We accept all major credit cards, PayPal, Apple Pay, and Google Pay." />
              <Newsletter />
            </motion.div>
          )}

          {activePage === 'shop' && !selectedProduct && (
            <motion.div
              key="shop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <ProductsPage
                products={products}
                wishlistIds={wishlistIds}
                onProductClick={(p) => {
                  setSelectedProduct(p);
                  setActivePage('details');
                }}
                onAddToCart={(p, e) => {
                  e.stopPropagation();
                  handleAddToCart(p, 1, p.colors?.[0], p.sizes?.[0]);
                }}
                onToggleWishlist={handleToggleWishlist}
              />
            </motion.div>
          )}

          {activePage === 'details' && selectedProduct && (
            <motion.div
              key="details"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <ProductDetailsView
                product={selectedProduct}
                relatedProducts={products.filter((p) => p.id !== selectedProduct.id)}
                wishlistIds={wishlistIds}
                onBack={() => {
                  setActivePage('shop');
                  setSelectedProduct(null);
                }}
                onAddToCart={(product, qty, color, size) => {
                  handleAddToCart(product, qty, color, size);
                }}
                onToggleWishlist={handleToggleWishlist}
                onProductClick={(p) => setSelectedProduct(p)}
              />
            </motion.div>
          )}

          {activePage === 'checkout' && (
            <motion.div
              key="checkout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <CheckoutPage
                cartItems={cart}
                onOrderPlaced={(newOrder) => {
                  setOrders([newOrder, ...orders]);
                  setCart([]);
                }}
                onBack={() => setActivePage('home')}
              />
            </motion.div>
          )}

          {activePage === 'orders' && (
            <motion.div
              key="orders"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <OrdersDashboard
                orders={orders}
                onReorder={(orderToReorder) => {
                  orderToReorder.items.forEach((item) => {
                    handleAddToCart(item.product, item.quantity, item.color, item.size);
                  });
                  setIsCartOpen(true);
                }}
                onNavigateToShop={() => setActivePage('shop')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Footer
        setActivePage={(p) => {
          setActivePage(p as any);
          setSelectedProduct(null);
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cart}
        onUpdateQuantity={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={() => {
          setIsCartOpen(false);
          setActivePage('checkout');
        }}
      />

      {/* Wishlist Drawer */}
      <AnimatePresence>
        {isWishlistOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsWishlistOpen(false)}
              className="fixed inset-0 bg-black z-50 cursor-pointer"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.35 }}
              className="fixed inset-y-0 right-0 w-full sm:max-w-md bg-white z-50 p-6 flex flex-col shadow-xl border-l border-gray-200"
            >
              <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-500 fill-red-500" />
                  <h3 className="text-base font-bold text-gray-900">Wishlist ({wishlistIds.length})</h3>
                </div>
                <button onClick={() => setIsWishlistOpen(false)} className="p-1">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-6 space-y-4">
                {wishlistIds.length === 0 ? (
                  <div className="py-16 text-center text-sm text-gray-500">
                    No favorited items yet. Tap the heart badge on cards to save them.
                  </div>
                ) : (
                  products
                    .filter((p) => wishlistIds.includes(p.id))
                    .map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-3.5 rounded-[16px] bg-gray-50 border border-gray-200/60 hover:border-gray-300 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <img src={item.image} alt={item.name} className="w-10 h-12 object-cover rounded-[8px]" />
                          <div>
                            <h4 className="text-xs font-semibold text-gray-900 line-clamp-1">{item.name}</h4>
                            <span className="text-[10px] font-bold text-gray-500">{formatINR(item.price)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedProduct(item);
                              setActivePage('details');
                              setIsWishlistOpen(false);
                            }}
                            className="p-2.5 rounded-full bg-white border border-gray-200 hover:border-gray-900 text-gray-700 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              handleAddToCart(item, 1, item.colors?.[0], item.sizes?.[0]);
                              setWishlistIds((prev) => prev.filter((id) => id !== item.id));
                            }}
                            className="p-2.5 rounded-full text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>

              <div className="pt-6 border-t border-gray-200">
                <button
                  onClick={() => setIsWishlistOpen(false)}
                  className="w-full py-4 bg-white border border-gray-200 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Continue Browsing
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Search Modal */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white/95 backdrop-blur-md z-50 p-6 flex flex-col justify-start select-none"
          >
            <div className="max-w-4xl mx-auto w-full flex justify-between items-center py-6">
              <span className="text-[10px] uppercase tracking-[0.25em] font-semibold text-gray-500">Search Products</span>
              <button
                onClick={() => {
                  setIsSearchOpen(false);
                  setGlobalSearchQuery('');
                }}
                className="p-2 rounded-full border border-gray-200 bg-white text-gray-700 hover:border-gray-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-w-4xl mx-auto w-full pt-12 space-y-8 flex-grow overflow-y-auto">
              <div className="relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-500 stroke-[1.5]" />
                <input
                  type="text"
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder="Type product names or categories..."
                  className="w-full pl-16 pr-6 py-6 rounded-[22px] bg-white border border-gray-200 placeholder-gray-400 text-lg md:text-xl text-gray-900 shadow-lg focus:outline-none focus:border-gray-900"
                  autoFocus
                />
              </div>

              <div className="space-y-4 text-left pt-4">
                {globalSearchQuery && (
                  <h4 className="text-[10px] tracking-widest uppercase font-semibold text-gray-500">
                    Matching Results ({searchedProducts.length})
                  </h4>
                )}

                {globalSearchQuery && searchedProducts.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">No items matched your query.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {searchedProducts.slice(0, 6).map((prod) => (
                      <div
                        key={prod.id}
                        onClick={() => {
                          setSelectedProduct(prod);
                          setActivePage('details');
                          setIsSearchOpen(false);
                          setGlobalSearchQuery('');
                        }}
                        className="flex items-center space-x-4 p-4 rounded-[18px] bg-white border border-gray-200 hover:border-gray-900 cursor-pointer shadow-sm transition-all hover:shadow-md"
                      >
                        <img src={prod.image} alt={prod.name} className="w-12 h-16 object-cover rounded-[10px]" />
                        <div className="flex-grow">
                          <span className="text-[9px] uppercase tracking-wider text-gray-500">{prod.category}</span>
                          <h5 className="text-sm font-semibold text-gray-900 line-clamp-1">{prod.name}</h5>
                          <span className="text-xs font-bold text-gray-900">{formatINR(prod.price)}</span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-500" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
