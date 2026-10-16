import { Suspense } from "react";
import type { Metadata } from "next";
import { MarketplaceContent } from "@/components/marketplace/marketplace-content";

export const metadata: Metadata = {
  title: "Marketplace | Marketly",
  description:
    "Discover products from thousands of independent sellers. Browse stores, find deals, and shop the best of Marketly's marketplace.",
  alternates: {
    canonical: "/marketplace",
  },
};

export default function MarketplacePage() {
  return (
    <Suspense>
      <MarketplaceContent />
    </Suspense>
  );
}