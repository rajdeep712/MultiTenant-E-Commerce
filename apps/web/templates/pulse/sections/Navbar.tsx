'use client';

import React, { useState, useEffect } from 'react';
import { Search, Heart, ShoppingBag, User, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface NavbarProps {
  activePage: string;
  setActivePage: (page: string) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  announcementVisible?: boolean;
  logo?: string | null;
  storeName?: string | null;
}

export default function Navbar({
  activePage,
  setActivePage,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenWishlist,
  onOpenSearch,
  announcementVisible = true,
  logo,
  storeName,
}: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', page: 'home' },
    { name: 'Shop', page: 'shop' },
  ];

  const handleNavigate = (page: string) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          announcementVisible ? '' : ''
        } ${
          isScrolled ? 'bg-white/80 backdrop-blur-md shadow-sm py-3' : 'bg-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <button onClick={() => handleNavigate('home')} className="flex items-center gap-2">
              {logo ? (
                <img src={logo} alt="Store" className="h-8 w-auto" />
              ) : null}
              {storeName ? (
                <span className="text-2xl font-bold tracking-tighter text-gray-900">{storeName}</span>
              ) : logo ? null : (
                <span className="text-2xl font-bold tracking-tighter text-gray-900">PULSE<span className="text-blue-600">.</span></span>
              )}
            </button>

            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <button
                  key={link.name}
                  onClick={() => handleNavigate(link.page)}
                  className={`text-sm font-medium transition-colors ${
                    activePage === link.page ? 'text-blue-600' : 'text-gray-700 hover:text-blue-600'
                  }`}
                >
                  {link.name}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-2 sm:gap-4">
              <button onClick={onOpenSearch} className="p-2 hover:bg-gray-100 rounded-full transition-colors hidden sm:block text-gray-700">
                <Search className="w-5 h-5" />
              </button>

              <button onClick={onOpenWishlist} className="p-2 hover:bg-gray-100 rounded-full transition-colors relative hidden sm:block text-gray-700">
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                )}
              </button>

              <button
                onClick={onOpenCart}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors relative text-gray-700"
              >
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-sm">
                    {cartCount}
                  </span>
                )}
              </button>

              <button onClick={() => handleNavigate('orders')} className="p-2 hover:bg-gray-100 rounded-full transition-colors hidden sm:block text-gray-700">
                <User className="w-5 h-5" />
              </button>

              <button
                className="p-2 hover:bg-gray-100 rounded-full transition-colors md:hidden text-gray-700"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 md:hidden"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-4/5 max-w-sm bg-white border-l z-50 p-6 shadow-xl flex flex-col md:hidden"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-2">
                  {logo ? (
                    <img src={logo} alt="Store" className="h-8 w-auto" />
                  ) : null}
                  {storeName ? (
                    <span className="text-2xl font-bold tracking-tighter text-gray-900">{storeName}</span>
                  ) : logo ? null : (
                    <span className="text-2xl font-bold tracking-tighter text-gray-900">PULSE<span className="text-blue-600">.</span></span>
                  )}
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-col gap-4">
                {navLinks.map((link) => (
                  <button
                    key={link.name}
                    onClick={() => handleNavigate(link.page)}
                    className="text-lg font-medium py-2 border-b border-gray-200/50 text-left text-gray-700 hover:text-blue-600"
                  >
                    {link.name}
                  </button>
                ))}
              </div>

              <div className="mt-auto grid grid-cols-2 gap-4">
                <button onClick={() => handleNavigate('orders')} className="flex items-center justify-center gap-2 py-3 bg-gray-100 rounded-xl font-medium text-gray-700">
                  <User className="w-4 h-4" /> Account
                </button>
                <button onClick={onOpenSearch} className="flex items-center justify-center gap-2 py-3 bg-gray-100 rounded-xl font-medium text-gray-700">
                  <Search className="w-4 h-4" /> Search
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
