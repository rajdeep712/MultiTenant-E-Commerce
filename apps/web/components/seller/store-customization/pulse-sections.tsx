'use client';

import React, { useState } from 'react';
import { useNode } from '@craftjs/core';
import { GripVertical } from 'lucide-react';

import PulseAnnouncementBar, {
  DEFAULT_PULSE_ANNOUNCEMENT,
} from '@/templates/pulse/sections/AnnouncementBar';
import PulseNavbar from '@/templates/pulse/sections/Navbar';
import PulseHero from '@/templates/pulse/sections/Hero';
import PulseCategories from '@/templates/pulse/sections/Categories';
import PulsePromoBanner from '@/templates/pulse/sections/PromoBanner';
import PulseFeaturedProducts from '@/templates/pulse/sections/FeaturedProducts';
import PulseBentoFeatures from '@/templates/pulse/sections/BentoFeatures';
import PulseStatistics from '@/templates/pulse/sections/Statistics';
import PulseTestimonials from '@/templates/pulse/sections/Testimonials';
import PulseFAQ from '@/templates/pulse/sections/FAQ';
import PulseNewsletter from '@/templates/pulse/sections/Newsletter';
import PulseFooter from '@/templates/pulse/sections/Footer';
import { SettingsPanel, SettingsSection, TextField, TextAreaField } from '@/components/editor/settings-ui';
import { ImageUpload } from '@/components/editor/image-upload';
import {
  DEFAULT_PULSE_HELP_LINKS,
  DEFAULT_PULSE_SHOP_LINKS,
  DEFAULT_PULSE_SOCIAL_LINKS,
  normalizeFooterLinks,
  normalizeSocialLinks,
} from '@/lib/footer-links';
import {
  FooterLinksEditor,
  FooterSocialEditor,
} from './footer-settings';

