import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import {
  FilterSidebarSkeleton,
  ProductGridSkeleton,
} from "@/components/marketplace/marketplace-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function SearchLoading() {
  return (
    <main aria-busy="true" className="relative min-h-screen noise-overlay">
      <MarketplaceNavigation />
      <div className="h-24" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-8 lg:py-12">
        <div className="mb-8 space-y-3">
          <Skeleton className="h-3 w-24 shimmer" />
          <Skeleton className="h-8 w-64 shimmer" />
        </div>

        <div className="flex gap-10">
          <aside className="hidden lg:block w-[260px] shrink-0">
            <div className="sticky top-24">
              <FilterSidebarSkeleton />
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <div className="mb-8 flex items-center justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-3 w-24 shimmer" />
              </div>
              <Skeleton className="h-9 w-40 rounded-full shimmer" />
            </div>
            <ProductGridSkeleton count={12} />
          </div>
        </div>
      </div>
    </main>
  );
}
