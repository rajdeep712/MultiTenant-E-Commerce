"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Store, Search } from "lucide-react";
import { useInstantSearch } from "@/hooks/use-instant-search";
import { SearchSuggestionsSkeleton } from "./marketplace-skeleton";

interface SearchResultsProps {
  term: string;
  onNavigate?: () => void;
}

export function SearchResults({ term, onNavigate }: SearchResultsProps) {
  const trimmed = term.trim();
  const { suggestions, stores, loading, error, retry } =
    useInstantSearch(term);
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
        {loading && <SearchSuggestionsSkeleton count={5} />}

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

        {!loading &&
          !error &&
          suggestions.length === 0 &&
          stores.length === 0 && (
            <div className="p-8 flex flex-col items-center gap-2 text-center">
              <Search className="w-6 h-6 text-muted-foreground/50" />
              <p className="text-sm">
                No results for <span className="font-medium">&quot;{trimmed}&quot;</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Try a different product, brand, or store name.
              </p>
            </div>
          )}

        {!loading && !error && suggestions.length > 0 && (
          <div>
            <p className="px-4 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Suggestions
            </p>
            <ul className="divide-y divide-foreground/5">
              {suggestions.map((suggestion, index) => (
                <li key={`${suggestion.label}-${suggestion.query}-${index}`}>
                  <Link
                    href={`/search?q=${encodeURIComponent(suggestion.query)}`}
                    onClick={navigate}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent/60"
                  >
                    <span className="w-9 h-9 rounded-full bg-accent flex items-center justify-center shrink-0">
                      <Search className="w-4 h-4 text-muted-foreground" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {suggestion.label}
                      </p>
                      {suggestion.category && (
                        <p className="text-xs text-muted-foreground truncate">
                          {suggestion.category}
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
          <div
            className={
              suggestions.length > 0
                ? "border-t border-foreground/5"
                : undefined
            }
          >
            <p className="px-4 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Stores
            </p>
            <ul className="divide-y divide-foreground/5">
              {stores.map((store) => (
                <li key={store.slug}>
                  <Link
                    href={`/store/${store.slug}?ref=marketly`}
                    onClick={navigate}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent/60"
                  >
                    <span className="w-9 h-9 rounded-full bg-accent flex items-center justify-center shrink-0">
                      <Store className="w-4 h-4 text-muted-foreground" />
                    </span>
                    <p className="text-sm font-medium truncate">
                      {store.name}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-foreground/5 px-4 py-2.5 text-xs text-muted-foreground">
        <span>Press Enter to see all results</span>
        <span className="font-mono text-[10px] uppercase tracking-wide truncate max-w-[60%]">
          {trimmed}
        </span>
      </div>
    </div>
  );
}
