import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import {
  BentoHeroSkeleton,
  ProductGridSkeleton,
  StoreCardSkeleton,
} from "@/components/marketplace/marketplace-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function MarketplaceLoading() {
  return (
    <main
      aria-busy="true"
      className="relative min-h-screen noise-overlay"
    >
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
          <div className="flex items-center justify-between mb-8 lg:hidden">
            <div className="space-y-2">
              <Skeleton className="h-6 w-36 shimmer" />
              <Skeleton className="h-3 w-20 shimmer" />
            </div>
            <Skeleton className="h-8 w-20 rounded-full shimmer" />
          </div>

          <div className="hidden lg:flex items-center justify-between mb-8">
            <div className="space-y-2">
              <Skeleton className="h-7 w-40 shimmer" />
              <Skeleton className="h-3 w-24 shimmer" />
            </div>
            <Skeleton className="h-9 w-36 rounded-full shimmer" />
          </div>

          <div className="flex gap-10">
            <aside className="hidden lg:block w-[260px] shrink-0">
              <div className="sticky top-24 space-y-6">
                <Skeleton className="h-4 w-20 shimmer" />
                {Array.from({ length: 5 }).map((_, group) => (
                  <div key={group} className="space-y-3">
                    <Skeleton className="h-3 w-24 shimmer" />
                    {Array.from({ length: 4 }).map((_, row) => (
                      <div key={row} className="flex items-center gap-2">
                        <Skeleton className="h-4 w-4 rounded shimmer" />
                        <Skeleton className="h-3 w-28 shimmer" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </aside>

            <div className="flex-1 min-w-0">
              <Skeleton className="h-3 w-24 mb-4 shimmer" />
              <ProductGridSkeleton count={9} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
