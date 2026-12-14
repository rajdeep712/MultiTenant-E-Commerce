"use client";

import { Fragment, useMemo, useState } from "react";
import type { ReactNode } from "react";

import AnnouncementBar from "@/templates/aether/sections/AnnouncementBar";
import Navbar from "@/templates/aether/sections/Navbar";
import Hero from "@/templates/aether/sections/Hero";
import FeaturedCategories from "@/templates/aether/sections/FeaturedCategories";
import CollectionBanner from "@/templates/aether/sections/CollectionBanner";
import FeaturedProducts from "@/templates/aether/sections/FeaturedProducts";
import BrandStory from "@/templates/aether/sections/BrandStory";
import FeatureGrid from "@/templates/aether/sections/FeatureGrid";
import Testimonials from "@/templates/aether/sections/Testimonials";
import FAQ from "@/templates/aether/sections/FAQ";
import Contact from "@/templates/aether/sections/Contact";
import Newsletter from "@/templates/aether/sections/Newsletter";
import Footer from "@/templates/aether/sections/Footer";

import type { CraftNode, TemplateRendererProps } from "@/lib/storefront-types";
import {
  chromePartOf,
  flattenNodes,
  getChildNodes,
  getLayoutNodes,
  isVisible,
  nodeName,
  nodeProps,
} from "../layout";
import { getDefaultAetherNodes } from "../default-layout";
import {
  firstAvailableVariant,
  toAetherProduct,
  type RenderAetherProduct,
} from "../product-mapper";
import { useStorefrontContext } from "../storefront-context";

const defaultVariants = (
  product: RenderAetherProduct,
): Record<string, string> =>
  product.variants.reduce(
    (acc, variant) => ({ ...acc, [variant.name]: variant.options[0] }),
    {} as Record<string, string>,
  );

