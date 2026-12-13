'use client';

import React, { useState } from 'react';
import { useNode } from '@craftjs/core';
import { GripVertical } from 'lucide-react';

import AetherAnnouncementBar, {
  DEFAULT_AETHER_ANNOUNCEMENT,
} from '@/templates/aether/sections/AnnouncementBar';
import AetherNavbar from '@/templates/aether/sections/Navbar';
import AetherHero from '@/templates/aether/sections/Hero';
import AetherFeaturedCategories from '@/templates/aether/sections/FeaturedCategories';
import AetherCollectionBanner from '@/templates/aether/sections/CollectionBanner';
import AetherFeaturedProducts from '@/templates/aether/sections/FeaturedProducts';
import AetherBrandStory from '@/templates/aether/sections/BrandStory';
import AetherFeatureGrid from '@/templates/aether/sections/FeatureGrid';
import AetherTestimonials from '@/templates/aether/sections/Testimonials';
import AetherFAQ from '@/templates/aether/sections/FAQ';
import AetherContact from '@/templates/aether/sections/Contact';
import AetherNewsletter from '@/templates/aether/sections/Newsletter';
import AetherFooter from '@/templates/aether/sections/Footer';
import { SettingsPanel, SettingsSection, TextField, TextAreaField } from '@/components/editor/settings-ui';
import { ImageUpload } from '@/components/editor/image-upload';
import {
  DEFAULT_AETHER_CATEGORY_LINKS,
  DEFAULT_AETHER_EXPLORER_LINKS,
  DEFAULT_AETHER_LEGAL_LINKS,
  DEFAULT_AETHER_SOCIAL_LINKS,
  normalizeFooterLinks,
  normalizeSocialLinks,
} from '@/lib/footer-links';
import {
  FooterLinksEditor,
  FooterSocialEditor,
} from './footer-settings';

/* ── SectionWrap ── */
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

export const AetherAnnouncementBarComponent = ({ visible = true, text = DEFAULT_AETHER_ANNOUNCEMENT }: { visible?: boolean; text?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Announcement Bar">
      <div>
        <style>{'#announcement-bar-container { position: relative !important; top: auto !important; left: auto !important; right: auto !important; z-index: auto !important; }'}</style>
        <AetherAnnouncementBar visible={true} onClose={() => {}} text={text} />
      </div>
    </SectionWrap>
  );
};
AetherAnnouncementBarComponent.craft = { displayName: 'Announcement Bar', props: { visible: true, text: DEFAULT_AETHER_ANNOUNCEMENT }, related: { settings: AnnouncementBarSettings } };

/* ──────── Navbar ──────── */
function NavbarSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Navbar" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <p className="text-[11px] text-gray-400 leading-relaxed">Navigation bar with logo and links. No editable text.</p>
    </SettingsPanel>
  );
}

export const AetherNavbarComponent = ({ visible = true, logo }: { visible?: boolean; logo?: string | null }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Navbar">
      <div>
        <style>{'#storefront-header { position: relative !important; top: auto !important; left: auto !important; right: auto !important; z-index: auto !important; }'}</style>
        <AetherNavbar activePage="home" setActivePage={() => {}} cartCount={0} wishlistCount={0} onOpenCart={() => {}} onOpenWishlist={() => {}} onOpenSearch={() => {}} logo={logo} />
      </div>
    </SectionWrap>
  );
};
AetherNavbarComponent.craft = { displayName: 'Navbar', props: { visible: true }, related: { settings: NavbarSettings } };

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
        <TextField label="Badge 1 Title" value={props.badge1Title} onChange={(v) => setProp((p: any) => { p.badge1Title = v; })} />
        <TextField label="Badge 1 Subtitle" value={props.badge1Sub} onChange={(v) => setProp((p: any) => { p.badge1Sub = v; })} />
        <TextField label="Badge 2 Title" value={props.badge2Title} onChange={(v) => setProp((p: any) => { p.badge2Title = v; })} />
        <TextField label="Badge 2 Subtitle" value={props.badge2Sub} onChange={(v) => setProp((p: any) => { p.badge2Sub = v; })} />
        <TextField label="Badge 3 Title" value={props.badge3Title} onChange={(v) => setProp((p: any) => { p.badge3Title = v; })} />
        <TextField label="Badge 3 Subtitle" value={props.badge3Sub} onChange={(v) => setProp((p: any) => { p.badge3Sub = v; })} />
      </SettingsSection>
      <SettingsSection title="Background Image">
        <ImageUpload value={props.heroImage} onChange={(v) => setProp((p: any) => { p.heroImage = v; })} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const AetherHeroComponent = ({ visible = true, tagline = 'New Collection', heading = 'Timeless Design', description = 'Curated pieces for the modern home', heroImage = '', ctaText = 'Explore Collection', secondaryCtaText = 'View Story', badge1Title = 'Organic Sourcing', badge1Sub = 'Traceable coordinates', badge2Title = 'Heirloom Build', badge2Sub = 'Built to span generations', badge3Title = 'Carbon Neutral', badge3Sub = 'Compensated global dispatch' }: { visible?: boolean; tagline?: string; heading?: string; description?: string; heroImage?: string; ctaText?: string; secondaryCtaText?: string; badge1Title?: string; badge1Sub?: string; badge2Title?: string; badge2Sub?: string; badge3Title?: string; badge3Sub?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Hero">
      <AetherHero heroTagline={tagline} heroHeading={heading} heroDescription={description} heroImage={heroImage} onCtaClick={() => {}} onSecondaryCtaClick={() => {}} ctaText={ctaText} secondaryCtaText={secondaryCtaText} badge1Title={badge1Title} badge1Sub={badge1Sub} badge2Title={badge2Title} badge2Sub={badge2Sub} badge3Title={badge3Title} badge3Sub={badge3Sub} />
    </SectionWrap>
  );
};
AetherHeroComponent.craft = { displayName: 'Hero', props: { visible: true, tagline: 'New Collection', heading: 'Timeless Design', description: 'Curated pieces for the modern home', heroImage: '', ctaText: 'Explore Collection', secondaryCtaText: 'View Story', badge1Title: 'Organic Sourcing', badge1Sub: 'Traceable coordinates', badge2Title: 'Heirloom Build', badge2Sub: 'Built to span generations', badge3Title: 'Carbon Neutral', badge3Sub: 'Compensated global dispatch' }, related: { settings: HeroSettings } };

