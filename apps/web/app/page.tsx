import { Navigation } from "@/components/landing/navigation";
import { HeroSection } from "@/components/landing/hero-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { ProductsSection } from "@/components/landing/products-section";
import { InfrastructureSection } from "@/components/landing/infrastructure-section";
import { MetricsSection } from "@/components/landing/metrics-section";
import { SellingJourneySection } from "@/components/landing/selling-journey-section";
import { SellerDashboardSection } from "@/components/landing/seller-dashboard-section";
import { StorefrontDesignSection } from "@/components/landing/storefront-design-section";
import { TrustSection } from "@/components/landing/trust-section";
import { PricingSection } from "@/components/landing/pricing-section";
import { CtaSection } from "@/components/landing/cta-section";
import { FooterSection } from "@/components/landing/footer-section";
import {
  fetchMarketplaceSellerStates,
  fetchMarketplaceTopProducts,
} from "@/lib/server-catalog";

export default async function Home() {
  const [topProducts, sellerStates] = await Promise.all([
    fetchMarketplaceTopProducts(),
    fetchMarketplaceSellerStates(),
  ]);

  return (
    <main className="relative min-h-screen overflow-x-clip noise-overlay">
      <Navigation />
      <HeroSection />
      <FeaturesSection />
      <ProductsSection data={topProducts} />
      <InfrastructureSection data={sellerStates} />
      <MetricsSection />
      <SellingJourneySection />
      <SellerDashboardSection />
      <StorefrontDesignSection />
      <TrustSection />
      <PricingSection />
      <CtaSection />
      <FooterSection />
    </main>
  );
}
