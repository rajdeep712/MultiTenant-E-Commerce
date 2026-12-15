import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import { ProductDetailSkeleton } from "@/components/marketplace/marketplace-skeleton";

export default function ProductLoading() {
  return (
    <main
      aria-busy="true"
      className="relative min-h-screen noise-overlay"
    >
      <MarketplaceNavigation />
      <ProductDetailSkeleton />
    </main>
  );
}