/* ──────── Featured Categories ──────── */
function FeaturedCategoriesSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Featured Categories" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextField label="Badge" value={props.badgeText} onChange={(v) => setProp((p: any) => { p.badgeText = v; })} />
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Description" value={props.description} onChange={(v) => setProp((p: any) => { p.description = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Category 1">
        <TextField label="Name" value={props.cat1Name} onChange={(v) => setProp((p: any) => { p.cat1Name = v; })} />
        <TextAreaField label="Description" value={props.cat1Desc} onChange={(v) => setProp((p: any) => { p.cat1Desc = v; })} rows={2} />
        <ImageUpload label="Photo" value={props.cat1Image} onChange={(v) => setProp((p: any) => { p.cat1Image = v; })} />
        <TextField label="Redirect Link" value={props.cat1Link} onChange={(v) => setProp((p: any) => { p.cat1Link = v; })} placeholder="https://..." />
      </SettingsSection>
      <SettingsSection title="Category 2">
        <TextField label="Name" value={props.cat2Name} onChange={(v) => setProp((p: any) => { p.cat2Name = v; })} />
        <TextAreaField label="Description" value={props.cat2Desc} onChange={(v) => setProp((p: any) => { p.cat2Desc = v; })} rows={2} />
        <ImageUpload label="Photo" value={props.cat2Image} onChange={(v) => setProp((p: any) => { p.cat2Image = v; })} />
        <TextField label="Redirect Link" value={props.cat2Link} onChange={(v) => setProp((p: any) => { p.cat2Link = v; })} placeholder="https://..." />
      </SettingsSection>
      <SettingsSection title="Category 3">
        <TextField label="Name" value={props.cat3Name} onChange={(v) => setProp((p: any) => { p.cat3Name = v; })} />
        <TextAreaField label="Description" value={props.cat3Desc} onChange={(v) => setProp((p: any) => { p.cat3Desc = v; })} rows={2} />
        <ImageUpload label="Photo" value={props.cat3Image} onChange={(v) => setProp((p: any) => { p.cat3Image = v; })} />
        <TextField label="Redirect Link" value={props.cat3Link} onChange={(v) => setProp((p: any) => { p.cat3Link = v; })} placeholder="https://..." />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const AetherFeaturedCategoriesComponent = ({ visible = true, badgeText = 'Curated Collections', heading = 'Browse by Series', description = 'Each series is constructed as a self-contained ecosystem, refined through multiple design iterations before release.', cat1Name = 'Apparel', cat1Desc = 'Impeccably tailored everyday garments crafted from noble fibers.', cat1Image = 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&q=80', cat1Link = '', cat2Name = 'Accessories', cat2Desc = 'Subtle additions made to withstand the passage of seasons.', cat2Image = 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?w=600&q=80', cat2Link = '', cat3Name = 'Footwear', cat3Desc = 'Sculptural forms crafted in soft vachetta leather.', cat3Image = 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80', cat3Link = '' }: { visible?: boolean; badgeText?: string; heading?: string; description?: string; cat1Name?: string; cat1Desc?: string; cat1Image?: string; cat1Link?: string; cat2Name?: string; cat2Desc?: string; cat2Image?: string; cat2Link?: string; cat3Name?: string; cat3Desc?: string; cat3Image?: string; cat3Link?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Featured Categories">
      <AetherFeaturedCategories onSelectCategory={() => {}} badgeText={badgeText} heading={heading} description={description} cat1Name={cat1Name} cat1Desc={cat1Desc} cat1Image={cat1Image} cat1Link={cat1Link} cat2Name={cat2Name} cat2Desc={cat2Desc} cat2Image={cat2Image} cat2Link={cat2Link} cat3Name={cat3Name} cat3Desc={cat3Desc} cat3Image={cat3Image} cat3Link={cat3Link} />
    </SectionWrap>
  );
};
AetherFeaturedCategoriesComponent.craft = { displayName: 'Featured Categories', props: { visible: true, badgeText: 'Curated Collections', heading: 'Browse by Series', description: 'Each series is constructed as a self-contained ecosystem, refined through multiple design iterations before release.', cat1Name: 'Apparel', cat1Desc: 'Impeccably tailored everyday garments crafted from noble fibers.', cat1Image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&q=80', cat1Link: '', cat2Name: 'Accessories', cat2Desc: 'Subtle additions made to withstand the passage of seasons.', cat2Image: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?w=600&q=80', cat2Link: '', cat3Name: 'Footwear', cat3Desc: 'Sculptural forms crafted in soft vachetta leather.', cat3Image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80', cat3Link: '' }, related: { settings: FeaturedCategoriesSettings } };

/* ──────── Collection Banner ──────── */
function CollectionBannerSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Collection Banner" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Content">
        <TextField label="Badge" value={props.badgeText} onChange={(v) => setProp((p: any) => { p.badgeText = v; })} />
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Text" value={props.text} onChange={(v) => setProp((p: any) => { p.text = v; })} rows={2} />
        <TextField label="Button Text" value={props.buttonText} onChange={(v) => setProp((p: any) => { p.buttonText = v; })} />
      </SettingsSection>
      <SettingsSection title="Background Image">
        <ImageUpload value={props.bannerImage} onChange={(v) => setProp((p: any) => { p.bannerImage = v; })} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const AetherCollectionBannerComponent = ({ visible = true, heading = 'Summer Collection', text = 'Discover the season essentials', bannerImage = '', badgeText = 'The Philosophy of Less', buttonText = 'Discover the Series' }: { visible?: boolean; heading?: string; text?: string; bannerImage?: string; badgeText?: string; buttonText?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Collection Banner">
      <AetherCollectionBanner bannerImage={bannerImage} bannerHeading={heading} bannerText={text} onCtaClick={() => {}} badgeText={badgeText} buttonText={buttonText} />
    </SectionWrap>
  );
};
AetherCollectionBannerComponent.craft = { displayName: 'Collection Banner', props: { visible: true, heading: 'Summer Collection', text: 'Discover the season essentials', bannerImage: '', badgeText: 'The Philosophy of Less', buttonText: 'Discover the Series' }, related: { settings: CollectionBannerSettings } };

/* ──────── Featured Products ──────── */
function FeaturedProductsSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Featured Products" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextField label="Badge" value={props.badgeText} onChange={(v) => setProp((p: any) => { p.badgeText = v; })} />
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Description" value={props.description} onChange={(v) => setProp((p: any) => { p.description = v; })} rows={2} />
      </SettingsSection>
      <div className="bg-gray-50/80 rounded-xl px-3.5 py-3 border border-gray-100">
        <p className="text-[11px] text-gray-400 leading-relaxed">Product grid items are managed in your catalog.</p>
      </div>
    </SettingsPanel>
  );
}

