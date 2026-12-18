import { Skeleton } from "@/components/ui/skeleton";

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col border border-foreground/10 rounded-2xl overflow-hidden bg-card">
      <Skeleton className="aspect-square rounded-none shimmer" />
      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Skeleton className="h-5 w-5 rounded-md shimmer" />
          <Skeleton className="h-3 w-24 shimmer" />
        </div>
        <Skeleton className="h-4 w-full mb-2 shimmer" />
        <Skeleton className="h-4 w-2/3 mb-3 shimmer" />
        <div className="mt-auto flex items-center justify-between pt-2">
          <Skeleton className="h-5 w-20 shimmer" />
          <Skeleton className="h-3 w-10 shimmer" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function FilterSidebarSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-20 mb-5 shimmer" />
      {Array.from({ length: 5 }).map((_, group) => (
        <div
          key={group}
          className="border-b border-foreground/10 pb-5 mb-5 last:border-0 last:mb-0 last:pb-0"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-24 shimmer" />
            <Skeleton className="h-4 w-4 rounded shimmer" />
          </div>
          <div className="mt-4 space-y-3">
            {Array.from({ length: group === 0 ? 2 : 4 }).map((_, row) => (
              <div key={row} className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded shimmer" />
                <Skeleton className="h-3 w-28 shimmer" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SearchSuggestionsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="divide-y divide-foreground/5 p-2">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 p-3">
          <Skeleton className="h-9 w-9 rounded-full shrink-0 shimmer" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-3/4 rounded shimmer" />
            <Skeleton className="h-3 w-1/3 rounded shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StoreCardSkeleton() {
  return (
    <div className="w-[300px] shrink-0 border border-foreground/10 rounded-2xl overflow-hidden bg-card">
      <Skeleton className="h-28 rounded-none shimmer" />
      <div className="p-5 -mt-8 relative">
        <Skeleton className="h-14 w-14 rounded-xl border-4 border-card shimmer" />
        <Skeleton className="h-4 w-32 mt-3 shimmer" />
        <Skeleton className="h-3 w-20 mt-2 shimmer" />
        <Skeleton className="h-8 w-full mt-4 rounded-full shimmer" />
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="max-w-[1400px] mx-auto px-6 lg:px-12 pt-28 pb-20">
      <Skeleton className="h-3 w-64 mb-8 shimmer" />
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16">
        <div>
          <Skeleton className="aspect-square w-full rounded-2xl shimmer" />
          <div className="grid grid-cols-5 gap-3 mt-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="aspect-square rounded-xl shimmer" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <Skeleton className="h-3 w-24 shimmer" />
          <Skeleton className="h-8 w-3/4 shimmer" />
          <Skeleton className="h-4 w-40 shimmer" />
          <Skeleton className="h-9 w-32 shimmer" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-20 rounded-full shimmer" />
            ))}
          </div>
          <Skeleton className="h-12 w-full rounded-full shimmer" />
          <Skeleton className="h-24 w-full rounded-2xl shimmer" />
        </div>
      </div>
      <div className="mt-12 space-y-3">
        <Skeleton className="h-4 w-40 shimmer" />
        <Skeleton className="h-3 w-full shimmer" />
        <Skeleton className="h-3 w-11/12 shimmer" />
        <Skeleton className="h-3 w-4/5 shimmer" />
      </div>
    </div>
  );
}

export function BentoHeroSkeleton() {
  return (
    <section className="py-8 lg:py-12">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 lg:gap-5 lg:auto-rows-[248px]">
        <div className="md:col-span-2 lg:col-span-6 lg:row-span-2 min-h-[360px] lg:min-h-0">
          <Skeleton className="h-full w-full rounded-2xl shimmer" />
        </div>
        <div className="lg:col-span-3 min-h-[248px]">
          <Skeleton className="h-full w-full rounded-2xl shimmer" />
        </div>
        <div className="lg:col-span-3 min-h-[248px]">
          <Skeleton className="h-full w-full rounded-2xl shimmer" />
        </div>
        <div className="lg:col-span-3 min-h-[248px]">
          <Skeleton className="h-full w-full rounded-2xl shimmer" />
        </div>
        <div className="lg:col-span-3 min-h-[248px]">
          <Skeleton className="h-full w-full rounded-2xl shimmer" />
        </div>
      </div>
    </section>
  );
}
