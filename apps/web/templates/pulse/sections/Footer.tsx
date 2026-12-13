'use client';

import React from 'react';
import { Instagram, Twitter, Facebook, Youtube, Mail } from 'lucide-react';
import {
  DEFAULT_PULSE_HELP_LINKS,
  DEFAULT_PULSE_SHOP_LINKS,
  DEFAULT_PULSE_SOCIAL_LINKS,
  isExternalFooterUrl,
  normalizeFooterLinks,
  normalizeSocialLinks,
  type FooterLink,
  type FooterSocialPlatform,
} from '@/lib/footer-links';

interface FooterProps {
  setActivePage: (page: string) => void;
  logo?: string | null;
  description?: string;
  email?: string;
  phone?: string;
  copyright?: string;
  shopLinks?: unknown;
  helpLinks?: unknown;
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

export default function Footer({
  setActivePage,
  logo,
  description = 'The future of shopping is here. Experience premium products with lightning-fast delivery and unparalleled customer service.',
  email = 'support@pulsestore.com',
  phone = '+1 (800) 123-4567',
  copyright = 'PULSE Commerce',
  shopLinks,
  helpLinks,
  socialLinks,
}: FooterProps) {
  const shop = normalizeFooterLinks(shopLinks, DEFAULT_PULSE_SHOP_LINKS);
  const help = normalizeFooterLinks(helpLinks, DEFAULT_PULSE_HELP_LINKS);
  const socials = normalizeSocialLinks(socialLinks, DEFAULT_PULSE_SOCIAL_LINKS);

  const renderLink = (link: FooterLink) => {
    const className =
      'hover:text-blue-600 transition-colors text-left text-sm text-gray-500';
    if (link.target === 'custom') {
      const href = link.url || '#';
      return (
        <a
          href={href}
          className={className}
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
        onClick={() => setActivePage(link.target)}
        className={className}
      >
        {link.label}
      </button>
    );
  };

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
              {description}
            </p>
            <div className="flex items-center gap-4 text-gray-500">
              {socials.map((social, index) => {
                const Icon = SOCIAL_ICONS[social.platform];
                const href = social.url || '#';
                return (
                  <a
                    key={`${social.platform}-${index}`}
                    href={href}
                    aria-label={SOCIAL_LABELS[social.platform]}
                    target={isExternalFooterUrl(href) ? '_blank' : undefined}
                    rel={isExternalFooterUrl(href) ? 'noreferrer' : undefined}
                    className="hover:text-blue-600 transition-colors p-2 bg-gray-100 rounded-full"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-lg mb-6 text-gray-900">Shop</h4>
            <ul className="space-y-3 text-sm text-gray-500">
              {shop.map((link, index) => (
                <li key={`shop-${index}-${link.label}`}>{renderLink(link)}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-lg mb-6 text-gray-900">Help & Support</h4>
            <ul className="space-y-3 text-sm text-gray-500">
              {help.map((link, index) => (
                <li key={`help-${index}-${link.label}`}>{renderLink(link)}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-lg mb-6 text-gray-900">Contact</h4>
            <ul className="space-y-4 text-sm text-gray-500">
              <li className="flex flex-col gap-1">
                <span className="font-medium text-gray-900">Email</span>
                <a href={`mailto:${email}`} className="hover:text-blue-600 transition-colors break-all">
                  {email}
                </a>
              </li>
              <li className="flex flex-col gap-1">
                <span className="font-medium text-gray-900">Phone</span>
                <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="hover:text-blue-600 transition-colors">
                  {phone}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-gray-200 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-sm text-gray-500">
            &copy; {new Date().getFullYear()} {copyright}. All rights reserved.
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