export const AetherFeaturedProductsComponent = ({ visible = true, products = [], badgeText = 'The Edit', heading = 'Featured Works', description = 'Minimal aesthetics, carefully calculated ergonomics, and uncompromised quality, built for everyday integration.' }: { visible?: boolean; products?: any[]; badgeText?: string; heading?: string; description?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Featured Products">
      <AetherFeaturedProducts products={products} onProductClick={() => {}} onAddToCart={() => {}} onToggleWishlist={() => {}} wishlistIds={[]} badgeText={badgeText} heading={heading} description={description} />
    </SectionWrap>
  );
};
AetherFeaturedProductsComponent.craft = { displayName: 'Featured Products', props: { visible: true, products: [], badgeText: 'The Edit', heading: 'Featured Works', description: 'Minimal aesthetics, carefully calculated ergonomics, and uncompromised quality, built for everyday integration.' }, related: { settings: FeaturedProductsSettings } };

/* ──────── Brand Story ──────── */
function BrandStorySettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Brand Story" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextField label="Badge" value={props.badgeText} onChange={(v) => setProp((p: any) => { p.badgeText = v; })} />
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Story Text" value={props.storyText} onChange={(v) => setProp((p: any) => { p.storyText = v; })} rows={3} />
      </SettingsSection>
      <SettingsSection title="Statistics">
        <TextField label="Stat 1 Value" value={props.stat1Value} onChange={(v) => setProp((p: any) => { p.stat1Value = v; })} />
        <TextField label="Stat 1 Label" value={props.stat1Label} onChange={(v) => setProp((p: any) => { p.stat1Label = v; })} />
        <TextField label="Stat 2 Value" value={props.stat2Value} onChange={(v) => setProp((p: any) => { p.stat2Value = v; })} />
        <TextField label="Stat 2 Label" value={props.stat2Label} onChange={(v) => setProp((p: any) => { p.stat2Label = v; })} />
        <TextField label="Stat 3 Value" value={props.stat3Value} onChange={(v) => setProp((p: any) => { p.stat3Value = v; })} />
        <TextField label="Stat 3 Label" value={props.stat3Label} onChange={(v) => setProp((p: any) => { p.stat3Label = v; })} />
      </SettingsSection>
      <SettingsSection title="Founder">
        <TextField label="Founder Name" value={props.founderName} onChange={(v) => setProp((p: any) => { p.founderName = v; })} />
        <TextField label="Founder Role" value={props.founderRole} onChange={(v) => setProp((p: any) => { p.founderRole = v; })} />
      </SettingsSection>
      <SettingsSection title="Photo">
        <ImageUpload value={props.storyImage} onChange={(v) => setProp((p: any) => { p.storyImage = v; })} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const AetherBrandStoryComponent = ({ visible = true, storyText = 'Crafted with care since 2024', storyImage = '', badgeText = 'Our Legacy', heading = 'The Architecture of Restraint', stat1Value = '100%', stat1Label = 'Verified Sourcing', stat2Value = 'Zero', stat2Label = 'Waste Offcuts', stat3Value = 'LIFETIME', stat3Label = 'Aesthetic Warranty', founderName = 'K. VANDERBILT', founderRole = 'Founder, Principal Architect' }: { visible?: boolean; storyText?: string; storyImage?: string; badgeText?: string; heading?: string; stat1Value?: string; stat1Label?: string; stat2Value?: string; stat2Label?: string; stat3Value?: string; stat3Label?: string; founderName?: string; founderRole?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Brand Story">
      <AetherBrandStory brandStoryText={storyText} storyImage={storyImage} badgeText={badgeText} heading={heading} stat1Value={stat1Value} stat1Label={stat1Label} stat2Value={stat2Value} stat2Label={stat2Label} stat3Value={stat3Value} stat3Label={stat3Label} founderName={founderName} founderRole={founderRole} />
    </SectionWrap>
  );
};
AetherBrandStoryComponent.craft = { displayName: 'Brand Story', props: { visible: true, storyText: 'Crafted with care since 2024', storyImage: '', badgeText: 'Our Legacy', heading: 'The Architecture of Restraint', stat1Value: '100%', stat1Label: 'Verified Sourcing', stat2Value: 'Zero', stat2Label: 'Waste Offcuts', stat3Value: 'LIFETIME', stat3Label: 'Aesthetic Warranty', founderName: 'K. VANDERBILT', founderRole: 'Founder, Principal Architect' }, related: { settings: BrandStorySettings } };

