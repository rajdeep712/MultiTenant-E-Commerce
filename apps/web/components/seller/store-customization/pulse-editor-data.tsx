import { pulseResolver, pulseSectionList, PulseHeroComponent, PulseAnnouncementBarComponent, PulseNavbarComponent, PulseCategoriesComponent, PulsePromoBannerComponent, PulseFeaturedProductsComponent, PulseBentoFeaturesComponent, PulseStatisticsComponent, PulseTestimonialsComponent, PulseFAQComponent, PulseNewsletterComponent, PulseFooterComponent } from './pulse-sections';
import { getPresetData } from './helpers';
import { DEFAULT_PULSE_ANNOUNCEMENT } from '@/templates/pulse/sections/AnnouncementBar';

export function buildPulseFrameContent(preset: string, storeLogo?: string | null) {
  const data = getPresetData('pulse', preset);
  return [
    <PulseAnnouncementBarComponent key="announce" visible text={DEFAULT_PULSE_ANNOUNCEMENT} />,
    <PulseNavbarComponent key="navbar" visible logo={storeLogo} />,
    <PulseHeroComponent key="hero" visible tagline={data?.heroTagline} heading={data?.heroHeading} description={data?.heroDescription} heroImage={data?.heroImage} />,
    <PulseCategoriesComponent key="categories" visible />,
    <PulsePromoBannerComponent key="promo" visible heading={data?.bannerHeading} text={data?.bannerText} bannerImage={data?.bannerImage} />,
    <PulseFeaturedProductsComponent key="featured-products" visible products={data?.products?.slice(0, 4) || []} />,
    <PulseBentoFeaturesComponent key="features" visible />,
    <PulseStatisticsComponent key="stats" visible />,
    <PulseTestimonialsComponent key="testimonials" visible />,
    <PulseFAQComponent key="faq" visible />,
    <PulseNewsletterComponent key="newsletter" visible />,
    <PulseFooterComponent key="footer" visible logo={storeLogo} />,
  ];
}

export { pulseResolver, pulseSectionList };
