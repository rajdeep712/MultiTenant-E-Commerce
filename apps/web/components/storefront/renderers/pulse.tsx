"use client";

import { Fragment, useMemo, useState } from "react";
import type { ReactNode } from "react";

import AnnouncementBar from "@/templates/pulse/sections/AnnouncementBar";
import Navbar from "@/templates/pulse/sections/Navbar";
import Hero from "@/templates/pulse/sections/Hero";
import Categories from "@/templates/pulse/sections/Categories";
import PromoBanner from "@/templates/pulse/sections/PromoBanner";
import FeaturedProducts from "@/templates/pulse/sections/FeaturedProducts";
import BentoFeatures from "@/templates/pulse/sections/BentoFeatures";
import Statistics from "@/templates/pulse/sections/Statistics";
import Testimonials from "@/templates/pulse/sections/Testimonials";
import FAQ from "@/templates/pulse/sections/FAQ";
import Newsletter from "@/templates/pulse/sections/Newsletter";
import Footer from "@/templates/pulse/sections/Footer";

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
import { getDefaultPulseNodes } from "../default-layout";
import {
  firstAvailableVariant,
  toPulseProduct,
  type RenderPulseProduct,
} from "../product-mapper";
import { useStorefrontContext } from "../storefront-context";

export default function PulseStorefront({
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

  const mapped = useMemo(() => products.map(toPulseProduct), [products]);
  const logo = store.logo;

  const renderSection = (name: string, p: Record<string, any>): ReactNode => {
    switch (name) {
      case "PulseAnnouncementBar":
        return (
          <AnnouncementBar
            visible={announcementOpen}
            onClose={() => setAnnouncementOpen(false)}
            text={p.text}
          />
        );

      case "PulseNavbar":
        return (
          <Navbar
            activePage={page}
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

      case "PulseHero":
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
            badge1Text={p.badge1Text}
            badge2Text={p.badge2Text}
            badge3Text={p.badge3Text}
            product1Name={p.product1Name}
            product1Price={p.product1Price}
            product1Image={p.product1Image}
            product2Name={p.product2Name}
            product2Price={p.product2Price}
            product2Image={p.product2Image}
            product3Name={p.product3Name}
            product3Price={p.product3Price}
            product3Image={p.product3Image}
          />
        );

      case "PulseCategories":
        return (
          <Categories
            onSelectCategory={goShop}
            heading={p.heading}
            subheading={p.subheading}
            viewAllText={p.viewAllText}
            cat1Name={p.cat1Name}
            cat1Image={p.cat1Image}
            cat1Link={p.cat1Link}
            cat2Name={p.cat2Name}
            cat2Image={p.cat2Image}
            cat2Link={p.cat2Link}
            cat3Name={p.cat3Name}
            cat3Image={p.cat3Image}
            cat3Link={p.cat3Link}
            cat4Name={p.cat4Name}
            cat4Image={p.cat4Image}
            cat4Link={p.cat4Link}
            cat5Name={p.cat5Name}
            cat5Image={p.cat5Image}
            cat5Link={p.cat5Link}
          />
        );

      case "PulsePromoBanner":
        return (
          <PromoBanner
            bannerImage={p.bannerImage}
            bannerHeading={p.heading}
            bannerText={p.text}
            onCtaClick={goShop}
            buttonText={p.buttonText}
          />
        );

      case "PulseFeaturedProducts":
        return (
          <FeaturedProducts
            products={mapped.slice(0, 8)}
            wishlistIds={wishlistIds}
            onProductClick={(product) =>
              goProduct((product as RenderPulseProduct).slug)
            }
            onAddToCart={(product, event, variantId) => {
              event.stopPropagation();
              const mapped = product as RenderPulseProduct;
              return addToCart(mapped, 1, {
                color: mapped.colors?.[0],
                size: mapped.sizes?.[0],
                variantId:
                  variantId ?? firstAvailableVariant(mapped)?.variantId,
              });
            }}
            onToggleWishlist={(product, event) =>
              toggleWishlist(product as RenderPulseProduct, event)
            }
            onViewAll={goShop}
            heading={p.heading}
            subheading={p.subheading}
          />
        );

      case "PulseBentoFeatures":
        return (
          <BentoFeatures
            heading={p.heading}
            subheading={p.subheading}
            feature1Title={p.feature1Title}
            feature1Desc={p.feature1Desc}
            feature2Title={p.feature2Title}
            feature2Desc={p.feature2Desc}
            feature3Value={p.feature3Value}
            feature3Desc={p.feature3Desc}
            feature4Title={p.feature4Title}
            feature4Desc={p.feature4Desc}
            feature5Title={p.feature5Title}
            feature5Desc={p.feature5Desc}
          />
        );

      case "PulseStatistics":
        return (
          <Statistics
            stat1Value={p.stat1Value}
            stat1Suffix={p.stat1Suffix}
            stat1Label={p.stat1Label}
            stat2Value={p.stat2Value}
            stat2Suffix={p.stat2Suffix}
            stat2Label={p.stat2Label}
            stat3Value={p.stat3Value}
            stat3Suffix={p.stat3Suffix}
            stat3Label={p.stat3Label}
            stat4Value={p.stat4Value}
            stat4Suffix={p.stat4Suffix}
            stat4Label={p.stat4Label}
          />
        );

      case "PulseTestimonials":
        return (
          <Testimonials
            heading={p.heading}
            subheading={p.subheading}
            rev1Text={p.rev1Text}
            rev1Name={p.rev1Name}
            rev2Text={p.rev2Text}
            rev2Name={p.rev2Name}
            rev3Text={p.rev3Text}
            rev3Name={p.rev3Name}
          />
        );

      case "PulseFAQ":
        return (
          <FAQ
            heading={p.heading}
            subheading={p.subheading}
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

      case "PulseNewsletter":
        return (
          <Newsletter
            heading={p.heading}
            description={p.description}
            successMessage={p.successMessage}
            placeholder={p.placeholder}
            buttonText={p.buttonText}
            buttonLoadingText={p.buttonLoadingText}
            legalText={p.legalText}
          />
        );

      case "PulseFooter":
        return (
          <Footer
            setActivePage={navigate}
            logo={p.logo ?? logo}
            description={p.description}
            email={p.email}
            phone={p.phone}
            copyright={p.copyright}
            shopLinks={p.shopLinks}
            helpLinks={p.helpLinks}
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
        : getDefaultPulseNodes(store.preset, logo);
      let filtered = source.filter(
        (node) => chromePartOf(nodeName(node)) === chromePart,
      );
      if (filtered.length === 0) {
        filtered = getDefaultPulseNodes(store.preset, logo).filter(
          (node) => chromePartOf(nodeName(node)) === chromePart,
        );
      }
      return filtered;
    }
    const fromLayout = getLayoutNodes(layout);
    return fromLayout.length > 0
      ? fromLayout
      : getDefaultPulseNodes(store.preset, logo);
  }, [mode, chromePart, layout, store.preset, logo]);

  return (
    <div className={mode === "chrome" ? "" : "min-h-screen bg-white text-gray-900"}>
      {nodes.map((node, i) => renderNode(node, String(i)))}
    </div>
  );
}
