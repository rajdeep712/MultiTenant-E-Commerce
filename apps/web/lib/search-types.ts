import type { MarketplaceGroup } from "@/lib/marketplace-types";

export type SearchSort =
  | "relevance"
  | "popularity"
  | "price-asc"
  | "price-desc"
  | "newest";

export interface SearchSuggestion {
  label: string;
  query: string;
  category?: string;
}

export interface SearchStoreSuggestion {
  slug: string;
  name: string;
}

export interface SearchSuggestions {
  suggestions: SearchSuggestion[];
  stores: SearchStoreSuggestion[];
}

export interface SearchFacets {
  brands: { name: string; count: number }[];
  categories: { slug: string; name: string; count: number }[];
  priceRange: { min: number; max: number };
}

export interface SearchResponse {
  groups: MarketplaceGroup[];
  facets: SearchFacets;
  query: string;
  originalQuery: string;
  wasCorrected: boolean;
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
  sort: SearchSort;
}

export interface SearchState {
  q: string;
  exact: boolean;
  category: string | null;
  brands: string[];
  minPrice: number | null;
  maxPrice: number | null;
  rating: number | null;
  sale: boolean;
  verified: boolean;
  sort: SearchSort;
}