/* ──────── Feature Grid ──────── */
function FeatureGridSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Feature Grid" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Feature 1">
        <TextField label="Title" value={props.feat1Title} onChange={(v) => setProp((p: any) => { p.feat1Title = v; })} />
        <TextAreaField label="Description" value={props.feat1Desc} onChange={(v) => setProp((p: any) => { p.feat1Desc = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Feature 2">
        <TextField label="Title" value={props.feat2Title} onChange={(v) => setProp((p: any) => { p.feat2Title = v; })} />
        <TextAreaField label="Description" value={props.feat2Desc} onChange={(v) => setProp((p: any) => { p.feat2Desc = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Feature 3">
        <TextField label="Title" value={props.feat3Title} onChange={(v) => setProp((p: any) => { p.feat3Title = v; })} />
        <TextAreaField label="Description" value={props.feat3Desc} onChange={(v) => setProp((p: any) => { p.feat3Desc = v; })} rows={2} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const AetherFeatureGridComponent = ({ visible = true, feat1Title = 'Complimentary Dispatch', feat1Desc = 'Your orders are packaged in recycled rigid materials and shipped with neutral emissions. Free on orders over ₹499.', feat2Title = 'Aesthetic Review Period', feat2Desc = 'We encourage you to live with each item for up to 30 days. If the balance in your space is not perfect, we offer full returns.', feat3Title = 'Generational Promise', feat3Desc = 'Built with premium joinery and durable components, every piece carries a lifetime warranty against physical disintegration.' }: { visible?: boolean; feat1Title?: string; feat1Desc?: string; feat2Title?: string; feat2Desc?: string; feat3Title?: string; feat3Desc?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Feature Grid">
      <AetherFeatureGrid feat1Title={feat1Title} feat1Desc={feat1Desc} feat2Title={feat2Title} feat2Desc={feat2Desc} feat3Title={feat3Title} feat3Desc={feat3Desc} />
    </SectionWrap>
  );
};
AetherFeatureGridComponent.craft = { displayName: 'Feature Grid', props: { visible: true, feat1Title: 'Complimentary Dispatch', feat1Desc: 'Your orders are packaged in recycled rigid materials and shipped with neutral emissions. Free on orders over ₹499.', feat2Title: 'Aesthetic Review Period', feat2Desc: 'We encourage you to live with each item for up to 30 days. If the balance in your space is not perfect, we offer full returns.', feat3Title: 'Generational Promise', feat3Desc: 'Built with premium joinery and durable components, every piece carries a lifetime warranty against physical disintegration.' }, related: { settings: FeatureGridSettings } };

/* ──────── Testimonials ──────── */
function TestimonialsSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Testimonials" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextField label="Badge" value={props.badgeText} onChange={(v) => setProp((p: any) => { p.badgeText = v; })} />
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
      </SettingsSection>
      <SettingsSection title="Review 1">
        <TextAreaField label="Review Text" value={props.rev1Text} onChange={(v) => setProp((p: any) => { p.rev1Text = v; })} rows={2} />
        <TextField label="Name" value={props.rev1Name} onChange={(v) => setProp((p: any) => { p.rev1Name = v; })} />
        <TextField label="Address" value={props.rev1Address} onChange={(v) => setProp((p: any) => { p.rev1Address = v; })} />
      </SettingsSection>
      <SettingsSection title="Review 2">
        <TextAreaField label="Review Text" value={props.rev2Text} onChange={(v) => setProp((p: any) => { p.rev2Text = v; })} rows={2} />
        <TextField label="Name" value={props.rev2Name} onChange={(v) => setProp((p: any) => { p.rev2Name = v; })} />
        <TextField label="Address" value={props.rev2Address} onChange={(v) => setProp((p: any) => { p.rev2Address = v; })} />
      </SettingsSection>
      <SettingsSection title="Review 3">
        <TextAreaField label="Review Text" value={props.rev3Text} onChange={(v) => setProp((p: any) => { p.rev3Text = v; })} rows={2} />
        <TextField label="Name" value={props.rev3Name} onChange={(v) => setProp((p: any) => { p.rev3Name = v; })} />
        <TextField label="Address" value={props.rev3Address} onChange={(v) => setProp((p: any) => { p.rev3Address = v; })} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const AetherTestimonialsComponent = ({ visible = true, badgeText = 'Acclaim', heading = 'Trusted by Creators', rev1Text = 'Aether has completely redefined how I design my home. The lounge chair is a physical manifestation of calmness.', rev1Name = 'Sophie Lindstrom', rev1Address = 'Architect, Stockholm', rev2Text = 'The transparent earbuds have zero audio coloring. Clean highs, absolute separation of instruments, and stunning aesthetics.', rev2Name = 'Kenji Takahashi', rev2Address = 'Sound Engineer, Tokyo', rev3Text = 'I bought the Trench Coat three seasons ago. It still holds its architectural lines perfectly and looks as elegant as day one.', rev3Name = 'Helena Rostova', rev3Address = 'Product Curator, Zurich' }: { visible?: boolean; badgeText?: string; heading?: string; rev1Text?: string; rev1Name?: string; rev1Address?: string; rev2Text?: string; rev2Name?: string; rev2Address?: string; rev3Text?: string; rev3Name?: string; rev3Address?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Testimonials">
      <AetherTestimonials badgeText={badgeText} heading={heading} rev1Text={rev1Text} rev1Name={rev1Name} rev1Address={rev1Address} rev2Text={rev2Text} rev2Name={rev2Name} rev2Address={rev2Address} rev3Text={rev3Text} rev3Name={rev3Name} rev3Address={rev3Address} />
    </SectionWrap>
  );
};
AetherTestimonialsComponent.craft = { displayName: 'Testimonials', props: { visible: true, badgeText: 'Acclaim', heading: 'Trusted by Creators', rev1Text: 'Aether has completely redefined how I design my home. The lounge chair is a physical manifestation of calmness.', rev1Name: 'Sophie Lindstrom', rev1Address: 'Architect, Stockholm', rev2Text: 'The transparent earbuds have zero audio coloring. Clean highs, absolute separation of instruments, and stunning aesthetics.', rev2Name: 'Kenji Takahashi', rev2Address: 'Sound Engineer, Tokyo', rev3Text: 'I bought the Trench Coat three seasons ago. It still holds its architectural lines perfectly and looks as elegant as day one.', rev3Name: 'Helena Rostova', rev3Address: 'Product Curator, Zurich' }, related: { settings: TestimonialsSettings } };

/* ──────── FAQ ──────── */
function FAQSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="FAQ" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextField label="Badge" value={props.badgeText} onChange={(v) => setProp((p: any) => { p.badgeText = v; })} />
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Description" value={props.description} onChange={(v) => setProp((p: any) => { p.description = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Question 1">
        <TextAreaField label="Question" rows={2} value={props.faq1Q} onChange={(v) => setProp((p: any) => { p.faq1Q = v; })} />
        <TextAreaField label="Answer" value={props.faq1A} onChange={(v) => setProp((p: any) => { p.faq1A = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Question 2">
        <TextAreaField label="Question" rows={2} value={props.faq2Q} onChange={(v) => setProp((p: any) => { p.faq2Q = v; })} />
        <TextAreaField label="Answer" value={props.faq2A} onChange={(v) => setProp((p: any) => { p.faq2A = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Question 3">
        <TextAreaField label="Question" rows={2} value={props.faq3Q} onChange={(v) => setProp((p: any) => { p.faq3Q = v; })} />
        <TextAreaField label="Answer" value={props.faq3A} onChange={(v) => setProp((p: any) => { p.faq3A = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Question 4">
        <TextAreaField label="Question" rows={2} value={props.faq4Q} onChange={(v) => setProp((p: any) => { p.faq4Q = v; })} />
        <TextAreaField label="Answer" value={props.faq4A} onChange={(v) => setProp((p: any) => { p.faq4A = v; })} rows={2} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const AetherFAQComponent = ({ visible = true, badgeText = 'Information', heading = 'Frequently Asked Queries', description = 'Understanding the values, processes, and shipping logic behind the storefront.', faq1Q = 'How do you guarantee the sustainability of your materials?', faq1A = 'We collaborate strictly with certified organic mills, certified forestry partners in Scandinavia, and cold-pressed botanical farms.', faq2Q = 'What is your shipping and dispatch policy?', faq2A = 'All items are prepared and dispatched from our local fulfillment centers in Copenhagen and New Jersey within 24–48 business hours.', faq3Q = 'How do returns work?', faq3A = 'We offer a quiet 30-day return window. If any item does not fit your space or aesthetic, simply return it in its original premium packaging.', faq4Q = 'What does "slow crafted" mean for furniture and apparel?', faq4A = 'It means we do not rush production. For apparel, we weave textiles using slow shuttle looms. For furniture, we dry solid oak over twelve months.' }: { visible?: boolean; badgeText?: string; heading?: string; description?: string; faq1Q?: string; faq1A?: string; faq2Q?: string; faq2A?: string; faq3Q?: string; faq3A?: string; faq4Q?: string; faq4A?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="FAQ">
      <AetherFAQ badgeText={badgeText} heading={heading} description={description} faq1Q={faq1Q} faq1A={faq1A} faq2Q={faq2Q} faq2A={faq2A} faq3Q={faq3Q} faq3A={faq3A} faq4Q={faq4Q} faq4A={faq4A} />
    </SectionWrap>
  );
};
AetherFAQComponent.craft = { displayName: 'FAQ', props: { visible: true, badgeText: 'Information', heading: 'Frequently Asked Queries', description: 'Understanding the values, processes, and shipping logic behind the storefront.', faq1Q: 'How do you guarantee the sustainability of your materials?', faq1A: 'We collaborate strictly with certified organic mills, certified forestry partners in Scandinavia, and cold-pressed botanical farms.', faq2Q: 'What is your shipping and dispatch policy?', faq2A: 'All items are prepared and dispatched from our local fulfillment centers in Copenhagen and New Jersey within 24–48 business hours.', faq3Q: 'How do returns work?', faq3A: 'We offer a quiet 30-day return window. If any item does not fit your space or aesthetic, simply return it in its original premium packaging.', faq4Q: 'What does "slow crafted" mean for furniture and apparel?', faq4A: 'It means we do not rush production. For apparel, we weave textiles using slow shuttle looms. For furniture, we dry solid oak over twelve months.' }, related: { settings: FAQSettings } };

/* ──────── Contact ──────── */
function ContactSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Contact" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Header">
        <TextField label="Badge" value={props.badgeText} onChange={(v) => setProp((p: any) => { p.badgeText = v; })} />
        <TextAreaField label="Heading" rows={2} value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} />
        <TextAreaField label="Description" value={props.description} onChange={(v) => setProp((p: any) => { p.description = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Address">
        <TextField label="Title" value={props.coord1Title} onChange={(v) => setProp((p: any) => { p.coord1Title = v; })} />
        <TextAreaField label="Detail" value={props.coord1Detail} onChange={(v) => setProp((p: any) => { p.coord1Detail = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Email">
        <TextField label="Title" value={props.coord2Title} onChange={(v) => setProp((p: any) => { p.coord2Title = v; })} />
        <TextField label="Detail" value={props.coord2Detail} onChange={(v) => setProp((p: any) => { p.coord2Detail = v; })} />
      </SettingsSection>
      <SettingsSection title="Phone">
        <TextField label="Title" value={props.coord3Title} onChange={(v) => setProp((p: any) => { p.coord3Title = v; })} />
        <TextField label="Detail" value={props.coord3Detail} onChange={(v) => setProp((p: any) => { p.coord3Detail = v; })} />
      </SettingsSection>
      <SettingsSection title="Hours">
        <TextField label="Title" value={props.coord4Title} onChange={(v) => setProp((p: any) => { p.coord4Title = v; })} />
        <TextAreaField label="Detail" value={props.coord4Detail} onChange={(v) => setProp((p: any) => { p.coord4Detail = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Footer">
        <TextAreaField label="Footer Text" value={props.footerText} onChange={(v) => setProp((p: any) => { p.footerText = v; })} rows={2} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const AetherContactComponent = ({ visible = true, badgeText = 'Boutique', heading = 'Get in Touch', description = 'Our concierge team is available to assist you with bespoke orders, spatial consultations, and sizing inquiries.', coord1Title = 'Principal Atelier', coord1Detail = 'Nørrebrogade 124, 2200 København N, Denmark', coord2Title = 'Digital Inquiries', coord2Detail = 'concierge@marketly-aether.com', coord3Title = 'Concierge Desk', coord3Detail = '+45 35 44 89 22 (Mon–Fri, 9am–5pm CET)', coord4Title = 'Boutique Hours', coord4Detail = 'Mon–Fri: 10:00 – 19:00 | Sat: 11:00 – 17:00', footerText = 'Marketly Multitenant Systems • Æther Theme V1' }: { visible?: boolean; badgeText?: string; heading?: string; description?: string; coord1Title?: string; coord1Detail?: string; coord2Title?: string; coord2Detail?: string; coord3Title?: string; coord3Detail?: string; coord4Title?: string; coord4Detail?: string; footerText?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Contact">
      <AetherContact badgeText={badgeText} heading={heading} description={description} coord1Title={coord1Title} coord1Detail={coord1Detail} coord2Title={coord2Title} coord2Detail={coord2Detail} coord3Title={coord3Title} coord3Detail={coord3Detail} coord4Title={coord4Title} coord4Detail={coord4Detail} footerText={footerText} />
    </SectionWrap>
  );
};
AetherContactComponent.craft = { displayName: 'Contact', props: { visible: true, badgeText: 'Boutique', heading: 'Get in Touch', description: 'Our concierge team is available to assist you with bespoke orders, spatial consultations, and sizing inquiries.', coord1Title: 'Principal Atelier', coord1Detail: 'Nørrebrogade 124, 2200 København N, Denmark', coord2Title: 'Digital Inquiries', coord2Detail: 'concierge@marketly-aether.com', coord3Title: 'Concierge Desk', coord3Detail: '+45 35 44 89 22 (Mon–Fri, 9am–5pm CET)', coord4Title: 'Boutique Hours', coord4Detail: 'Mon–Fri: 10:00 – 19:00 | Sat: 11:00 – 17:00', footerText: 'Marketly Multitenant Systems • Æther Theme V1' }, related: { settings: ContactSettings } };

/* ──────── Newsletter ──────── */
function NewsletterSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  return (
    <SettingsPanel title="Newsletter" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Content">
        <TextField label="Badge" value={props.badgeText} onChange={(v) => setProp((p: any) => { p.badgeText = v; })} />
        <TextAreaField label="Heading" value={props.heading} onChange={(v) => setProp((p: any) => { p.heading = v; })} rows={2} />
        <TextAreaField label="Description" value={props.description} onChange={(v) => setProp((p: any) => { p.description = v; })} rows={2} />
      </SettingsSection>
      <SettingsSection title="Form">
        <TextField label="Placeholder" value={props.placeholder} onChange={(v) => setProp((p: any) => { p.placeholder = v; })} />
        <TextField label="Button Text" value={props.buttonText} onChange={(v) => setProp((p: any) => { p.buttonText = v; })} />
        <TextAreaField label="Success Message" value={props.successMessage} onChange={(v) => setProp((p: any) => { p.successMessage = v; })} rows={2} />
      </SettingsSection>
    </SettingsPanel>
  );
}

export const AetherNewsletterComponent = ({ visible = true, badgeText = 'The Dispatch', heading = 'Subtle releases. Seasonal essays. Direct to your inbox.', description = 'Subscribe to receive notice of limited production series, structural guidelines, and exclusive seasonal codes. No noise, ever.', placeholder = 'Enter your email address', buttonText = 'Subscribe', successMessage = 'You have joined the dispatch. Welcome to the Aether ecosystem.' }: { visible?: boolean; badgeText?: string; heading?: string; description?: string; placeholder?: string; buttonText?: string; successMessage?: string }) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Newsletter">
      <AetherNewsletter badgeText={badgeText} heading={heading} description={description} placeholder={placeholder} buttonText={buttonText} successMessage={successMessage} />
    </SectionWrap>
  );
};
AetherNewsletterComponent.craft = { displayName: 'Newsletter', props: { visible: true, badgeText: 'The Dispatch', heading: 'Subtle releases. Seasonal essays. Direct to your inbox.', description: 'Subscribe to receive notice of limited production series, structural guidelines, and exclusive seasonal codes. No noise, ever.', placeholder: 'Enter your email address', buttonText: 'Subscribe', successMessage: 'You have joined the dispatch. Welcome to the Aether ecosystem.' }, related: { settings: NewsletterSettings } };

/* ──────── Footer ──────── */
function FooterSettings() {
  const { props, actions: { setProp } } = useNode((node) => ({ props: node.data.props }));
  const explorerLinks = normalizeFooterLinks(props.explorerLinks, DEFAULT_AETHER_EXPLORER_LINKS);
  const categoryLinks = normalizeFooterLinks(props.categoryLinks, DEFAULT_AETHER_CATEGORY_LINKS);
  const legalLinks = normalizeFooterLinks(props.legalLinks, DEFAULT_AETHER_LEGAL_LINKS);
  const socialLinks = normalizeSocialLinks(props.socialLinks, DEFAULT_AETHER_SOCIAL_LINKS);

  return (
    <SettingsPanel title="Footer" visible={props.visible} onToggle={(v) => setProp((p: any) => { p.visible = v; })}>
      <SettingsSection title="Brand">
        <TextAreaField label="Description" value={props.description ?? 'Aether is a premium boutique design storefront, optimized for the Marketly e-commerce multitenancy system.'} onChange={(v) => setProp((p: any) => { p.description = v; })} rows={3} />
        <TextField label="Copyright Name" value={props.copyright ?? 'Marketly Multitenant Systems Inc.'} onChange={(v) => setProp((p: any) => { p.copyright = v; })} />
      </SettingsSection>
      <SettingsSection title="Contact">
        <TextField label="Email" value={props.email ?? 'concierge@marketly-aether.com'} onChange={(v) => setProp((p: any) => { p.email = v; })} />
      </SettingsSection>
      <FooterLinksEditor
        title="Explorer Links"
        links={explorerLinks}
        onChange={(links) => setProp((p: any) => { p.explorerLinks = links; })}
      />
      <FooterLinksEditor
        title="Category Links"
        links={categoryLinks}
        onChange={(links) => setProp((p: any) => { p.categoryLinks = links; })}
      />
      <FooterLinksEditor
        title="Legal Links"
        links={legalLinks}
        onChange={(links) => setProp((p: any) => { p.legalLinks = links; })}
      />
      <FooterSocialEditor
        links={socialLinks}
        onChange={(links) => setProp((p: any) => { p.socialLinks = links; })}
      />
    </SettingsPanel>
  );
}

export const AetherFooterComponent = ({
  visible = true,
  logo,
  description,
  email,
  copyright,
  explorerLinks,
  categoryLinks,
  legalLinks,
  socialLinks,
}: {
  visible?: boolean;
  logo?: string | null;
  description?: string;
  email?: string;
  copyright?: string;
  explorerLinks?: unknown;
  categoryLinks?: unknown;
  legalLinks?: unknown;
  socialLinks?: unknown;
}) => {
  if (!visible) return null;
  return (
    <SectionWrap label="Footer">
      <AetherFooter
        setActivePage={() => {}}
        logo={logo}
        description={description}
        email={email}
        copyright={copyright}
        explorerLinks={explorerLinks}
        categoryLinks={categoryLinks}
        legalLinks={legalLinks}
        socialLinks={socialLinks}
      />
    </SectionWrap>
  );
};
AetherFooterComponent.craft = {
  displayName: 'Footer',
  props: {
    visible: true,
    description: 'Aether is a premium boutique design storefront, optimized for the Marketly e-commerce multitenancy system. Hand-crafted in Scandinavia to embody absolute structural restraint and material honesty.',
    email: 'concierge@marketly-aether.com',
    copyright: 'Marketly Multitenant Systems Inc.',
    explorerLinks: DEFAULT_AETHER_EXPLORER_LINKS,
    categoryLinks: DEFAULT_AETHER_CATEGORY_LINKS,
    legalLinks: DEFAULT_AETHER_LEGAL_LINKS,
    socialLinks: DEFAULT_AETHER_SOCIAL_LINKS,
  },
  related: { settings: FooterSettings },
};

/* ── Resolver & Section List ── */
export const aetherResolver = {
  AetherAnnouncementBar: AetherAnnouncementBarComponent,
  AetherNavbar: AetherNavbarComponent,
  AetherHero: AetherHeroComponent,
  AetherFeaturedCategories: AetherFeaturedCategoriesComponent,
  AetherCollectionBanner: AetherCollectionBannerComponent,
  AetherFeaturedProducts: AetherFeaturedProductsComponent,
  AetherBrandStory: AetherBrandStoryComponent,
  AetherFeatureGrid: AetherFeatureGridComponent,
  AetherTestimonials: AetherTestimonialsComponent,
  AetherFAQ: AetherFAQComponent,
  AetherContact: AetherContactComponent,
  AetherNewsletter: AetherNewsletterComponent,
  AetherFooter: AetherFooterComponent,
};

export const aetherSectionList = [
  { name: 'Announcement Bar', type: 'AetherAnnouncementBar', icon: '📢' },
  { name: 'Navbar', type: 'AetherNavbar', icon: '🧭' },
  { name: 'Hero', type: 'AetherHero', icon: '🖼️' },
  { name: 'Featured Categories', type: 'AetherFeaturedCategories', icon: '📂' },
  { name: 'Collection Banner', type: 'AetherCollectionBanner', icon: '🏷️' },
  { name: 'Featured Products', type: 'AetherFeaturedProducts', icon: '🛍️' },
  { name: 'Brand Story', type: 'AetherBrandStory', icon: '📖' },
  { name: 'Feature Grid', type: 'AetherFeatureGrid', icon: '✨' },
  { name: 'Testimonials', type: 'AetherTestimonials', icon: '💬' },
  { name: 'FAQ', type: 'AetherFAQ', icon: '❓' },
  { name: 'Contact', type: 'AetherContact', icon: '📞' },
  { name: 'Newsletter', type: 'AetherNewsletter', icon: '📧' },
  { name: 'Footer', type: 'AetherFooter', icon: '📋' },
];
