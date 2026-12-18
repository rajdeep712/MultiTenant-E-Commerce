import type { SearchSort, SearchState } from "./search-types";

export const SEARCH_QUERY_EVENT = "marketly:search-query";

export const SEARCH_SORT_OPTIONS: { value: SearchSort; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "popularity", label: "Popularity" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
];

const SORTS = SEARCH_SORT_OPTIONS.map((option) => option.value);

export const DEFAULT_SEARCH_STATE: SearchState = {
  q: "",
  exact: false,
  category: null,
  brands: [],
  minPrice: null,
  maxPrice: null,
  rating: null,
  sale: false,
  verified: false,
  sort: "relevance",
};

const parseNumber = (value: string | null): number | null => {
  if (value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export function parseSearchState(params: URLSearchParams): SearchState {
  const sortRaw = params.get("sort");
  const sort = SORTS.includes(sortRaw as SearchSort)
    ? (sortRaw as SearchSort)
    : DEFAULT_SEARCH_STATE.sort;

  const brandsRaw = params.get("brands");

  return {
    q: params.get("q")?.trim() ?? "",
    exact: params.get("exact") === "true",
    category: params.get("category")?.trim() || null,
    brands: brandsRaw
      ? [
          ...new Set(
            brandsRaw
              .split(",")
              .map((brand) => brand.trim())
              .filter(Boolean),
          ),
        ]
      : [],
    minPrice: parseNumber(params.get("minPrice") ?? params.get("min")),
    maxPrice: parseNumber(params.get("maxPrice") ?? params.get("max")),
    rating: parseNumber(params.get("rating")),
    sale: params.get("sale") === "true",
    verified: params.get("verified") === "true",
    sort,
  };
}

export function serializeSearchState(state: SearchState): string {
  const params = new URLSearchParams();

  if (state.q) params.set("q", state.q);
  if (state.exact) params.set("exact", "true");
  if (state.category) params.set("category", state.category);
  if (state.brands.length > 0) params.set("brands", state.brands.join(","));
  if (state.minPrice != null) params.set("minPrice", String(state.minPrice));
  if (state.maxPrice != null) params.set("maxPrice", String(state.maxPrice));
  if (state.rating != null) params.set("rating", String(state.rating));
  if (state.sale) params.set("sale", "true");
  if (state.verified) params.set("verified", "true");
  if (state.sort !== DEFAULT_SEARCH_STATE.sort) params.set("sort", state.sort);

  return params.toString();
}

export function searchStateToApiParams(
  state: SearchState,
  cursor: string | null = null,
): Record<string, string> {
  const params: Record<string, string> = { limit: "16" };

  if (state.q) params.q = state.q;
  if (state.exact) params.exact = "true";
  if (state.category) params.category = state.category;
  if (state.brands.length > 0) params.brands = state.brands.join(",");
  if (state.minPrice != null) params.minPrice = String(state.minPrice);
  if (state.maxPrice != null) params.maxPrice = String(state.maxPrice);
  if (state.rating != null) params.rating = String(state.rating);
  if (state.sale) params.sale = "true";
  if (state.verified) params.verified = "true";
  params.sort = state.sort;
  if (cursor) params.cursor = cursor;

  return params;
}
