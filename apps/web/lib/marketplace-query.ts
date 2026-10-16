import type { MarketplaceGroup } from "./marketplace-types";

export type MarketplaceSort =
  | "newest"
  | "price-asc"
  | "price-desc"
  | "rating"
  | "discount";

export interface MarketplaceQuery {
  category: string | null;
  brands: string[];
  minPrice: number | null;
  maxPrice: number | null;
  rating: number | null;
  sale: boolean;
  verified: boolean;
  sort: MarketplaceSort;
}

export const DEFAULT_QUERY: MarketplaceQuery = {
  category: null,
  brands: [],
  minPrice: null,
  maxPrice: null,
  rating: null,
  sale: false,
  verified: false,
  sort: "newest",
};

export const SORT_OPTIONS: { value: MarketplaceSort; label: string }[] = [
  { value: "newest", label: "Newest First" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Best Rated" },
  { value: "discount", label: "Biggest Discount" },
];

const SORTS: MarketplaceSort[] = SORT_OPTIONS.map((option) => option.value);

const parseNumber = (value: string | null): number | null => {
  if (value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export function parseQuery(params: URLSearchParams): MarketplaceQuery {
  const sortRaw = params.get("sort");
  const sort = SORTS.includes(sortRaw as MarketplaceSort)
    ? (sortRaw as MarketplaceSort)
    : DEFAULT_QUERY.sort;

  const brandsRaw = params.get("brands");

  return {
    category:
      params.get("category")?.trim() || DEFAULT_QUERY.category,
    brands: brandsRaw
      ? brandsRaw.split(",").map((brand) => brand.trim()).filter(Boolean)
      : [],
    minPrice: parseNumber(params.get("min")),
    maxPrice: parseNumber(params.get("max")),
    rating: parseNumber(params.get("rating")),
    sale: params.get("sale") === "true",
    verified: params.get("verified") === "true",
    sort,
  };
}

const butq = (q: MarketplaceQuery) => {
  const parts: Record<string, string | number | boolean | undefined> = {};
  if (q.category) parts.category = q.category;
  if (q.brands.length > 0) parts.brands = q.brands.join(",");
  if (q.minPrice != null) parts.min = q.minPrice;
  if (q.maxPrice != null) parts.max = q.maxPrice;
  if (q.rating != null) parts.rating = q.rating;
  if (q.sale) parts.sale = "true";
  if (q.verified) parts.verified = "true";
  if (q.sort !== DEFAULT_QUERY.sort) parts.sort = q.sort;
  return parts;
};

export function serializeQuery(query: MarketplaceQuery): string {
  const parts = butq(query);
  if (Object.keys(parts).length === 0) return "";
  return new URLSearchParams(
    Object.entries(parts).map(([key, value]) => [key, String(value)]),
  ).toString();
}

export function queryKey(query: MarketplaceQuery): string {
  return JSON.stringify(butq(query));
}

const minPriceOf = (group: MarketplaceGroup): number =>
  group.variants.length > 0
    ? Math.min(...group.variants.map((variant) => variant.sellingPrice))
    : 0;

const maxPriceOf = (group: MarketplaceGroup): number =>
  group.variants.length > 0
    ? Math.max(...group.variants.map((variant) => variant.sellingPrice))
    : 0;

const maxDiscountOf = (group: MarketplaceGroup): number =>
  group.variants.reduce(
    (max, variant) => Math.max(max, variant.discountPercent),
    0,
  );

export function matchesQuery(group: MarketplaceGroup, query: MarketplaceQuery): boolean {
  if (query.category && group.category.slug !== query.category) return false;
  if (query.brands.length > 0 && !query.brands.includes(group.brand)) return false;
  if (query.verified && !group.store.verified) return false;

  if (
    (query.minPrice != null || query.maxPrice != null) &&
    !group.variants.some(
      (variant) =>
        variant.sellingPrice >= (query.minPrice ?? Number.NEGATIVE_INFINITY) &&
        variant.sellingPrice <= (query.maxPrice ?? Number.POSITIVE_INFINITY),
    )
  ) {
    return false;
  }

  if (query.rating != null && query.rating > 0 && group.rating < query.rating) {
    return false;
  }

  if (query.sale && maxDiscountOf(group) <= 0) return false;

  return true;
}

export function sortGroups(
  groups: MarketplaceGroup[],
  sort: MarketplaceSort,
): MarketplaceGroup[] {
  switch (sort) {
    case "price-asc":
      return [...groups].sort(
        (a, b) =>
          minPriceOf(a) - minPriceOf(b) || a.groupId.localeCompare(b.groupId),
      );
    case "price-desc":
      return [...groups].sort(
        (a, b) =>
          maxPriceOf(b) - maxPriceOf(a) || b.groupId.localeCompare(a.groupId),
      );
    case "rating":
      return [...groups].sort(
        (a, b) => b.rating - a.rating || b.groupId.localeCompare(a.groupId),
      );
    case "discount":
      return [...groups].sort(
        (a, b) =>
          maxDiscountOf(b) - maxDiscountOf(a) ||
          b.groupId.localeCompare(a.groupId),
      );
    case "newest":
    default:
      return [...groups].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          b.groupId.localeCompare(a.groupId),
      );
  }
}