export default function AetherStorefront({
  layout,
  store,
  products,
  mode = "page",
  chromePart = "top",
}: TemplateRendererProps) {
  const [announcementOpen, setAnnouncementOpen] = useState(true);
  const {
    page,
    navigate,
    goShop,
    goProduct,
    addToCart,
    toggleWishlist,
    cartCount,
    wishlistIds,
    openCart,
    openWishlist,
    openSearch,
  } = useStorefrontContext();

  const mapped = useMemo(() => products.map(toAetherProduct), [products]);
  const logo = store.logo;
  const navPage = page === "product" ? "shop" : page;

  const renderSection = (name: string, p: Record<string, any>): ReactNode => {
    switch (name) {
      case "AetherAnnouncementBar":
        return (
          <AnnouncementBar
            visible={announcementOpen}
            onClose={() => setAnnouncementOpen(false)}
            text={p.text}
          />
        );

      case "AetherNavbar":
        return (
          <Navbar
            activePage={navPage}
            setActivePage={navigate}
            cartCount={cartCount}
            wishlistCount={wishlistIds.length}
            onOpenCart={openCart}
            onOpenWishlist={openWishlist}
            onOpenSearch={openSearch}
            logo={p.logo ?? logo}
            storeName={store.name}
          />
        );

      case "AetherHero":
        return (
          <Hero
            heroTagline={p.tagline ?? ""}
            heroHeading={p.heading ?? ""}
            heroDescription={p.description ?? ""}
            heroImage={p.heroImage ?? ""}
            onCtaClick={goShop}
            onSecondaryCtaClick={goShop}
            ctaText={p.ctaText}
            secondaryCtaText={p.secondaryCtaText}
            badge1Title={p.badge1Title}
            badge1Sub={p.badge1Sub}
            badge2Title={p.badge2Title}
            badge2Sub={p.badge2Sub}
            badge3Title={p.badge3Title}
            badge3Sub={p.badge3Sub}
          />
        );

      case "AetherFeaturedCategories":
        return (
          <FeaturedCategories
            onSelectCategory={goShop}
            badgeText={p.badgeText}
            heading={p.heading}
            description={p.description}
            cat1Name={p.cat1Name}
            cat1Desc={p.cat1Desc}
            cat1Image={p.cat1Image}
            cat1Link={p.cat1Link}
            cat2Name={p.cat2Name}
            cat2Desc={p.cat2Desc}
            cat2Image={p.cat2Image}
            cat2Link={p.cat2Link}
            cat3Name={p.cat3Name}
            cat3Desc={p.cat3Desc}
            cat3Image={p.cat3Image}
            cat3Link={p.cat3Link}
          />
        );

      case "AetherCollectionBanner":
        return (
          <CollectionBanner
            bannerImage={p.bannerImage}
            bannerHeading={p.heading}
            bannerText={p.text}
            onCtaClick={goShop}
            badgeText={p.badgeText}
            buttonText={p.buttonText}
          />
        );

      case "AetherFeaturedProducts":
        return (
          <FeaturedProducts
            products={mapped.slice(0, 8)}
            onProductClick={(product) =>
              goProduct((product as RenderAetherProduct).slug)
            }
            onAddToCart={(product, event) => {
              event.stopPropagation();
              const mapped = product as RenderAetherProduct;
              return addToCart(mapped, 1, {
                selectedVariants: defaultVariants(mapped),
                variantId: firstAvailableVariant(mapped)?.variantId,
              });
            }}
            onToggleWishlist={(product, event) =>
              toggleWishlist(product as RenderAetherProduct, event)
            }
            wishlistIds={wishlistIds}
            badgeText={p.badgeText}
            heading={p.heading}
            description={p.description}
          />
        );

      case "AetherBrandStory":
        return (
          <BrandStory
            brandStoryText={p.storyText}
            storyImage={p.storyImage}
            badgeText={p.badgeText}
            heading={p.heading}
            stat1Value={p.stat1Value}
            stat1Label={p.stat1Label}
            stat2Value={p.stat2Value}
            stat2Label={p.stat2Label}
            stat3Value={p.stat3Value}
            stat3Label={p.stat3Label}
            founderName={p.founderName}
            founderRole={p.founderRole}
          />
        );

      case "AetherFeatureGrid":
        return (
          <FeatureGrid
            feat1Title={p.feat1Title}
            feat1Desc={p.feat1Desc}
            feat2Title={p.feat2Title}
            feat2Desc={p.feat2Desc}
            feat3Title={p.feat3Title}
            feat3Desc={p.feat3Desc}
          />
        );

      case "AetherTestimonials":
        return (
          <Testimonials
            badgeText={p.badgeText}
            heading={p.heading}
            rev1Text={p.rev1Text}
            rev1Name={p.rev1Name}
            rev1Address={p.rev1Address}
            rev2Text={p.rev2Text}
            rev2Name={p.rev2Name}
            rev2Address={p.rev2Address}
            rev3Text={p.rev3Text}
            rev3Name={p.rev3Name}
            rev3Address={p.rev3Address}
          />
        );

      case "AetherFAQ":
        return (
          <FAQ
            badgeText={p.badgeText}
            heading={p.heading}
            description={p.description}
            faq1Q={p.faq1Q}
            faq1A={p.faq1A}
            faq2Q={p.faq2Q}
            faq2A={p.faq2A}
            faq3Q={p.faq3Q}
            faq3A={p.faq3A}
            faq4Q={p.faq4Q}
            faq4A={p.faq4A}
          />
        );

      case "AetherContact":
        return (
          <Contact
            badgeText={p.badgeText}
            heading={p.heading}
            description={p.description}
            coord1Title={p.coord1Title}
            coord1Detail={p.coord1Detail}
            coord2Title={p.coord2Title}
            coord2Detail={p.coord2Detail}
            coord3Title={p.coord3Title}
            coord3Detail={p.coord3Detail}
            coord4Title={p.coord4Title}
            coord4Detail={p.coord4Detail}
            footerText={p.footerText}
          />
        );

      case "AetherNewsletter":
        return (
          <Newsletter
            badgeText={p.badgeText}
            heading={p.heading}
            description={p.description}
            placeholder={p.placeholder}
            buttonText={p.buttonText}
            successMessage={p.successMessage}
          />
        );

      case "AetherFooter":
        return (
          <Footer
            setActivePage={navigate}
            logo={p.logo ?? logo}
            description={p.description}
            email={p.email}
            copyright={p.copyright}
            explorerLinks={p.explorerLinks}
            categoryLinks={p.categoryLinks}
            legalLinks={p.legalLinks}
            socialLinks={p.socialLinks}
          />
        );

      default:
        return null;
    }
  };

  const renderNode = (node: CraftNode, key: string): ReactNode => {
    if (!isVisible(node)) return null;
    const name = nodeName(node);
    if (!name) return null;

    if (name === "Container" || node.isCanvas) {
      const children = getChildNodes(layout, node);
      if (children.length === 0) return null;
      return (
        <Fragment key={key}>
          {children.map((child, i) => renderNode(child, `${key}-${i}`))}
        </Fragment>
      );
    }

    return <Fragment key={key}>{renderSection(name, nodeProps(node))}</Fragment>;
  };

  const nodes = useMemo(() => {
    if (mode === "chrome") {
      const hasLayout = getLayoutNodes(layout).length > 0;
      const source = hasLayout
        ? flattenNodes(layout)
        : getDefaultAetherNodes(store.preset, logo);
      let filtered = source.filter(
        (node) => chromePartOf(nodeName(node)) === chromePart,
      );
      if (filtered.length === 0) {
        filtered = getDefaultAetherNodes(store.preset, logo).filter(
          (node) => chromePartOf(nodeName(node)) === chromePart,
        );
      }
      return filtered;
    }
    const fromLayout = getLayoutNodes(layout);
    return fromLayout.length > 0
      ? fromLayout
      : getDefaultAetherNodes(store.preset, logo);
  }, [mode, chromePart, layout, store.preset, logo]);

  return (
    <div className={mode === "chrome" ? "" : "min-h-screen bg-white text-gray-900"}>
      {nodes.map((node, i) => renderNode(node, String(i)))}
    </div>
  );
}
