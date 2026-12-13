import {
  Mail,
  Instagram,
  Twitter,
  Facebook,
  Youtube,
} from 'lucide-react';
import {
  DEFAULT_AETHER_CATEGORY_LINKS,
  DEFAULT_AETHER_EXPLORER_LINKS,
  DEFAULT_AETHER_LEGAL_LINKS,
  DEFAULT_AETHER_SOCIAL_LINKS,
  isExternalFooterUrl,
  normalizeFooterLinks,
  normalizeSocialLinks,
  type FooterLink,
  type FooterSocialPlatform,
} from '@/lib/footer-links';

interface FooterProps {
  setActivePage: (page: 'home' | 'shop' | 'details' | 'checkout' | 'orders') => void;
  logo?: string | null;
  description?: string;
  email?: string;
  copyright?: string;
  explorerLinks?: unknown;
  categoryLinks?: unknown;
  legalLinks?: unknown;
  socialLinks?: unknown;
}

const SOCIAL_ICONS: Record<
  FooterSocialPlatform,
  React.ComponentType<{ className?: string }>
> = {
  instagram: Instagram,
  twitter: Twitter,
  facebook: Facebook,
  youtube: Youtube,
  mail: Mail,
};

const SOCIAL_LABELS: Record<FooterSocialPlatform, string> = {
  instagram: 'Instagram',
  twitter: 'Twitter',
  facebook: 'Facebook',
  youtube: 'YouTube',
  mail: 'Email',
};

const linkClass =
  'hover:text-white transition-colors cursor-pointer text-left';

export default function Footer({
  setActivePage,
  logo,
  description = 'Aether is a premium boutique design storefront, optimized for the Marketly e-commerce multitenancy system. Hand-crafted in Scandinavia to embody absolute structural restraint and material honesty.',
  email = 'concierge@marketly-aether.com',
  copyright = 'Marketly Multitenant Systems Inc.',
  explorerLinks,
  categoryLinks,
  legalLinks,
  socialLinks,
}: FooterProps) {
  const explorer = normalizeFooterLinks(
    explorerLinks,
    DEFAULT_AETHER_EXPLORER_LINKS,
  );
  const categories = normalizeFooterLinks(
    categoryLinks,
    DEFAULT_AETHER_CATEGORY_LINKS,
  );
  const legal = normalizeFooterLinks(legalLinks, DEFAULT_AETHER_LEGAL_LINKS);
  const socials = normalizeSocialLinks(socialLinks, DEFAULT_AETHER_SOCIAL_LINKS);

  const renderPageLink = (link: FooterLink) => {
    const target = link.target;
    if (target === 'custom') {
      const href = link.url || '#';
      return (
        <a
          href={href}
          className={linkClass}
          target={isExternalFooterUrl(href) ? '_blank' : undefined}
          rel={isExternalFooterUrl(href) ? 'noreferrer' : undefined}
        >
          {link.label}
        </a>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setActivePage(target)}
        className={linkClass}
      >
        {link.label}
      </button>
    );
  };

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
            {description}
          </p>
          
          {/* Social Icons */}
          <div id="footer-socials" className="flex items-center space-x-4 pt-2">
            {socials.map((social, index) => {
              const Icon = SOCIAL_ICONS[social.platform];
              const href = social.url || '#';
              return (
                <a
                  key={`${social.platform}-${index}`}
                  id={`social-${social.platform}-${index}`}
                  href={href}
                  aria-label={SOCIAL_LABELS[social.platform]}
                  target={isExternalFooterUrl(href) ? '_blank' : undefined}
                  rel={isExternalFooterUrl(href) ? 'noreferrer' : undefined}
                  className="p-2.5 rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/15 transition-all duration-300"
                >
                  <Icon className="w-3.5 h-3.5" />
                </a>
              );
            })}
          </div>
        </div>

        {/* Column 2: Navigation shortcuts */}
        <div id="footer-col-nav" className="col-span-1 lg:col-span-2 space-y-6 text-left">
          <h4 className="text-[10px] tracking-[0.2em] font-semibold uppercase text-white/40">
            Explorer
          </h4>
          <ul className="space-y-4 text-xs font-sans text-white/60">
            {explorer.map((link, index) => (
              <li key={`explorer-${index}-${link.label}`}>
                {renderPageLink(link)}
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Category Links */}
        <div id="footer-col-categories" className="col-span-1 lg:col-span-3 space-y-6 text-left">
          <h4 className="text-[10px] tracking-[0.2em] font-semibold uppercase text-white/40">
            Series Categories
          </h4>
          <ul className="space-y-4 text-xs font-sans text-white/60">
            {categories.map((link, index) => (
              <li key={`category-${index}-${link.label}`}>
                {renderPageLink(link)}
              </li>
            ))}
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
              href={`mailto:${email}`}
              className="inline-flex items-center space-x-2 text-xs font-semibold text-white hover:opacity-80 transition-all font-sans break-all"
            >
              <Mail className="w-3.5 h-3.5 text-white/60 shrink-0" />
              <span>{email}</span>
            </a>
          </div>
        </div>

      </div>

      {/* Footer Bottom copyright notes */}
      <div id="footer-bottom" className="max-w-7xl mx-auto px-6 md:px-12 pt-12 flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0 text-[10px] text-white/40 font-sans">
        <span>
          © {new Date().getFullYear()} {copyright}. All rights reserved.
        </span>
        <div id="footer-bottom-links" className="flex space-x-6">
          {legal.map((link, index) => (
            <span key={`legal-${index}-${link.label}`}>
              {renderPageLink(link)}
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
}
