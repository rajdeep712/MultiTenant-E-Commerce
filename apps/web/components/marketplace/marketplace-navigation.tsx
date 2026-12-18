"use client";


import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, Menu, X } from "lucide-react";
import { SmoothInput } from "@/components/ui/smooth-input";
import { cn } from "@/lib/utils";
import { SEARCH_QUERY_EVENT } from "@/lib/search-query";
import { CartButton } from "@/components/cart/cart-button";
import { SearchResults } from "./search-results";
import {
  MarketplaceAuthButtons,
  MarketplaceAuthButtonsMobile,
} from "./marketplace-auth-buttons";

export function MarketplaceNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [query, setQuery] = useState("");

  const closeSearch = () => {
    setSearchFocused(false);
    setIsMobileMenuOpen(false);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    closeSearch();

    if (window.location.pathname === "/search") {
      const next = `/search?q=${encodeURIComponent(trimmed)}`;
      const current = `${window.location.pathname}${window.location.search}`;
      if (current !== next) {
        window.history.pushState(window.history.state, "", next);
      }
      window.dispatchEvent(new Event(SEARCH_QUERY_EVENT));
      return;
    }

    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const syncQueryFromLocation = () => {
      if (window.location.pathname !== "/search") return;
      const nextQuery =
        new URLSearchParams(window.location.search).get("q")?.trim() ?? "";
      setQuery((prev) => (prev === nextQuery ? prev : nextQuery));
    };

    syncQueryFromLocation();
    window.addEventListener("popstate", syncQueryFromLocation);
    window.addEventListener(SEARCH_QUERY_EVENT, syncQueryFromLocation);
    return () => {
      window.removeEventListener("popstate", syncQueryFromLocation);
      window.removeEventListener(SEARCH_QUERY_EVENT, syncQueryFromLocation);
    };
  }, [pathname]);

  return (
    <header
      className={`fixed z-50 transition-all duration-500 ${
        isScrolled ? "top-4 left-4 right-4" : "top-0 left-0 right-0"
      }`}
    >
      <nav
        className={`mx-auto transition-all duration-500 ${
          isScrolled || isMobileMenuOpen
            ? "bg-background/80 backdrop-blur-xl border border-foreground/10 rounded-2xl shadow-lg max-w-[1200px]"
            : "bg-transparent max-w-[1400px]"
        }`}
      >
        <div
          className={`flex items-center gap-4 transition-all duration-500 px-6 lg:px-8 ${
            isScrolled ? "h-14" : "h-20"
          }`}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span
              className={`font-display tracking-tight transition-all duration-500 ${
                isScrolled ? "text-xl" : "text-2xl"
              }`}
            >
              Marketly
            </span>
            <span
              className={`text-muted-foreground font-mono transition-all duration-500 ${
                isScrolled ? "text-[10px] mt-0.5" : "text-xs mt-1"
              }`}
            >
              TM
            </span>
          </Link>

          {/* Search Bar (Desktop) */}
          <div className="hidden md:flex flex-1 max-w-xl mx-auto">
            <form
              onSubmit={submitSearch}
              className={`relative w-full group transition-all duration-300 ${
                searchFocused ? "scale-[1.02]" : ""
              }`}
            >
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground transition-colors group-focus-within:text-foreground z-10" />
              <SmoothInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, stores, brands..."
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                className={`w-full pl-11 pr-4 rounded-full border bg-card/50 backdrop-blur-sm outline-none transition-all duration-300 placeholder:text-muted-foreground focus-visible:bg-card focus-visible:border-foreground/30 focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
                  isScrolled
                    ? "h-9 border-foreground/10 text-sm"
                    : "h-11 border-foreground/15 text-sm"
                }`}
              />
              {searchFocused && (
                <SearchResults term={query} onNavigate={closeSearch} />
              )}
            </form>
          </div>

          {/* Right Side */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <CartButton />
            <MarketplaceAuthButtons isScrolled={isScrolled} />
          </div>

          {/* Mobile: Search + Menu */}
          <div className="flex items-center gap-2 md:hidden ml-auto">
            <CartButton />
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 text-muted-foreground hover:text-foreground"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <div
        className={`md:hidden fixed inset-0 bg-background z-40 transition-all duration-500 ${
          isMobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex flex-col h-full px-8 pt-28 pb-8">
          {/* Mobile Search */}
          <form onSubmit={submitSearch} className="relative mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, stores, brands..."
              enterKeyHint="search"
              className="w-full h-12 pl-11 pr-4 rounded-full border border-foreground/15 bg-card text-sm outline-none focus:border-foreground/30"
            />
            {isMobileMenuOpen && (
              <SearchResults term={query} onNavigate={closeSearch} />
            )}
          </form>

          <div className="flex-1" />

          <div className="pt-8 border-t border-foreground/10">
            <MarketplaceAuthButtonsMobile
              onNavigate={() => setIsMobileMenuOpen(false)}
            />
          </div>
        </div>
      </div>
    </header>
  );
}