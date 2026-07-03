'use client';

import React from 'react';
import { Instagram, Twitter, Facebook, Youtube } from 'lucide-react';

interface FooterProps {
  setActivePage: (page: string) => void;
  logo?: string | null;
}

export default function Footer({ setActivePage, logo }: FooterProps) {
  return (
    <footer className="bg-white border-t border-gray-200 mt-20 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[1px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          <div className="space-y-6">
            <button onClick={() => setActivePage('home')} className="flex items-center">
              {logo ? (
                <img src={logo} alt="Store" className="h-10 w-auto" />
              ) : (
                <span className="text-3xl font-bold tracking-tighter text-gray-900">PULSE<span className="text-blue-600">.</span></span>
              )}
            </button>
            <p className="text-gray-500 max-w-xs text-sm leading-relaxed">
              The future of shopping is here. Experience premium products with lightning-fast delivery and unparalleled customer service.
            </p>
            <div className="flex items-center gap-4 text-gray-500">
              <a href="#" className="hover:text-blue-600 transition-colors p-2 bg-gray-100 rounded-full"><Instagram className="w-4 h-4" /></a>
              <a href="#" className="hover:text-blue-600 transition-colors p-2 bg-gray-100 rounded-full"><Twitter className="w-4 h-4" /></a>
              <a href="#" className="hover:text-blue-600 transition-colors p-2 bg-gray-100 rounded-full"><Facebook className="w-4 h-4" /></a>
              <a href="#" className="hover:text-blue-600 transition-colors p-2 bg-gray-100 rounded-full"><Youtube className="w-4 h-4" /></a>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-lg mb-6 text-gray-900">Shop</h4>
            <ul className="space-y-3 text-sm text-gray-500">
              <li><button onClick={() => setActivePage('shop')} className="hover:text-blue-600 transition-colors">All Products</button></li>
              <li><button onClick={() => setActivePage('shop')} className="hover:text-blue-600 transition-colors">Electronics</button></li>
              <li><button onClick={() => setActivePage('shop')} className="hover:text-blue-600 transition-colors">Fashion</button></li>
              <li><button onClick={() => setActivePage('shop')} className="hover:text-blue-600 transition-colors">Home & Living</button></li>
              <li><button onClick={() => setActivePage('shop')} className="hover:text-blue-600 transition-colors text-blue-600 font-medium">Sale Offers</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-lg mb-6 text-gray-900">Help & Support</h4>
            <ul className="space-y-3 text-sm text-gray-500">
              <li><button onClick={() => setActivePage('home')} className="hover:text-blue-600 transition-colors">FAQ</button></li>
              <li><button onClick={() => setActivePage('home')} className="hover:text-blue-600 transition-colors">Shipping & Returns</button></li>
              <li><button onClick={() => setActivePage('orders')} className="hover:text-blue-600 transition-colors">Track Order</button></li>
              <li><a href="mailto:support@pulsestore.com" className="hover:text-blue-600 transition-colors">Contact Us</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-lg mb-6 text-gray-900">Contact</h4>
            <ul className="space-y-4 text-sm text-gray-500">
              <li className="flex flex-col gap-1">
                <span className="font-medium text-gray-900">Email</span>
                <a href="mailto:support@pulsestore.com" className="hover:text-blue-600 transition-colors">support@pulsestore.com</a>
              </li>
              <li className="flex flex-col gap-1">
                <span className="font-medium text-gray-900">Phone</span>
                <a href="tel:+18001234567" className="hover:text-blue-600 transition-colors">+1 (800) 123-4567</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-gray-200 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-sm text-gray-500">
            &copy; {new Date().getFullYear()} PULSE Commerce. All rights reserved.
          </p>

          <div className="flex items-center gap-3 text-gray-500">
            <div className="w-10 h-6 bg-gray-100 rounded flex items-center justify-center text-[10px] font-bold">Visa</div>
            <div className="w-10 h-6 bg-gray-100 rounded flex items-center justify-center text-[10px] font-bold">MC</div>
            <div className="w-10 h-6 bg-gray-100 rounded flex items-center justify-center text-[10px] font-bold">PP</div>
            <div className="w-10 h-6 bg-gray-100 rounded flex items-center justify-center text-[10px] font-bold">AP</div>
            <div className="w-10 h-6 bg-gray-100 rounded flex items-center justify-center text-[10px] font-bold">GP</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
