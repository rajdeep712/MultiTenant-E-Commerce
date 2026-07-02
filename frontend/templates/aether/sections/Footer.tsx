import { Mail, Instagram, Twitter, Compass } from 'lucide-react';

interface FooterProps {
  setActivePage: (page: 'home' | 'shop' | 'details' | 'checkout' | 'orders') => void;
  logo?: string | null;
}

export default function Footer({ setActivePage, logo }: FooterProps) {
  return (
    <footer id="storefront-footer" className="bg-[#0B0805] text-white pt-24 pb-12 select-none border-t border-[#ECE8E3]/10">
      <div id="footer-inner" className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-16 pb-16 border-b border-[#ECE8E3]/10">
        
        {/* Column 1: Brand & Bio */}
        <div id="footer-col-brand" className="col-span-1 lg:col-span-4 space-y-6 text-left">
          {logo ? (
            <img src={logo} alt="Store" className="h-10 w-auto" />
          ) : (
            <span className="text-xl font-bold tracking-[0.25em] font-['Space_Grotesk'] block">
              AETHER
            </span>
          )}
          <p className="text-xs text-white/50 leading-relaxed font-sans max-w-sm">
            Aether is a premium boutique design storefront, optimized for the Marketly e-commerce multitenancy system. Hand-crafted in Scandinavia to embody absolute structural restraint and material honesty.
          </p>
          
          {/* Social Icons */}
          <div id="footer-socials" className="flex items-center space-x-4 pt-2">
            <a
              id="social-instagram"
              href="#instagram"
              className="p-2.5 rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/15 transition-all duration-300"
              aria-label="Instagram Profile"
            >
              <Instagram className="w-3.5 h-3.5" />
            </a>
            <a
              id="social-twitter"
              href="#twitter"
              className="p-2.5 rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/15 transition-all duration-300"
              aria-label="Twitter Feed"
            >
              <Twitter className="w-3.5 h-3.5" />
            </a>
            <a
              id="social-coordinates"
              href="#maps"
              className="p-2.5 rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/15 transition-all duration-300"
              aria-label="Atelier Coordinates"
            >
              <Compass className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Column 2: Navigation shortcuts */}
        <div id="footer-col-nav" className="col-span-1 lg:col-span-2 space-y-6 text-left">
          <h4 className="text-[10px] tracking-[0.2em] font-semibold uppercase text-white/40">
            Explorer
          </h4>
          <ul className="space-y-4 text-xs font-sans text-white/60">
            <li>
              <button
                onClick={() => setActivePage('home')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Home Portfolio
              </button>
            </li>
            <li>
              <button
                onClick={() => setActivePage('shop')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Catalog Shop
              </button>
            </li>
            <li>
              <button
                onClick={() => setActivePage('orders')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Order Tracker
              </button>
            </li>
          </ul>
        </div>

        {/* Column 3: Category Links */}
        <div id="footer-col-categories" className="col-span-1 lg:col-span-3 space-y-6 text-left">
          <h4 className="text-[10px] tracking-[0.2em] font-semibold uppercase text-white/40">
            Series Categories
          </h4>
          <ul className="space-y-4 text-xs font-sans text-white/60">
            <li>
              <button
                onClick={() => setActivePage('shop')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Minimalist Fashion
              </button>
            </li>
            <li>
              <button
                onClick={() => setActivePage('shop')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Exposed Electronics
              </button>
            </li>
            <li>
              <button
                onClick={() => setActivePage('shop')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Slow-Dried Furniture
              </button>
            </li>
            <li>
              <button
                onClick={() => setActivePage('shop')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Botanical Skincare
              </button>
            </li>
          </ul>
        </div>

        {/* Column 4: Newsletter Micro-Block */}
        <div id="footer-col-newsletter" className="col-span-1 lg:col-span-3 space-y-6 text-left">
          <h4 className="text-[10px] tracking-[0.2em] font-semibold uppercase text-white/40">
            Direct Inquiries
          </h4>
          <div className="space-y-4">
            <p className="text-xs text-white/50 leading-relaxed font-sans">
              Have questions regarding physical showroom viewing or customized sizing queries? Reach our team directly.
            </p>
            <a
              id="footer-email-link"
              href="mailto:concierge@marketly-aether.com"
              className="inline-flex items-center space-x-2 text-xs font-semibold text-white hover:opacity-80 transition-all font-sans"
            >
              <Mail className="w-3.5 h-3.5 text-white/60" />
              <span>concierge@marketly-aether.com</span>
            </a>
          </div>
        </div>

      </div>

      {/* Footer Bottom copyright notes */}
      <div id="footer-bottom" className="max-w-7xl mx-auto px-6 md:px-12 pt-12 flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0 text-[10px] text-white/40 font-sans">
        <span>
          © {new Date().getFullYear()} Marketly Multitenant Systems Inc. All rights reserved.
        </span>
        <div id="footer-bottom-links" className="flex space-x-6">
          <a href="#terms" className="hover:text-white transition-colors">Terms of Use</a>
          <a href="#privacy" className="hover:text-white transition-colors">Privacy Charter</a>
          <a href="#cookies" className="hover:text-white transition-colors">Cookie Balance</a>
        </div>
      </div>
    </footer>
  );
}
