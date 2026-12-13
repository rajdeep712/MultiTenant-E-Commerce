'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Heart, X, ShoppingBag, Eye, ArrowRight } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { Product, CartItem, Order } from '../types';
import { PRESETS } from '../data';

import AnnouncementBar from '../sections/AnnouncementBar';
import Navbar from '../sections/Navbar';
import Hero from '../sections/Hero';
import FeaturedCategories from '../sections/FeaturedCategories';
import CollectionBanner from '../sections/CollectionBanner';
import FeaturedProducts from '../sections/FeaturedProducts';
import BrandStory from '../sections/BrandStory';
import FeatureGrid from '../sections/FeatureGrid';
import Testimonials from '../sections/Testimonials';
import FAQ from '../sections/FAQ';
import Contact from '../sections/Contact';
import Newsletter from '../sections/Newsletter';
import Footer from '../sections/Footer';

import ProductsPage from './ProductsPage';
import ProductDetailsView from './ProductDetailsView';
import CartDrawer from '../sections/CartDrawer';
import CheckoutPage from './CheckoutPage';
import OrdersDashboard from './OrdersDashboard';

export default function Home() {
  const [activePage, setActivePage] = useState<'home' | 'shop' | 'details' | 'checkout' | 'orders'>('home');
  
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [announcementSettled, setAnnouncementSettled] = useState(true);
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string | null>(null);
  
  const [orders, setOrders] = useState<Order[]>([]);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const activePreset = PRESETS.fashion;
  const { products, categories, heroImage, heroTagline, heroHeading, heroDescription, bannerImage, bannerHeading, bannerText, brandStoryText, storyImage } = activePreset;

  useEffect(() => {
    const presetProduct = PRESETS.fashion.products[0];
    const initialOrder: Order = {
      id: 'MKT-472901',
      date: 'June 15, 2026',
      total: presetProduct.price + 8,
      items: [
        {
          id: presetProduct.id + '-default',
          product: presetProduct,
          quantity: 1,
          selectedVariants: presetProduct.variants.reduce((acc, v) => ({ ...acc, [v.name]: v.options[0] }), {}),
        },
      ],
      status: 'Delivered',
      trackingNumber: 'ÆTH-59281903-DK',
      shippingAddress: {
        fullName: 'Liam Miller',
        email: 'liam.miller@example.com',
        addressLine: 'Rådhuspladsen 4',
        city: 'Copenhagen',
        postalCode: '1550',
        country: 'Denmark',
      },
      timeline: [
        { status: 'Order Placed', date: 'June 15, 2026', description: 'Order verified.', completed: true },
        { status: 'Quality Assured', date: 'June 15, 2026', description: 'Atelier visual audit approved.', completed: true },
        { status: 'Dispatched', date: 'June 16, 2026', description: 'Transit carrier registered.', completed: true },
        { status: 'Delivered', date: 'June 18, 2026', description: 'Delivered to mailbox coordinates.', completed: true },
      ],
    };

    setOrders([initialOrder]);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage, selectedProduct]);

  const handleAddToCart = (product: Product, quantity: number = 1, variants: Record<string, string> = {}) => {
    const variantsKey = Object.values(variants).join('-');
    const cartItemId = `${product.id}-${variantsKey || 'default'}`;

    const existingIndex = cart.findIndex((item) => item.id === cartItemId);
    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += quantity;
      setCart(updated);
    } else {
      setCart([...cart, { id: cartItemId, product, quantity, selectedVariants: variants }]);
    }
    setIsCartOpen(true);
  };

  const handleUpdateCartQty = (id: string, newQty: number) => {
    setCart(cart.map((item) => (item.id === id ? { ...item, quantity: newQty } : item)));
  };

  const handleRemoveCartItem = (id: string) => {
    setCart(cart.filter((item) => item.id !== id));
  };

  const handleToggleWishlist = (product: Product, event: React.MouseEvent) => {
    event.stopPropagation();
    const exists = wishlist.some((item) => item.id === product.id);
    if (exists) {
      setWishlist(wishlist.filter((item) => item.id !== product.id));
    } else {
      setWishlist([...wishlist, product]);
    }
  };

  const searchedProducts = products.filter((p) =>
    p.name.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(globalSearchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#0B0805] relative antialiased flex flex-col justify-between overflow-x-hidden">
      
      <AnnouncementBar
        visible={showAnnouncement}
        onClose={() => {
          setShowAnnouncement(false);
          setTimeout(() => setAnnouncementSettled(false), 350);
        }}
      />

      <Navbar
        activePage={activePage}
        setActivePage={(page) => {
          setActivePage(page);
          setSelectedProduct(null);
        }}
        cartCount={cart.reduce((acc, i) => acc + i.quantity, 0)}
        wishlistCount={wishlist.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        announcementVisible={announcementSettled}
      />

      <div id="main-content-flow" className="flex-grow">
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
                onSecondaryCtaClick={() => {
                  const el = document.getElementById('brand-story-section');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
              <FeaturedCategories
                onSelectCategory={(catName) => {
                  setActiveCategoryFilter(catName);
                  setActivePage('shop');
                }}
                cat1Name={categories[0]?.name}
                cat1Desc={categories[0]?.description}
                cat1Image={categories[0]?.image}
                cat2Name={categories[1]?.name}
                cat2Desc={categories[1]?.description}
                cat2Image={categories[1]?.image}
                cat3Name={categories[2]?.name}
                cat3Desc={categories[2]?.description}
                cat3Image={categories[2]?.image}
              />
              <CollectionBanner
                bannerImage={bannerImage}
                bannerHeading={bannerHeading}
                bannerText={bannerText}
                onCtaClick={() => setActivePage('shop')}
              />
              <FeaturedProducts
                products={products.slice(0, 4)}
                onProductClick={(p) => {
                  setSelectedProduct(p);
                  setActivePage('details');
                }}
                onAddToCart={(p, e) => {
                  e.stopPropagation();
                  handleAddToCart(p, 1, p.variants.reduce((acc, v) => ({ ...acc, [v.name]: v.options[0] }), {}));
                }}
                onToggleWishlist={handleToggleWishlist}
                wishlistIds={wishlist.map((w) => w.id)}
              />
              <BrandStory
                brandStoryText={brandStoryText}
                storyImage={storyImage}
              />
              <FeatureGrid />
              <Testimonials />
              <FAQ />
              <Contact />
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
                onProductClick={(p) => {
                  setSelectedProduct(p);
                  setActivePage('details');
                }}
                onAddToCart={(p, e) => {
                  e.stopPropagation();
                  handleAddToCart(p, 1, p.variants.reduce((acc, v) => ({ ...acc, [v.name]: v.options[0] }), {}));
                }}
                onToggleWishlist={handleToggleWishlist}
                wishlistIds={wishlist.map((w) => w.id)}
                selectedCategoryFilter={activeCategoryFilter}
                onClearCategoryFilter={() => setActiveCategoryFilter(null)}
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
                onBack={() => {
                  setActivePage('shop');
                  setSelectedProduct(null);
                }}
                onAddToCart={handleAddToCart}
                onToggleWishlist={handleToggleWishlist}
                wishlistIds={wishlist.map((w) => w.id)}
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
                    handleAddToCart(item.product, item.quantity, item.selectedVariants);
                  });
                  setIsCartOpen(true);
                }}
                onNavigateToShop={() => setActivePage('shop')}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      <Footer setActivePage={(p) => {
        setActivePage(p);
        setSelectedProduct(null);
      }} />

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
        suggestedProducts={products.filter((p) => !cart.some((item) => item.product.id === p.id))}
        onAddSuggested={(p) => {
          handleAddToCart(p, 1, p.variants.reduce((acc, v) => ({ ...acc, [v.name]: v.options[0] }), {}));
        }}
      />

      <AnimatePresence>
        {isWishlistOpen && (
          <>
            <motion.div
              id="wishlist-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsWishlistOpen(false)}
              className="fixed inset-0 bg-[#0B0805] z-50 cursor-pointer"
            />

            <motion.div
              id="wishlist-drawer-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.35 }}
              className="fixed inset-y-0 right-0 w-full sm:max-w-md bg-[#FAFAF8] z-50 p-6 flex flex-col justify-between shadow-2xl text-left border-l border-[#ECE8E3]"
            >
              <div className="space-y-6 flex-1 overflow-y-auto">
                <div className="flex items-center justify-between pb-4 border-b border-[#ECE8E3]">
                  <div className="flex items-center space-x-2">
                    <Heart className="w-5 h-5 text-red-500 fill-red-500" />
                    <h3 className="text-base font-bold text-[#0B0805] tracking-tight">Your Wishlist ({wishlist.length})</h3>
                  </div>
                  <button onClick={() => setIsWishlistOpen(false)} className="p-1">
                    <X className="w-5 h-5 text-[#60564C]" />
                  </button>
                </div>

                {wishlist.length === 0 ? (
                  <div className="py-16 text-center text-xs text-[#60564C]">
                    No favorited works yet. Tap the heart badge on cards to remember them.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {wishlist.map((item) => (
                      <div
                        key={item.id}
                        id={`wishlist-item-${item.id}`}
                        className="flex items-center justify-between p-3.5 rounded-[16px] bg-white border border-[#ECE8E3]/60 shadow-[0_2px_15px_rgba(0,0,0,0.01)] hover:border-[#0B0805]/30 transition-colors"
                      >
                        <div className="flex items-center space-x-3 text-left">
                          <img src={item.image} alt={item.name} className="w-10 h-12 object-cover rounded-[8px]" />
                          <div>
                            <h4 className="text-xs font-semibold text-[#0B0805] line-clamp-1">{item.name}</h4>
                            <span className="text-[10px] font-mono font-bold text-[#60564C]">{formatINR(item.price)}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <button
                            id={`wishlist-view-btn-${item.id}`}
                            onClick={() => {
                              setSelectedProduct(item);
                              setActivePage('details');
                              setIsWishlistOpen(false);
                            }}
                            className="p-2.5 rounded-full bg-[#FAFAF8] border border-[#ECE8E3] hover:border-[#0B0805] text-[#0B0805] transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            id={`wishlist-add-btn-${item.id}`}
                            onClick={() => {
                              handleAddToCart(item, 1, item.variants.reduce((acc, v) => ({ ...acc, [v.name]: v.options[0] }), {}));
                              setWishlist(wishlist.filter((w) => w.id !== item.id));
                            }}
                            className="p-2.5 rounded-full text-white bg-teal-700 hover:bg-teal-800 transition-colors"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-6 border-t border-[#ECE8E3]">
                <button
                  onClick={() => setIsWishlistOpen(false)}
                  className="w-full py-4 bg-white border border-[#ECE8E3] rounded-[14px] text-xs font-semibold uppercase tracking-widest text-[#0B0805]"
                >
                  Continue Browsing
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            id="global-search-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#FAFAF8]/95 backdrop-blur-md z-50 p-6 flex flex-col justify-start select-none"
          >
            <div id="search-modal-header" className="max-w-4xl mx-auto w-full flex justify-between items-center py-6">
              <span className="text-[10px] uppercase tracking-[0.25em] font-semibold text-[#60564C]">Global Catalogue Search</span>
              <button
                id="search-modal-dismiss"
                onClick={() => {
                  setIsSearchOpen(false);
                  setGlobalSearchQuery('');
                }}
                className="p-2 rounded-full border border-[#ECE8E3] bg-white text-[#0B0805] hover:border-[#0B0805] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div id="search-modal-body" className="max-w-4xl mx-auto w-full pt-12 space-y-8 flex-grow overflow-y-auto">
              <div className="relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-[#60564C] stroke-[1.5]" />
                <input
                  type="text"
                  required
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder="Type product names or tags (e.g. wool, ear, oak, balm)..."
                  className="w-full pl-16 pr-6 py-6 rounded-[22px] bg-white border border-[#ECE8E3] placeholder-[#60564C]/35 text-lg md:text-xl text-[#0B0805] shadow-lg focus:outline-none focus:border-[#0B0805]"
                  autoFocus
                />
              </div>

              <div id="search-results-register" className="space-y-4 text-left pt-4">
                {globalSearchQuery && (
                  <h4 className="text-[10px] tracking-widest uppercase font-semibold text-[#60564C]">
                    Matching Results ({searchedProducts.length})
                  </h4>
                )}

                {globalSearchQuery && searchedProducts.length === 0 ? (
                  <p className="text-sm text-[#60564C] italic">No items matched your query terms.</p>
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
                        className="flex items-center space-x-4 p-4 rounded-[18px] bg-white border border-[#ECE8E3] hover:border-[#0B0805] cursor-pointer shadow-sm transition-all hover:shadow-md"
                      >
                        <img src={prod.image} alt={prod.name} className="w-12 h-16 object-cover rounded-[10px]" />
                        <div className="text-left flex-grow">
                          <span className="text-[9px] uppercase tracking-wider text-[#60564C]">{prod.category}</span>
                          <h5 className="text-sm font-semibold text-[#0B0805] line-clamp-1">{prod.name}</h5>
                          <span className="text-xs font-bold text-[#0B0805] font-mono">{formatINR(prod.price)}</span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#60564C]" />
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