/* ── SectionWrap: handles Craft.js connectivity + hover/selected border ── */
function SectionWrap({ children, label }: { children: React.ReactNode; label: string }) {
  const { connectors, selected, dragged } = useNode((node) => ({
    selected: node.events.selected,
    dragged: node.events.dragged,
  }));
  const [hovered, setHovered] = useState(false);
  return (
    <div
      ref={(el) => { if (el) connectors.connect(connectors.drag(el)); }}
      className={`relative group ${dragged ? 'opacity-50' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-section-label={label}
    >
      {/* SVG overlay for hover/selected border — visible on all 4 sides */}
      {(hovered || selected) && (
        <svg
          className="absolute pointer-events-none z-10 inset-0 w-full h-full"
          style={{ overflow: 'visible' }}
        >
          <rect
            x="2" y="2"
            width="calc(100% - 4px)" height="calc(100% - 4px)"
            fill="none"
            strokeWidth={selected ? 2 : 1.5}
            strokeDasharray={selected ? 'none' : '6 6'}
            rx="4"
            className={`${selected ? 'stroke-foreground/60' : 'stroke-foreground/35'} ${selected ? '' : 'animate-dash-rotate'}`}
          />
        </svg>
      )}
      <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-background/90 backdrop-blur-sm rounded-full px-2 py-1 shadow-sm border border-border text-[10px] font-medium text-muted-foreground">
        <GripVertical className="w-3 h-3" />
        {label}
      </div>
      {children}
    </div>
  );
}

/* ──────── AnnouncementBar ──────── */
function AnnouncementBarSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Announcement Bar" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <TextAreaField label="Announcement Text" value={props.text || ''} onChange={(v) => setProp((p: any) => { p.text = v; })} rows={2} />
    </SettingsPanel>
  );
}

export const PulseAnnouncementBarComponent = ({ visible = true, text = DEFAULT_PULSE_ANNOUNCEMENT }: { visible?: boolean; text?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Announcement Bar">
      <PulseAnnouncementBar visible={true} onClose={() => {}} text={text} />
    </SectionWrap>
  );
};
PulseAnnouncementBarComponent.craft = {
  displayName: 'Announcement Bar',
  props: { visible: true, text: DEFAULT_PULSE_ANNOUNCEMENT },
  related: { settings: AnnouncementBarSettings },
};

/* ──────── Navbar ──────── */
function NavbarSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Navbar" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <div className="bg-gray-50/80 rounded-xl px-3.5 py-3 border border-gray-100">
        <p className="text-[11px] text-gray-400 leading-relaxed">Navigation bar with logo, links, and cart icon. No editable text.</p>
      </div>
    </SettingsPanel>
  );
}

export const PulseNavbarComponent = ({ visible = true, logo }: { visible?: boolean; logo?: string | null }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Navbar">
      <div className="pulse-navbar-editor">
        <style>{'.pulse-navbar-editor header.sticky { position: relative !important; top: auto !important; }'}</style>
        <PulseNavbar activePage="home" setActivePage={() => {}} cartCount={0} wishlistCount={0} onOpenCart={() => {}} onOpenWishlist={() => {}} onOpenSearch={() => {}} logo={logo} />
      </div>
    </SectionWrap>
  );
};
PulseNavbarComponent.craft = { displayName: 'Navbar', props: { visible: true }, related: { settings: NavbarSettings } };

/* ──────── Hero ──────── */
function HeroSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Hero Section" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Headings">
        <TextAreaField label="Tagline" rows={2} value={props.tagline} onChange={(v) => setProp((p: any) => { p.tagline = v; })} />
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Description" value={props.description} onChange={(v) => setProp((p: any) => { p.description = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Buttons">
        <TextField label="Primary Button" value={props.ctaText} onChange={(v) => setProp((p: any) => { p.ctaText = v; })} />
        <TextField label="Secondary Button" value={props.secondaryCtaText} onChange={(v) => setProp((p: any) => { p.secondaryCtaText = v; })} />
      </SettingsSection>
      <SettingsSection title="Badges">
        <TextField label="Badge 1" value={props.badge1Text} onChange={(v) => setProp((p: any) => { p.badge1Text = v; })} />
        <TextField label="Badge 2" value={props.badge2Text} onChange={(v) => setProp((p: any) => { p.badge2Text = v; })} />
        <TextField label="Badge 3" value={props.badge3Text} onChange={(v) => setProp((p: any) => { p.badge3Text = v; })} />
      </SettingsSection>
      <SettingsSection title="Product 1">
        <ImageUpload label="Product 1 Image" value={props.product1Image} onChange={(v) => setProp((p: any) => { p.product1Image = v; })} />
        <TextField label="Product 1 Name" value={props.product1Name} onChange={(v) => setProp((p: any) => { p.product1Name = v; })} />
        <TextField label="Product 1 Price" value={props.product1Price} onChange={(v) => setProp((p: any) => { p.product1Price = v; })} />
      </SettingsSection>
      <SettingsSection title="Product 2">
        <ImageUpload label="Product 2 Image" value={props.product2Image} onChange={(v) => setProp((p: any) => { p.product2Image = v; })} />
        <TextField label="Product 2 Name" value={props.product2Name} onChange={(v) => setProp((p: any) => { p.product2Name = v; })} />
        <TextField label="Product 2 Price" value={props.product2Price} onChange={(v) => setProp((p: any) => { p.product2Price = v; })} />
      </SettingsSection>
      <SettingsSection title="Product 3">
        <ImageUpload label="Product 3 Image" value={props.product3Image} onChange={(v) => setProp((p: any) => { p.product3Image = v; })} />
        <TextField label="Product 3 Name" value={props.product3Name} onChange={(v) => setProp((p: any) => { p.product3Name = v; })} />
        <TextField label="Product 3 Price" value={props.product3Price} onChange={(v) => setProp((p: any) => { p.product3Price = v; })} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const PulseHeroComponent = ({ visible = true, tagline = 'NEW ARRIVALS', heading = 'Shop the Future', description = 'Discover premium products...', heroImage = '', ctaText = 'Shop Now', secondaryCtaText = 'Explore Categories', badge1Text = 'Secure Payment', badge2Text = 'Free Returns', badge3Text = '24/7 Support', product1Name = 'Aero Headphones', product1Price = '₹2,999', product1Image = 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop&auto=format', product2Name = 'Smartwatch X', product2Price = '₹1,999', product2Image = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop&auto=format', product3Name = 'Urban Backpack', product3Price = '₹1,299', product3Image = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop&auto=format' }: { visible?: boolean; tagline?: string; heading?: string; description?: string; heroImage?: string; ctaText?: string; secondaryCtaText?: string; badge1Text?: string; badge2Text?: string; badge3Text?: string; product1Name?: string; product1Price?: string; product1Image?: string; product2Name?: string; product2Price?: string; product2Image?: string; product3Name?: string; product3Price?: string; product3Image?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Hero">
      <PulseHero heroTagline={tagline} heroHeading={heading} heroDescription={description} heroImage={heroImage} onCtaClick={() => {}} onSecondaryCtaClick={() => {}} ctaText={ctaText} secondaryCtaText={secondaryCtaText} badge1Text={badge1Text} badge2Text={badge2Text} badge3Text={badge3Text} product1Name={product1Name} product1Price={product1Price} product1Image={product1Image} product2Name={product2Name} product2Price={product2Price} product2Image={product2Image} product3Name={product3Name} product3Price={product3Price} product3Image={product3Image} />
    </SectionWrap>
  );
};
PulseHeroComponent.craft = { displayName: 'Hero', props: { visible: true, tagline: 'NEW ARRIVALS', heading: 'Shop the Future', description: 'Discover premium products...', heroImage: '', ctaText: 'Shop Now', secondaryCtaText: 'Explore Categories', badge1Text: 'Secure Payment', badge2Text: 'Free Returns', badge3Text: '24/7 Support', product1Name: 'Aero Headphones', product1Price: '₹2,999', product1Image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop&auto=format', product2Name: 'Smartwatch X', product2Price: '₹1,999', product2Image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop&auto=format', product3Name: 'Urban Backpack', product3Price: '₹1,299', product3Image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop&auto=format' }, related: { settings: HeroSettings } };

/* ──────── Categories ──────── */
function CategoriesSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Categories" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Subheading" value={props.subheading} onChange={(v) => setProp((p: any) => { p.subheading = v; })} rows={2} />
        <TextField label="View All Link" value={props.viewAllText} onChange={(v) => setProp((p: any) => { p.viewAllText = v; })} />
      </SettingsSection>
      <SettingsSection title="Category 1">
        <ImageUpload label="Image" value={props.cat1Image} onChange={(v) => setProp((p: any) => { p.cat1Image = v; })} />
        <TextField label="Name" value={props.cat1Name} onChange={(v) => setProp((p: any) => { p.cat1Name = v; })} />
        <TextField label="Link" value={props.cat1Link} onChange={(v) => setProp((p: any) => { p.cat1Link = v; })} />
      </SettingsSection>
      <SettingsSection title="Category 2">
        <ImageUpload label="Image" value={props.cat2Image} onChange={(v) => setProp((p: any) => { p.cat2Image = v; })} />
        <TextField label="Name" value={props.cat2Name} onChange={(v) => setProp((p: any) => { p.cat2Name = v; })} />
        <TextField label="Link" value={props.cat2Link} onChange={(v) => setProp((p: any) => { p.cat2Link = v; })} />
      </SettingsSection>
      <SettingsSection title="Category 3">
        <ImageUpload label="Image" value={props.cat3Image} onChange={(v) => setProp((p: any) => { p.cat3Image = v; })} />
        <TextField label="Name" value={props.cat3Name} onChange={(v) => setProp((p: any) => { p.cat3Name = v; })} />
        <TextField label="Link" value={props.cat3Link} onChange={(v) => setProp((p: any) => { p.cat3Link = v; })} />
      </SettingsSection>
      <SettingsSection title="Category 4">
        <ImageUpload label="Image" value={props.cat4Image} onChange={(v) => setProp((p: any) => { p.cat4Image = v; })} />
        <TextField label="Name" value={props.cat4Name} onChange={(v) => setProp((p: any) => { p.cat4Name = v; })} />
        <TextField label="Link" value={props.cat4Link} onChange={(v) => setProp((p: any) => { p.cat4Link = v; })} />
      </SettingsSection>
      <SettingsSection title="Category 5">
        <ImageUpload label="Image" value={props.cat5Image} onChange={(v) => setProp((p: any) => { p.cat5Image = v; })} />
        <TextField label="Name" value={props.cat5Name} onChange={(v) => setProp((p: any) => { p.cat5Name = v; })} />
        <TextField label="Link" value={props.cat5Link} onChange={(v) => setProp((p: any) => { p.cat5Link = v; })} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const PulseCategoriesComponent = ({ visible = true, heading = 'Shop by Category', subheading = 'Discover our carefully curated collections designed for your lifestyle.', viewAllText = 'View all categories', cat1Name = 'Electronics', cat1Image = 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=400&h=400&fit=crop&auto=format', cat1Link = '', cat2Name = 'Fashion', cat2Image = 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400&h=400&fit=crop&auto=format', cat2Link = '', cat3Name = 'Home', cat3Image = 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=400&fit=crop&auto=format', cat3Link = '', cat4Name = 'Beauty', cat4Image = 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop&auto=format', cat4Link = '', cat5Name = 'Sports', cat5Image = 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&h=400&fit=crop&auto=format', cat5Link = '' }: { visible?: boolean; heading?: string; subheading?: string; viewAllText?: string; cat1Name?: string; cat1Image?: string; cat1Link?: string; cat2Name?: string; cat2Image?: string; cat2Link?: string; cat3Name?: string; cat3Image?: string; cat3Link?: string; cat4Name?: string; cat4Image?: string; cat4Link?: string; cat5Name?: string; cat5Image?: string; cat5Link?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Categories">
      <PulseCategories onSelectCategory={() => {}} heading={heading} subheading={subheading} viewAllText={viewAllText} cat1Name={cat1Name} cat1Image={cat1Image} cat1Link={cat1Link} cat2Name={cat2Name} cat2Image={cat2Image} cat2Link={cat2Link} cat3Name={cat3Name} cat3Image={cat3Image} cat3Link={cat3Link} cat4Name={cat4Name} cat4Image={cat4Image} cat4Link={cat4Link} cat5Name={cat5Name} cat5Image={cat5Image} cat5Link={cat5Link} />
    </SectionWrap>
  );
};
PulseCategoriesComponent.craft = { displayName: 'Categories', props: { visible: true, heading: 'Shop by Category', subheading: 'Discover our carefully curated collections designed for your lifestyle.', viewAllText: 'View all categories', cat1Name: 'Electronics', cat1Image: 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=400&h=400&fit=crop&auto=format', cat1Link: '', cat2Name: 'Fashion', cat2Image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400&h=400&fit=crop&auto=format', cat2Link: '', cat3Name: 'Home', cat3Image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=400&fit=crop&auto=format', cat3Link: '', cat4Name: 'Beauty', cat4Image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop&auto=format', cat4Link: '', cat5Name: 'Sports', cat5Image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&h=400&fit=crop&auto=format', cat5Link: '' }, related: { settings: CategoriesSettings } };

/* ──────── Promo Banner ──────── */
function PromoBannerSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Promo Banner" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Content">
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Text" value={props.text} onChange={(v) => setProp((p: any) => { p.text = v; })} rows={2} />
        <TextField label="Button Text" value={props.buttonText} onChange={(v) => setProp((p: any) => { p.buttonText = v; })} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const PulsePromoBannerComponent = ({ visible = true, heading = 'Summer Sale', text = 'Up to 40% off selected items', bannerImage = '', buttonText = 'Shop the Sale' }: { visible?: boolean; heading?: string; text?: string; bannerImage?: string; buttonText?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Promo Banner">
      <PulsePromoBanner bannerImage={bannerImage} bannerHeading={heading} bannerText={text} onCtaClick={() => {}} buttonText={buttonText} />
    </SectionWrap>
  );
};
PulsePromoBannerComponent.craft = { displayName: 'Promo Banner', props: { visible: true, heading: 'Summer Sale', text: 'Up to 40% off selected items', bannerImage: '', buttonText: 'Shop the Sale' }, related: { settings: PromoBannerSettings } };

/* ──────── Featured Products ──────── */
function FeaturedProductsSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Featured Products" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Subheading" value={props.subheading} onChange={(v) => setProp((p: any) => { p.subheading = v; })} rows={2} />
      </SettingsSection>
      <div className="bg-gray-50/80 rounded-xl px-3.5 py-3 border border-gray-100">
        <p className="text-[11px] text-gray-400 leading-relaxed">Product grid. Items are managed in your product catalog.</p>
      </div>
    </SettingsPanel>
  );
}

export const PulseFeaturedProductsComponent = ({ visible = true, products = [], heading = 'Trending Now', subheading = "Hand-picked selections from our newest arrivals and most popular items." }: { visible?: boolean; products?: any[]; heading?: string; subheading?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Featured Products">
      <PulseFeaturedProducts products={products} wishlistIds={[]} onProductClick={() => {}} onAddToCart={() => {}} onToggleWishlist={() => {}} onViewAll={() => {}} heading={heading} subheading={subheading} />
    </SectionWrap>
  );
};
PulseFeaturedProductsComponent.craft = { displayName: 'Featured Products', props: { visible: true, products: [], heading: 'Trending Now', subheading: "Hand-picked selections from our newest arrivals and most popular items." }, related: { settings: FeaturedProductsSettings } };

/* ──────── Bento Features ──────── */
function BentoFeaturesSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Features Grid" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Section Header">
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Subheading" value={props.subheading} onChange={(v) => setProp((p: any) => { p.subheading = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Feature 1">
        <TextField label="Title" value={props.feature1Title} onChange={(v) => setProp((p: any) => { p.feature1Title = v; })} />
        <TextAreaField label="Description" value={props.feature1Desc} onChange={(v) => setProp((p: any) => { p.feature1Desc = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Feature 2">
        <TextField label="Title" value={props.feature2Title} onChange={(v) => setProp((p: any) => { p.feature2Title = v; })} />
        <TextAreaField label="Description" value={props.feature2Desc} onChange={(v) => setProp((p: any) => { p.feature2Desc = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Feature 3">
        <TextField label="Value" value={props.feature3Value} onChange={(v) => setProp((p: any) => { p.feature3Value = v; })} />
        <TextField label="Description" value={props.feature3Desc} onChange={(v) => setProp((p: any) => { p.feature3Desc = v; })} />
      </SettingsSection>
      <SettingsSection title="Feature 4">
        <TextField label="Title" value={props.feature4Title} onChange={(v) => setProp((p: any) => { p.feature4Title = v; })} />
        <TextAreaField label="Description" value={props.feature4Desc} onChange={(v) => setProp((p: any) => { p.feature4Desc = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Feature 5">
        <TextField label="Title" value={props.feature5Title} onChange={(v) => setProp((p: any) => { p.feature5Title = v; })} />
        <TextAreaField label="Description" value={props.feature5Desc} onChange={(v) => setProp((p: any) => { p.feature5Desc = v; })} rows={2} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const PulseBentoFeaturesComponent = ({ visible = true, heading = 'Why Choose PULSE?', subheading = "We don't just sell products; we deliver an experience crafted with obsession for quality and service.", feature1Title = 'Lightning Fast Delivery', feature1Desc = 'Order today, get it tomorrow. Our optimized logistics network ensures your package arrives when you need it.', feature2Title = '30-Day Returns', feature2Desc = 'Not completely satisfied? Return it within 30 days for a full refund, no questions asked.', feature3Value = '500K+', feature3Desc = 'Happy Customers Worldwide', feature4Title = 'Secure Checkout', feature4Desc = 'State-of-the-art encryption ensures your payment details are completely safe and secure.', feature5Title = 'Sustainability First', feature5Desc = 'Eco-friendly packaging and carbon-neutral shipping on every order to protect our planet.' }: { visible?: boolean; heading?: string; subheading?: string; feature1Title?: string; feature1Desc?: string; feature2Title?: string; feature2Desc?: string; feature3Value?: string; feature3Desc?: string; feature4Title?: string; feature4Desc?: string; feature5Title?: string; feature5Desc?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Features Grid">
      <PulseBentoFeatures heading={heading} subheading={subheading} feature1Title={feature1Title} feature1Desc={feature1Desc} feature2Title={feature2Title} feature2Desc={feature2Desc} feature3Value={feature3Value} feature3Desc={feature3Desc} feature4Title={feature4Title} feature4Desc={feature4Desc} feature5Title={feature5Title} feature5Desc={feature5Desc} />
    </SectionWrap>
  );
};
PulseBentoFeaturesComponent.craft = { displayName: 'Features Grid', props: { visible: true, heading: 'Why Choose PULSE?', subheading: "We don't just sell products; we deliver an experience crafted with obsession for quality and service.", feature1Title: 'Lightning Fast Delivery', feature1Desc: 'Order today, get it tomorrow. Our optimized logistics network ensures your package arrives when you need it.', feature2Title: '30-Day Returns', feature2Desc: 'Not completely satisfied? Return it within 30 days for a full refund, no questions asked.', feature3Value: '500K+', feature3Desc: 'Happy Customers Worldwide', feature4Title: 'Secure Checkout', feature4Desc: 'State-of-the-art encryption ensures your payment details are completely safe and secure.', feature5Title: 'Sustainability First', feature5Desc: 'Eco-friendly packaging and carbon-neutral shipping on every order to protect our planet.' }, related: { settings: BentoFeaturesSettings } };

/* ──────── Statistics ──────── */
function StatisticsSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Statistics" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Stat 1">
        <TextField label="Value" value={String(props.stat1Value ?? '')} onChange={(v) => setProp((p: any) => { p.stat1Value = Number(v) || 0; })} />
        <TextField label="Suffix" value={props.stat1Suffix} onChange={(v) => setProp((p: any) => { p.stat1Suffix = v; })} />
        <TextField label="Label" value={props.stat1Label} onChange={(v) => setProp((p: any) => { p.stat1Label = v; })} />
      </SettingsSection>
      <SettingsSection title="Stat 2">
        <TextField label="Value" value={String(props.stat2Value ?? '')} onChange={(v) => setProp((p: any) => { p.stat2Value = Number(v) || 0; })} />
        <TextField label="Suffix" value={props.stat2Suffix} onChange={(v) => setProp((p: any) => { p.stat2Suffix = v; })} />
        <TextField label="Label" value={props.stat2Label} onChange={(v) => setProp((p: any) => { p.stat2Label = v; })} />
      </SettingsSection>
      <SettingsSection title="Stat 3">
        <TextField label="Value" value={String(props.stat3Value ?? '')} onChange={(v) => setProp((p: any) => { p.stat3Value = Number(v) || 0; })} />
        <TextField label="Suffix" value={props.stat3Suffix} onChange={(v) => setProp((p: any) => { p.stat3Suffix = v; })} />
        <TextField label="Label" value={props.stat3Label} onChange={(v) => setProp((p: any) => { p.stat3Label = v; })} />
      </SettingsSection>
      <SettingsSection title="Stat 4">
        <TextField label="Value" value={String(props.stat4Value ?? '')} onChange={(v) => setProp((p: any) => { p.stat4Value = Number(v) || 0; })} />
        <TextField label="Suffix" value={props.stat4Suffix} onChange={(v) => setProp((p: any) => { p.stat4Suffix = v; })} />
        <TextField label="Label" value={props.stat4Label} onChange={(v) => setProp((p: any) => { p.stat4Label = v; })} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const PulseStatisticsComponent = ({ visible = true, stat1Value = 2.4, stat1Suffix = 'M+', stat1Label = 'Products Sold', stat2Value = 500, stat2Suffix = 'K+', stat2Label = 'Happy Customers', stat3Value = 98, stat3Suffix = '%', stat3Label = 'Satisfaction Rate', stat4Value = 4.9, stat4Suffix = '★', stat4Label = 'Average Rating' }: { visible?: boolean; stat1Value?: number; stat1Suffix?: string; stat1Label?: string; stat2Value?: number; stat2Suffix?: string; stat2Label?: string; stat3Value?: number; stat3Suffix?: string; stat3Label?: string; stat4Value?: number; stat4Suffix?: string; stat4Label?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Statistics">
      <PulseStatistics stat1Value={stat1Value} stat1Suffix={stat1Suffix} stat1Label={stat1Label} stat2Value={stat2Value} stat2Suffix={stat2Suffix} stat2Label={stat2Label} stat3Value={stat3Value} stat3Suffix={stat3Suffix} stat3Label={stat3Label} stat4Value={stat4Value} stat4Suffix={stat4Suffix} stat4Label={stat4Label} />
    </SectionWrap>
  );
};
PulseStatisticsComponent.craft = { displayName: 'Statistics', props: { visible: true, stat1Value: 2.4, stat1Suffix: 'M+', stat1Label: 'Products Sold', stat2Value: 500, stat2Suffix: 'K+', stat2Label: 'Happy Customers', stat3Value: 98, stat3Suffix: '%', stat3Label: 'Satisfaction Rate', stat4Value: 4.9, stat4Suffix: '★', stat4Label: 'Average Rating' }, related: { settings: StatisticsSettings } };

/* ──────── Testimonials ──────── */
function TestimonialsSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Testimonials" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Subheading" value={props.subheading} onChange={(v) => setProp((p: any) => { p.subheading = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Review 1">
        <TextAreaField label="Review Text" value={props.rev1Text} onChange={(v) => setProp((p: any) => { p.rev1Text = v; })} rows={3} />
        <TextField label="Buyer Name" value={props.rev1Name} onChange={(v) => setProp((p: any) => { p.rev1Name = v; })} />
      </SettingsSection>
      <SettingsSection title="Review 2">
        <TextAreaField label="Review Text" value={props.rev2Text} onChange={(v) => setProp((p: any) => { p.rev2Text = v; })} rows={3} />
        <TextField label="Buyer Name" value={props.rev2Name} onChange={(v) => setProp((p: any) => { p.rev2Name = v; })} />
      </SettingsSection>
      <SettingsSection title="Review 3">
        <TextAreaField label="Review Text" value={props.rev3Text} onChange={(v) => setProp((p: any) => { p.rev3Text = v; })} rows={3} />
        <TextField label="Buyer Name" value={props.rev3Name} onChange={(v) => setProp((p: any) => { p.rev3Name = v; })} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const PulseTestimonialsComponent = ({ visible = true, heading = 'Loved by Thousands', subheading = "Don't just take our word for it. Read what our customers have to say.", rev1Text = 'The quality exceeded my expectations.', rev1Name = 'Sarah M.', rev2Text = 'Beautiful design and amazing quality.', rev2Name = 'Priya L.', rev3Text = 'Fast delivery and excellent customer support.', rev3Name = 'Arjun K.' }: { visible?: boolean; heading?: string; subheading?: string; rev1Text?: string; rev1Name?: string; rev2Text?: string; rev2Name?: string; rev3Text?: string; rev3Name?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Testimonials">
      <PulseTestimonials heading={heading} subheading={subheading} rev1Text={rev1Text} rev1Name={rev1Name} rev2Text={rev2Text} rev2Name={rev2Name} rev3Text={rev3Text} rev3Name={rev3Name} />
    </SectionWrap>
  );
};
PulseTestimonialsComponent.craft = { displayName: 'Testimonials', props: { visible: true, heading: 'Loved by Thousands', subheading: "Don't just take our word for it. Read what our customers have to say.", rev1Text: 'The quality exceeded my expectations.', rev1Name: 'Sarah M.', rev2Text: 'Beautiful design and amazing quality.', rev2Name: 'Priya L.', rev3Text: 'Fast delivery and excellent customer support.', rev3Name: 'Arjun K.' }, related: { settings: TestimonialsSettings } };

/* ──────── FAQ ──────── */
function FAQSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="FAQ" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Subheading" value={props.subheading} onChange={(v) => setProp((p: any) => { p.subheading = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Question 1">
        <TextAreaField label="Question" rows={2} value={props.faq1Q} onChange={(v) => setProp((p: any) => { p.faq1Q = v; })} />
        <TextAreaField label="Answer" value={props.faq1A} onChange={(v) => setProp((p: any) => { p.faq1A = v; })} rows={3} />
      </SettingsSection>
      <SettingsSection title="Question 2">
        <TextAreaField label="Question" rows={2} value={props.faq2Q} onChange={(v) => setProp((p: any) => { p.faq2Q = v; })} />
        <TextAreaField label="Answer" value={props.faq2A} onChange={(v) => setProp((p: any) => { p.faq2A = v; })} rows={3} />
      </SettingsSection>
      <SettingsSection title="Question 3">
        <TextAreaField label="Question" rows={2} value={props.faq3Q} onChange={(v) => setProp((p: any) => { p.faq3Q = v; })} />
        <TextAreaField label="Answer" value={props.faq3A} onChange={(v) => setProp((p: any) => { p.faq3A = v; })} rows={3} />
      </SettingsSection>
      <SettingsSection title="Question 4">
        <TextAreaField label="Question" rows={2} value={props.faq4Q} onChange={(v) => setProp((p: any) => { p.faq4Q = v; })} />
        <TextAreaField label="Answer" value={props.faq4A} onChange={(v) => setProp((p: any) => { p.faq4A = v; })} rows={3} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const PulseFAQComponent = ({ visible = true, heading = 'Frequently Asked Questions', subheading = "Can't find the answer you're looking for? Reach out to our customer support team.", faq1Q = 'How long does shipping take?', faq1A = 'Standard shipping typically takes 3-5 business days. Express shipping is available at checkout.', faq2Q = 'What is your return policy?', faq2A = 'We offer a 30-day hassle-free return policy on all unused items in original packaging.', faq3Q = 'Do you ship internationally?', faq3A = 'Yes, we ship to over 50 countries worldwide. International delivery takes 7-14 business days.', faq4Q = 'How can I track my order?', faq4A = 'Once your order ships, you will receive a tracking number via email to monitor your delivery.' }: { visible?: boolean; heading?: string; subheading?: string; faq1Q?: string; faq1A?: string; faq2Q?: string; faq2A?: string; faq3Q?: string; faq3A?: string; faq4Q?: string; faq4A?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="FAQ">
      <PulseFAQ heading={heading} subheading={subheading} faq1Q={faq1Q} faq1A={faq1A} faq2Q={faq2Q} faq2A={faq2A} faq3Q={faq3Q} faq3A={faq3A} faq4Q={faq4Q} faq4A={faq4A} />
    </SectionWrap>
  );
};
PulseFAQComponent.craft = { displayName: 'FAQ', props: { visible: true, heading: 'Frequently Asked Questions', subheading: "Can't find the answer you're looking for? Reach out to our customer support team.", faq1Q: 'How long does shipping take?', faq1A: 'Standard shipping typically takes 3-5 business days. Express shipping is available at checkout.', faq2Q: 'What is your return policy?', faq2A: 'We offer a 30-day hassle-free return policy on all unused items in original packaging.', faq3Q: 'Do you ship internationally?', faq3A: 'Yes, we ship to over 50 countries worldwide. International delivery takes 7-14 business days.', faq4Q: 'How can I track my order?', faq4A: 'Once your order ships, you will receive a tracking number via email to monitor your delivery.' }, related: { settings: FAQSettings } };

/* ──────── Newsletter ──────── */
function NewsletterSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Newsletter" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Content">
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Description" value={props.description} onChange={(v) => setProp((p: any) => { p.description = v; })} rows={2} />
        <TextAreaField label="Success Message" value={props.successMessage} onChange={(v) => setProp((p: any) => { p.successMessage = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Form">
        <TextField label="Input Placeholder" value={props.placeholder} onChange={(v) => setProp((p: any) => { p.placeholder = v; })} />
        <TextField label="Button Text" value={props.buttonText} onChange={(v) => setProp((p: any) => { p.buttonText = v; })} />
        <TextField label="Button Loading Text" value={props.buttonLoadingText} onChange={(v) => setProp((p: any) => { p.buttonLoadingText = v; })} />
        <TextAreaField label="Legal Text" value={props.legalText} onChange={(v) => setProp((p: any) => { p.legalText = v; })} rows={2} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const PulseNewsletterComponent = ({ visible = true, heading = 'Stay in the Loop', description = 'Subscribe to our newsletter and get 10% off your first purchase. Plus, be the first to know about new arrivals and exclusive offers.', successMessage = 'Thanks for subscribing! Check your inbox.', placeholder = 'Enter your email address', buttonText = 'Subscribe', buttonLoadingText = 'Subscribing...', legalText = 'By subscribing, you agree to our Privacy Policy and Terms of Service.' }: { visible?: boolean; heading?: string; description?: string; successMessage?: string; placeholder?: string; buttonText?: string; buttonLoadingText?: string; legalText?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Newsletter">
      <PulseNewsletter heading={heading} description={description} successMessage={successMessage} placeholder={placeholder} buttonText={buttonText} buttonLoadingText={buttonLoadingText} legalText={legalText} />
    </SectionWrap>
  );
};
PulseNewsletterComponent.craft = { displayName: 'Newsletter', props: { visible: true, heading: 'Stay in the Loop', description: 'Subscribe to our newsletter and get 10% off your first purchase. Plus, be the first to know about new arrivals and exclusive offers.', successMessage: 'Thanks for subscribing! Check your inbox.', placeholder: 'Enter your email address', buttonText: 'Subscribe', buttonLoadingText: 'Subscribing...', legalText: 'By subscribing, you agree to our Privacy Policy and Terms of Service.' }, related: { settings: NewsletterSettings } };

/* ──────── Footer ──────── */
function FooterSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  const shopLinks = normalizeFooterLinks(props.shopLinks, DEFAULT_PULSE_SHOP_LINKS);
  const helpLinks = normalizeFooterLinks(props.helpLinks, DEFAULT_PULSE_HELP_LINKS);
  const socialLinks = normalizeSocialLinks(props.socialLinks, DEFAULT_PULSE_SOCIAL_LINKS);

  return (
    <SettingsPanel title="Footer" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Brand">
        <TextAreaField label="Description" value={props.description ?? 'The future of shopping is here. Experience premium products with lightning-fast delivery and unparalleled customer service.'} onChange={(v) => setProp((p: any) => { p.description = v; })} rows={3} />
        <TextField label="Copyright Name" value={props.copyright ?? 'PULSE Commerce'} onChange={(v) => setProp((p: any) => { p.copyright = v; })} />
      </SettingsSection>
      <SettingsSection title="Contact">
        <TextField label="Email" value={props.email ?? 'support@pulsestore.com'} onChange={(v) => setProp((p: any) => { p.email = v; })} />
        <TextField label="Phone" value={props.phone ?? '+1 (800) 123-4567'} onChange={(v) => setProp((p: any) => { p.phone = v; })} />
      </SettingsSection>
      <FooterLinksEditor
        title="Shop Links"
        links={shopLinks}
        onChange={(links) => setProp((p: any) => { p.shopLinks = links; })}
      />
      <FooterLinksEditor
        title="Help & Support Links"
        links={helpLinks}
        onChange={(links) => setProp((p: any) => { p.helpLinks = links; })}
      />
      <FooterSocialEditor
        links={socialLinks}
        onChange={(links) => setProp((p: any) => { p.socialLinks = links; })}
      />
    </SettingsPanel>
  );
}

export const PulseFooterComponent = ({
  visible = true,
  logo,
  description,
  email,
  phone,
  copyright,
  shopLinks,
  helpLinks,
  socialLinks,
}: {
  visible?: boolean;
  logo?: string | null;
  description?: string;
  email?: string;
  phone?: string;
  copyright?: string;
  shopLinks?: unknown;
  helpLinks?: unknown;
  socialLinks?: unknown;
}) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Footer">
      <PulseFooter
        setActivePage={() => {}}
        logo={logo}
        description={description}
        email={email}
        phone={phone}
        copyright={copyright}
        shopLinks={shopLinks}
        helpLinks={helpLinks}
        socialLinks={socialLinks}
      />
    </SectionWrap>
  );
};
PulseFooterComponent.craft = {
  displayName: 'Footer',
  props: {
    visible: true,
    description: 'The future of shopping is here. Experience premium products with lightning-fast delivery and unparalleled customer service.',
    email: 'support@pulsestore.com',
    phone: '+1 (800) 123-4567',
    copyright: 'PULSE Commerce',
    shopLinks: DEFAULT_PULSE_SHOP_LINKS,
    helpLinks: DEFAULT_PULSE_HELP_LINKS,
    socialLinks: DEFAULT_PULSE_SOCIAL_LINKS,
  },
  related: { settings: FooterSettings },
};

/* ── Resolver & Section List ── */
export const pulseResolver = {
  PulseAnnouncementBar: PulseAnnouncementBarComponent,
  PulseNavbar: PulseNavbarComponent,
  PulseHero: PulseHeroComponent,
  PulseCategories: PulseCategoriesComponent,
  PulsePromoBanner: PulsePromoBannerComponent,
  PulseFeaturedProducts: PulseFeaturedProductsComponent,
  PulseBentoFeatures: PulseBentoFeaturesComponent,
  PulseStatistics: PulseStatisticsComponent,
  PulseTestimonials: PulseTestimonialsComponent,
  PulseFAQ: PulseFAQComponent,
  PulseNewsletter: PulseNewsletterComponent,
  PulseFooter: PulseFooterComponent,
};

export const pulseSectionList = [
  { name: 'Announcement Bar', type: 'PulseAnnouncementBar', icon: '📢' },
  { name: 'Navbar', type: 'PulseNavbar', icon: '🧭' },
  { name: 'Hero', type: 'PulseHero', icon: '🖼️' },
  { name: 'Categories', type: 'PulseCategories', icon: '📂' },
  { name: 'Promo Banner', type: 'PulsePromoBanner', icon: '🏷️' },
  { name: 'Featured Products', type: 'PulseFeaturedProducts', icon: '🛍️' },
  { name: 'Features Grid', type: 'PulseBentoFeatures', icon: '✨' },
  { name: 'Statistics', type: 'PulseStatistics', icon: '📊' },
  { name: 'Testimonials', type: 'PulseTestimonials', icon: '💬' },
  { name: 'FAQ', type: 'PulseFAQ', icon: '❓' },
  { name: 'Newsletter', type: 'PulseNewsletter', icon: '📧' },
  { name: 'Footer', type: 'PulseFooter', icon: '📋' },
];
