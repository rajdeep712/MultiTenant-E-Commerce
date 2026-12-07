import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Heart, ShoppingBag, User, Menu, X, ArrowRight } from 'lucide-react';

interface NavbarProps {
  activePage: 'home' | 'shop' | 'details' | 'checkout' | 'orders';
  setActivePage: (page: 'home' | 'shop' | 'details' | 'checkout' | 'orders') => void;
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Home', id: 'home' as const },
    { label: 'Shop All', id: 'shop' as const },
    { label: 'Order Tracking', id: 'orders' as const },
  ];

  return (
    <>
      <header
        id="storefront-header"
        className={`fixed ${announcementVisible ? 'top-[38px]' : 'top-0'} left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#FAFAF8]/95 backdrop-blur-md border-b border-[#ECE8E3] py-4 shadow-[0_2px_20px_rgba(0,0,0,0.02)]'
            : 'bg-transparent py-6'
        }`}
      >
        <div id="navbar-inner" className="max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between">
          
          {/* Mobile Menu Icon */}
          <button
            id="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(true)}
            className="md:hidden p-2 text-[#0B0805] hover:opacity-70 transition-opacity"
            aria-label="Open mobile menu"
          >
            <Menu className="w-5 h-5 stroke-[1.2]" />
          </button>

          {/* Logo */}
          <div
            id="navbar-logo"
            onClick={() => setActivePage('home')}
            className="cursor-pointer flex items-center space-x-2 select-none"
          >
            {logo ? (
              <img src={logo} alt="Store" className="h-8 w-auto" />
            ) : null}
            {storeName ? (
              <span className="text-lg font-bold tracking-[0.2em] transition-all duration-300 font-['Space_Grotesk'] text-teal-700">
                {storeName}
              </span>
            ) : logo ? null : (
              <span className="text-lg font-bold tracking-[0.2em] transition-all duration-300 font-['Space_Grotesk'] text-teal-700">
                AETHER
              </span>
            )}
          </div>

          {/* Desktop Navigation Links */}
          <nav id="desktop-nav" className="hidden md:flex items-center space-x-12">
            {navLinks.map((link) => {
              const isActive = activePage === link.id;
              return (
                <button
                  key={link.id}
                  id={`nav-link-${link.id}`}
                  onClick={() => setActivePage(link.id)}
                  className="relative py-2 text-xs uppercase tracking-[0.15em] font-medium text-[#0B0805] transition-opacity hover:opacity-85"
                >
                  {link.label}
                  {isActive && (
                    <motion.div
                      id={`nav-underline-${link.id}`}
                      layoutId="activeNavUnderline"
                      className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-teal-700"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Interactive Icons */}
          <div id="navbar-actions" className="flex items-center space-x-4 md:space-x-6">
            <button
              id="navbar-search-btn"
              onClick={onOpenSearch}
              className="p-2 text-[#0B0805] hover:opacity-70 transition-opacity"
              aria-label="Search Catalog"
            >
              <Search className="w-4.5 h-4.5 stroke-[1.5]" />
            </button>

            <button
              id="navbar-wishlist-btn"
              onClick={onOpenWishlist}
              className="relative p-2 text-[#0B0805] hover:opacity-70 transition-opacity"
              aria-label="View Wishlist"
            >
              <Heart className="w-4.5 h-4.5 stroke-[1.5]" />
              {wishlistCount > 0 && (
                <span
                  id="wishlist-badge"
                  className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-teal-700"
                />
              )}
            </button>

            <button
              id="navbar-cart-btn"
              onClick={onOpenCart}
              className="relative p-2 text-[#0B0805] hover:opacity-70 transition-opacity flex items-center"
              aria-label="Open shopping cart"
            >
              <ShoppingBag className="w-4.5 h-4.5 stroke-[1.5]" />
              {cartCount > 0 && (
                <span
                  id="cart-badge"
                  className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 rounded-full text-[9px] text-white flex items-center justify-center font-bold font-mono bg-teal-700"
                >
                  {cartCount}
                </span>
              )}
            </button>

            <button
              id="navbar-profile-btn"
              onClick={() => setActivePage('orders')}
              className="hidden sm:block p-2 text-[#0B0805] hover:opacity-70 transition-opacity"
              aria-label="Merchant or Customer Orders Dashboard"
            >
              <User className="w-4.5 h-4.5 stroke-[1.5]" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              id="mobile-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#0B0805] z-50 md:hidden"
            />

            {/* Content panel */}
            <motion.div
              id="mobile-drawer-panel"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', ease: 'easeOut', duration: 0.4 }}
              className="fixed inset-y-0 left-0 w-[85%] max-w-[340px] bg-[#FAFAF8] z-50 p-8 shadow-2xl flex flex-col md:hidden border-r border-[#ECE8E3]"
            >
              <div id="mobile-drawer-header" className="flex items-center justify-between mb-12">
                <div className="flex items-center space-x-2">
                  {logo ? (
                    <img src={logo} alt="Store" className="h-8 w-auto" />
                  ) : null}
                  {storeName ? (
                    <span className="text-base font-bold tracking-[0.2em] font-['Space_Grotesk'] text-teal-700">
                      {storeName}
                    </span>
                  ) : logo ? null : (
                    <span className="text-base font-bold tracking-[0.2em] font-['Space_Grotesk'] text-teal-700">
                      AETHER
                    </span>
                  )}
                </div>
                <button
                  id="mobile-drawer-close"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 text-[#0B0805]"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5 stroke-[1.5]" />
                </button>
              </div>

              {/* Navigation links */}
              <nav id="mobile-drawer-nav" className="flex flex-col space-y-6">
                {navLinks.map((link) => (
                  <button
                    key={link.id}
                    id={`mobile-nav-link-${link.id}`}
                    onClick={() => {
                      setActivePage(link.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`text-sm tracking-[0.2em] uppercase font-medium flex items-center justify-between ${
                      activePage === link.id ? 'text-[#0B0805]' : 'text-[#60564C]'
                    }`}
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-4 h-4 stroke-[1.2]" />
                  </button>
                ))}
              </nav>

              <hr className="my-8 border-[#ECE8E3]" />

              {/* Extra controls inside mobile menu */}
              <div id="mobile-drawer-extra" className="flex flex-col space-y-4">
                <button
                  id="mobile-profile-btn"
                  onClick={() => {
                    setActivePage('orders');
                    setIsMobileMenuOpen(false);
                  }}
                  className="text-xs tracking-[0.15em] uppercase font-medium text-[#60564C] flex items-center space-x-3"
                >
                  <User className="w-4 h-4 stroke-[1.2]" />
                  <span>Your Dashboard</span>
                </button>
                <button
                  id="mobile-wishlist-btn"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenWishlist();
                  }}
                  className="text-xs tracking-[0.15em] uppercase font-medium text-[#60564C] flex items-center space-x-3"
                >
                  <Heart className="w-4 h-4 stroke-[1.2]" />
                  <span>Wishlist ({wishlistCount})</span>
                </button>
              </div>

              {/* Footer inside mobile menu */}
              <div id="mobile-drawer-footer" className="mt-auto pt-8">
                <span className="text-[11px] uppercase tracking-wider text-[#60564C]/60 block mb-2">
                  Marketly Merchant Theme
                </span>
                <p className="text-[10px] text-[#60564C]/40 leading-relaxed font-sans">
                  Powered by AETHER Theme. Built for high-volume boutiques.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
