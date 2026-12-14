"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Store, Package, Search, Star } from "lucide-react";
import { useInstantSearch } from "@/hooks/use-instant-search";
import { trackEvent } from "@/lib/analytics";
import { formatINR, toHttps } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";

interface SearchResultsProps {
  term: string;
  onNavigate?: () => void;
}

function ResultSkeleton() {
  return (
    <div className="flex items-center gap-3 p-3">
      <Skeleton className="w-12 h-12 rounded-lg shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-3/4 rounded" />
        <Skeleton className="h-3 w-1/2 rounded" />
      </div>
    </div>
  );
}

export function SearchResults({ term, onNavigate }: SearchResultsProps) {
  const trimmed = term.trim();
  const { groups, stores, loading, error, retry } = useInstantSearch(term);
  const hasOpen = trimmed.length >= 2;

  useEffect(() => {
    if (!hasOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onNavigate?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasOpen, onNavigate]);

  if (!hasOpen) return null;

  const navigate = () => onNavigate?.();

  return (
    <div
      onMouseDown={(event) => event.preventDefault()}
      className="absolute top-full left-0 right-0 mt-2 z-50 rounded-2xl border border-foreground/10 bg-card shadow-xl"
    >
      <div className="max-h-[min(60vh,26rem)] overflow-y-auto overscroll-contain">
        {loading && (
          <div className="divide-y divide-foreground/5 p-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <ResultSkeleton key={index} />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-muted-foreground">{error}</p>
            <button
              onClick={retry}
              className="text-xs font-medium underline underline-offset-4 hover:text-foreground"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && groups.length === 0 && stores.length === 0 && (
          <div className="p-8 flex flex-col items-center gap-2 text-center">
            <Search className="w-6 h-6 text-muted-foreground/50" />
            <p className="text-sm">
              No results for <span className="font-medium">“{trimmed}”</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Try a different product, brand, or store name.
            </p>
          </div>
        )}

        {!loading && !error && groups.length > 0 && (
          <div>
            <p className="px-4 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Products
            </p>
            <ul className="divide-y divide-foreground/5">
              {groups.map((group) => (
                <li key={group.slug}>
                  <Link
                    href={`/products/${group.slug}`}
                    onClick={() => {
                      trackEvent({
                        storeId: group.store.id,
                        type: "PRODUCT_CLICK",
                        channel: "MARKETPLACE",
                        productGroupId: group.groupId,
                        path: `/products/${group.slug}`,
                      });
                      navigate();
                    }}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent/60"
                  >
                    {group.image ? (
                      <img
                        src={toHttps(group.image)}
                        alt={group.title}
                        className="w-12 h-12 rounded-lg object-cover bg-background shrink-0"
                      />
                    ) : (
                      <span className="w-12 h-12 rounded-lg bg-accent flex items-center justify-center shrink-0">
                        <Package className="w-5 h-5 text-muted-foreground" />
                      </span>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{group.title}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {group.brand}
                        {group.category?.name
                          ? ` · ${group.category.name}`
                          : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold">
                        {formatINR(group.price)}
                      </p>
                      {group.totalReviews > 0 && (
                        <p className="text-xs text-muted-foreground flex items-center justify-end gap-1">
                          <Star className="w-3 h-3 fill-foreground/70 text-foreground/70" />
                          {group.rating.toFixed(1)}
                          <span>({group.totalReviews})</span>
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!loading && !error && stores.length > 0 && (
          <div className="border-t border-foreground/5">
            <p className="px-4 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Stores
            </p>
            <ul className="divide-y divide-foreground/5">
              {stores.map((store) => (
                <li key={store.slug}>
                  <Link
                    href={`/store/${store.slug}?ref=marketly`}
                    onClick={onNavigate}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-accent/50 transition-colors"
                  >
                    {store.logo ? (
                      <img
                        src={toHttps(store.logo)}
                        alt={store.name}
                        className="w-12 h-12 rounded-lg object-cover bg-background shrink-0"
                      />
                    ) : (
                      <span className="w-12 h-12 rounded-lg bg-accent flex items-center justify-center shrink-0">
                        <Store className="w-5 h-5 text-muted-foreground" />
                      </span>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{store.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {store.productCount === 1
                          ? "1 product"
                          : `${store.productCount} products`}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}