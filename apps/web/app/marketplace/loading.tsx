import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import {
  BentoHeroSkeleton,
  ProductGridSkeleton,
  StoreCardSkeleton,
} from "@/components/marketplace/marketplace-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function MarketplaceLoading() {
  return (
    <main aria-busy="true" className="relative min-h-screen noise-overlay">
      <MarketplaceNavigation />
      <div className="h-24" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <BentoHeroSkeleton />

        <div className="flex gap-2 overflow-hidden py-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton
              key={index}
              className="h-9 w-24 shrink-0 rounded-full shimmer"
            />
          ))}
        </div>

        <section className="py-12 lg:py-16">
          <div className="flex items-end justify-between mb-8">
            <div className="space-y-3">
              <Skeleton className="h-3 w-32 shimmer" />
              <Skeleton className="h-8 w-48 shimmer" />
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <Skeleton className="h-9 w-9 rounded-full shimmer" />
              <Skeleton className="h-9 w-9 rounded-full shimmer" />
            </div>
          </div>
          <div className="flex gap-5 overflow-hidden pb-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <StoreCardSkeleton key={index} />
            ))}
          </div>
        </section>

        <div className="py-12 lg:py-16">
          <div className="mb-8 space-y-2">
            <Skeleton className="h-7 w-40 shimmer" />
            <Skeleton className="h-3 w-24 shimmer" />
          </div>

          <ProductGridSkeleton count={12} />
        </div>
      </div>
    </main>
  );
}
