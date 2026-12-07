import { PRESETS as PULSE_PRESETS } from "@/templates/pulse/data";
import { PRESETS as AETHER_PRESETS } from "@/templates/aether/data";
import type { CraftNode } from "@/lib/storefront-types";
import { craftNode } from "./layout";

export function getDefaultPulseNodes(
  preset: string,
  logo: string | null,
): CraftNode[] {
  const data = (PULSE_PRESETS as Record<string, any>)[preset] ?? PULSE_PRESETS.electronics;
  return [
    craftNode("PulseAnnouncementBar", { visible: true }),
    craftNode("PulseNavbar", { visible: true, logo }),
    craftNode("PulseHero", {
      visible: true,
      tagline: data?.heroTagline,
      heading: data?.heroHeading,
      description: data?.heroDescription,
      heroImage: data?.heroImage,
    }),
    craftNode("PulseCategories", { visible: true }),
    craftNode("PulsePromoBanner", {
      visible: true,
      heading: data?.bannerHeading,
      text: data?.bannerText,
      bannerImage: data?.bannerImage,
    }),
    craftNode("PulseFeaturedProducts", { visible: true }),
    craftNode("PulseBentoFeatures", { visible: true }),
    craftNode("PulseStatistics", { visible: true }),
    craftNode("PulseTestimonials", { visible: true }),
    craftNode("PulseFAQ", { visible: true }),
    craftNode("PulseNewsletter", { visible: true }),
    craftNode("PulseFooter", { visible: true, logo }),
  ];
}

export function getDefaultAetherNodes(
  preset: string,
  logo: string | null,
): CraftNode[] {
  const data = (AETHER_PRESETS as Record<string, any>)[preset] ?? AETHER_PRESETS.fashion;
  return [
    craftNode("AetherAnnouncementBar", { visible: true }),
    craftNode("AetherNavbar", { visible: true, logo }),
    craftNode("AetherHero", {
      visible: true,
      tagline: data?.heroTagline,
      heading: data?.heroHeading,
      description: data?.heroDescription,
      heroImage: data?.heroImage,
    }),
    craftNode("AetherFeaturedCategories", { visible: true }),
    craftNode("AetherCollectionBanner", {
      visible: true,
      heading: data?.bannerHeading,
      text: data?.bannerText,
      bannerImage: data?.bannerImage,
    }),
    craftNode("AetherFeaturedProducts", { visible: true }),
    craftNode("AetherBrandStory", {
      visible: true,
      storyText: data?.brandStoryText,
      storyImage: data?.storyImage,
    }),
    craftNode("AetherFeatureGrid", { visible: true }),
    craftNode("AetherTestimonials", { visible: true }),
    craftNode("AetherFAQ", { visible: true }),
    craftNode("AetherContact", { visible: true }),
    craftNode("AetherNewsletter", { visible: true }),
    craftNode("AetherFooter", { visible: true, logo }),
  ];
}
