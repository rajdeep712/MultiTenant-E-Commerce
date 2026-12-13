import { aetherResolver, aetherSectionList, AetherHeroComponent, AetherAnnouncementBarComponent, AetherNavbarComponent, AetherFeaturedCategoriesComponent, AetherCollectionBannerComponent, AetherFeaturedProductsComponent, AetherBrandStoryComponent, AetherFeatureGridComponent, AetherTestimonialsComponent, AetherFAQComponent, AetherContactComponent, AetherNewsletterComponent, AetherFooterComponent } from './aether-sections';
import { getPresetData } from './helpers';
import { DEFAULT_AETHER_ANNOUNCEMENT } from '@/templates/aether/sections/AnnouncementBar';

export function buildAetherFrameContent(preset: string, storeLogo?: string | null) {
  const data = getPresetData('aether', preset);
  return [
    <AetherAnnouncementBarComponent key="announce" visible text={DEFAULT_AETHER_ANNOUNCEMENT} />,
    <AetherNavbarComponent key="navbar" visible logo={storeLogo} />,
    <AetherHeroComponent key="hero" visible tagline={data?.heroTagline} heading={data?.heroHeading} description={data?.heroDescription} heroImage={data?.heroImage} />,
    <AetherFeaturedCategoriesComponent key="categories" visible />,
    <AetherCollectionBannerComponent key="banner" visible heading={data?.bannerHeading} text={data?.bannerText} bannerImage={data?.bannerImage} />,
    <AetherFeaturedProductsComponent key="featured-products" visible products={data?.products?.slice(0, 4) || []} />,
    <AetherBrandStoryComponent key="brand-story" visible storyText={data?.brandStoryText} storyImage={data?.storyImage} />,
    <AetherFeatureGridComponent key="feature-grid" visible />,
    <AetherTestimonialsComponent key="testimonials" visible />,
    <AetherFAQComponent key="faq" visible />,
    <AetherContactComponent key="contact" visible />,
    <AetherNewsletterComponent key="newsletter" visible />,
    <AetherFooterComponent key="footer" visible logo={storeLogo} />,
  ];
}

export { aetherResolver, aetherSectionList };
