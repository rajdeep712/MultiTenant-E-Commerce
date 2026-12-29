import {
  dashboardStorePathMatcher,
  type DashboardParams,
} from "@/lib/dashboard-cache";
import type { OptimisticPatch } from "@/lib/optimistic";
import { deriveStockStatus } from "@/lib/stock-status";
import type {
  ProductCategoryOption,
  ProductListPage,
  ProductListStatus,
  ProductVariantRow,
  VariantSizeStock,
} from "@/lib/dashboard-types";

export interface ProductListFilters {
  page: number;
  limit: number;
  tab: string;
  search?: string;
  categoryId?: string;
  brand?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface ProductRowUpdateInput {
  title: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  categoryGroupName: string | null;
  variantValue: string;
  sellingPrice: number;
  actualPrice: number;
  quantity: number;
  lowStockThreshold: number;
  status: "DRAFT" | "PUBLISHED";
  sizes: VariantSizeStock[];
}

export interface ProductTransition {
  previous: ProductVariantRow;
  next: ProductVariantRow | null;
  preserveSearch?: boolean;
}

interface ParsedProductListQuery {
  page: number;
  limit: number;
  status?: ProductListStatus;
  search: string;
  categoryId: string;
  brand: string;
  minPrice?: number;
  maxPrice?: number;
}

const PRODUCT_STATUSES: ProductListStatus[] = [
  "PUBLISHED",
  "DRAFT",
  "OUT_OF_STOCK",
  "ARCHIVED",
];

export function productListParams(
  filters: ProductListFilters,
): DashboardParams {
  const search = filters.search?.trim().slice(0, 120);
  const tab = filters.tab.toUpperCase();
  const params: DashboardParams = {
    page: filters.page,
    limit: filters.limit,
  };
  if (PRODUCT_STATUSES.includes(tab as ProductListStatus)) {
    params.status = tab;
  }
  if (search) params.search = search;
  if (filters.categoryId && filters.categoryId !== "All") {
    params.categoryId = filters.categoryId;
  }
  if (filters.brand && filters.brand !== "All") {
    params.brand = filters.brand;
  }
  const minPrice = filters.minPrice?.trim();
  if (minPrice) {
    const value = Number(minPrice);
    if (Number.isFinite(value)) params.minPrice = value;
  }
  const maxPrice = filters.maxPrice?.trim();
  if (maxPrice) {
    const value = Number(maxPrice);
    if (Number.isFinite(value)) params.maxPrice = value;
  }
  return params;
}

export function productListMatcher(storeId: string) {
  return dashboardStorePathMatcher(storeId, "/dashboard/products");
}

export function revalidateDashboardPathPatch<TData = any>(
  storeId: string,
  path: string,
): OptimisticPatch<TData, unknown> {
  return {
    match: dashboardStorePathMatcher(storeId, path),
    optimisticData: (current) => current,
  };
}

function parseProductListQuery(key: string): ParsedProductListQuery {
  const queryIndex = key.indexOf("?");
  const params = new URLSearchParams(
    queryIndex === -1 ? "" : key.slice(queryIndex + 1),
  );
  const rawPage = Number(params.get("page"));
  const rawLimit = Number(params.get("limit"));
  const rawStatus = params.get("status")?.toUpperCase() as
    | ProductListStatus
    | undefined;
  const rawMinPrice = params.get("minPrice");
  const rawMaxPrice = params.get("maxPrice");
  const minPrice =
    rawMinPrice !== null && rawMinPrice.trim() !== ""
      ? Number(rawMinPrice)
      : undefined;
  const maxPrice =
    rawMaxPrice !== null && rawMaxPrice.trim() !== ""
      ? Number(rawMaxPrice)
      : undefined;

  return {
    page:
      Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
    limit:
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(50, Math.floor(rawLimit))
        : 10,
    status:
      rawStatus && PRODUCT_STATUSES.includes(rawStatus)
        ? rawStatus
        : undefined,
    search: (params.get("search") ?? "").trim().slice(0, 120).toLowerCase(),
    categoryId: params.get("categoryId") ?? "",
    brand: params.get("brand") ?? "",
    minPrice:
      minPrice !== undefined && Number.isFinite(minPrice)
        ? minPrice
        : undefined,
    maxPrice:
      maxPrice !== undefined && Number.isFinite(maxPrice)
        ? maxPrice
        : undefined,
  };
}

function matchesSearchText(row: ProductVariantRow, search: string) {
  return [
    row.name,
    row.sku,
    ...row.sizes.map((size) => size.sku),
    row.title,
    row.brand,
  ]
    .join("\n")
    .toLowerCase()
    .includes(search);
}

function matchesBaseFilters(
  row: ProductVariantRow,
  query: ParsedProductListQuery,
  assumedSearchMatch: boolean,
) {
  if (query.categoryId && row.categoryId !== query.categoryId) return false;
  if (query.brand && row.brand !== query.brand) return false;
  if (query.minPrice !== undefined && row.price < query.minPrice) return false;
  if (query.maxPrice !== undefined && row.price > query.maxPrice) return false;
  if (
    query.search &&
    !assumedSearchMatch &&
    !matchesSearchText(row, query.search)
  ) {
    return false;
  }
  return true;
}

function compareCreatedDesc(
  left: ProductVariantRow,
  right: ProductVariantRow,
) {
  return Date.parse(right.createdAt) - Date.parse(left.createdAt);
}

export function applyProductTransitions(
  key: string,
  current: ProductListPage | undefined,
  transitions: ProductTransition[],
): ProductListPage | undefined {
  if (!current) return current;
  const query = parseProductListQuery(key);
  const counts = { ...current.counts };
  const adjust = (status: ProductListStatus, delta: number) => {
    counts[status] = Math.max(0, counts[status] + delta);
  };
  const adjustAll = (delta: number) => {
    counts.all = Math.max(0, counts.all + delta);
  };

  let total = current.total;
  let products = current.products;
  const unique = new Map<string, ProductTransition>();
  for (const transition of transitions) {
    unique.set(transition.previous.id, transition);
  }

  for (const transition of unique.values()) {
    const { previous, next } = transition;
    const visibleIndex = products.findIndex(
      (row) => row.id === previous.id,
    );
    const wasSearchMatch =
      !query.search ||
      matchesSearchText(previous, query.search) ||
      visibleIndex >= 0;
    const nextSearchMatch = !next
      ? false
      : !query.search ||
        matchesSearchText(next, query.search) ||
        (Boolean(transition.preserveSearch) && wasSearchMatch);

    const previousInBase = matchesBaseFilters(
      previous,
      query,
      wasSearchMatch,
    );
    const nextInBase = next
      ? matchesBaseFilters(next, query, nextSearchMatch)
      : false;

    if (previousInBase && !nextInBase) {
      adjust(previous.status, -1);
      adjustAll(-1);
    } else if (!previousInBase && nextInBase && next) {
      adjust(next.status, 1);
      adjustAll(1);
    } else if (
      previousInBase &&
      nextInBase &&
      next &&
      previous.status !== next.status
    ) {
      adjust(previous.status, -1);
      adjust(next.status, 1);
    }

    const previousActive =
      previousInBase &&
      (!query.status || previous.status === query.status);
    const nextActive =
      Boolean(next) &&
      nextInBase &&
      (!query.status || next?.status === query.status);
    total += (nextActive ? 1 : 0) - (previousActive ? 1 : 0);

    if (!next || !nextActive) {
      if (visibleIndex >= 0) {
        products = products.filter((row) => row.id !== previous.id);
      }
      continue;
    }

    if (visibleIndex >= 0) {
      products = products.map((row) =>
        row.id === next.id ? next : row,
      );
      continue;
    }

    if (!previousActive && query.page === 1) {
      products = [next, ...products]
        .sort(compareCreatedDesc)
        .slice(0, query.limit);
    }
  }

  total = Math.max(0, total);
  return {
    ...current,
    products,
    total,
    totalPages: Math.ceil(total / query.limit),
    counts,
  };
}

export function productTransitionsPatch<TResult = unknown>(
  storeId: string,
  transitions: ProductTransition[],
): OptimisticPatch<ProductListPage, TResult> {
  return {
    match: productListMatcher(storeId),
    optimisticData: (current, key) =>
      applyProductTransitions(key, current, transitions),
  };
}

export function productDeletePatch<TResult = { deleted: number }>(
  storeId: string,
  rows: ProductVariantRow[],
): OptimisticPatch<ProductListPage, TResult> {
  return productTransitionsPatch<TResult>(
    storeId,
    rows.map((previous) => ({
      previous,
      next: null,
      preserveSearch: true,
    })),
  );
}

export function applyProductArchive(
  row: ProductVariantRow,
  archived: boolean,
): ProductVariantRow {
  return {
    ...row,
    status: archived ? "ARCHIVED" : "DRAFT",
  };
}

export function applyProductStatus(
  row: ProductVariantRow,
  status: ProductListStatus,
): ProductVariantRow {
  if (status === "ARCHIVED") {
    return { ...row, status: "ARCHIVED" };
  }
  if (status === "DRAFT") {
    return { ...row, status: "DRAFT" };
  }
  if (status === "OUT_OF_STOCK") {
    return { ...row, status: "OUT_OF_STOCK", variantStatus: "OUT_OF_STOCK" };
  }
  const variantStatus = deriveStockStatus(
    row.stock,
    row.lowStockThreshold,
  );
  return {
    ...row,
    variantStatus,
    status:
      variantStatus === "OUT_OF_STOCK" ? "OUT_OF_STOCK" : "PUBLISHED",
  };
}

export function productCategoryPatch<TResult = { updated: number }>(
  storeId: string,
  selectedRows: ProductVariantRow[],
  category: Pick<ProductCategoryOption, "id" | "name" | "parentName">,
): OptimisticPatch<ProductListPage, TResult> {
  const affectedGroupIds = new Set(
    selectedRows.map((row) => row.groupId),
  );
  const applyCategory = (
    row: ProductVariantRow,
  ): ProductVariantRow => ({
    ...row,
    categoryId: category.id,
    categoryName: category.name,
    categoryGroupName: category.parentName,
  });

  return {
    match: productListMatcher(storeId),
    optimisticData: (current, key) => {
      if (!current) return current;
      const transitions = new Map<string, ProductTransition>();
      for (const previous of selectedRows) {
        transitions.set(previous.id, {
          previous,
          next: applyCategory(previous),
          preserveSearch: true,
        });
      }
      for (const row of current.products) {
        if (
          affectedGroupIds.has(row.groupId) &&
          !transitions.has(row.id)
        ) {
          transitions.set(row.id, {
            previous: row,
            next: applyCategory(row),
            preserveSearch: true,
          });
        }
      }
      return applyProductTransitions(
        key,
        current,
        Array.from(transitions.values()),
      );
    },
  };
}

export function buildOptimisticProductRow(
  previous: ProductVariantRow,
  input: ProductRowUpdateInput,
): ProductVariantRow {
  const title = input.title.trim();
  const brand = input.brand.trim();
  const variantValue = input.variantValue.trim();
  const lowStockThreshold = Math.max(
    0,
    Math.trunc(input.lowStockThreshold),
  );
  const quantity = Math.max(0, Math.trunc(input.quantity));
  const variantStatus = deriveStockStatus(quantity, lowStockThreshold);
  const status: ProductListStatus =
    input.status === "DRAFT"
      ? "DRAFT"
      : variantStatus === "OUT_OF_STOCK"
        ? "OUT_OF_STOCK"
        : "PUBLISHED";
  const sizes = input.sizes.map((size) => {
    const sizeQuantity = Math.max(0, Math.trunc(size.quantity));
    const sizeThreshold = Math.max(
      0,
      Math.trunc(size.lowStockThreshold),
    );
    return {
      ...size,
      quantity: sizeQuantity,
      lowStockThreshold: sizeThreshold,
      variantStatus: deriveStockStatus(sizeQuantity, sizeThreshold),
    };
  });

  return {
    ...previous,
    title,
    brand,
    categoryId: input.categoryId,
    categoryName: input.categoryName,
    categoryGroupName: input.categoryGroupName,
    name: `${title}${variantValue ? ` - ${variantValue}` : ""}`,
    variantValue: variantValue || null,
    price: Math.max(0, input.sellingPrice),
    compareAtPrice: Math.max(0, input.actualPrice),
    stock: quantity,
    lowStockThreshold,
    status,
    variantStatus,
    sizes,
  };
}

export function productDetailUpdatePatch<TResult = unknown>(
  storeId: string,
  previous: ProductVariantRow,
  optimistic: ProductVariantRow,
): OptimisticPatch<ProductListPage, TResult> {
  const searchChanged =
    previous.name !== optimistic.name ||
    previous.title !== optimistic.title ||
    previous.brand !== optimistic.brand ||
    previous.sku !== optimistic.sku;

  return {
    match: productListMatcher(storeId),
    optimisticData: (current, key) => {
      if (!current) return current;
      const transitions = new Map<string, ProductTransition>();
      transitions.set(previous.id, {
        previous,
        next: optimistic,
        preserveSearch: !searchChanged,
      });
      for (const row of current.products) {
        if (
          row.id === previous.id ||
          row.groupId !== previous.groupId
        ) {
          continue;
        }
        const nextRow: ProductVariantRow = {
          ...row,
          title: optimistic.title,
          brand: optimistic.brand,
          categoryId: optimistic.categoryId,
          categoryName: optimistic.categoryName,
          categoryGroupName: optimistic.categoryGroupName,
        };
        transitions.set(row.id, {
          previous: row,
          next: nextRow,
          preserveSearch: !searchChanged,
        });
      }
      return applyProductTransitions(
        key,
        current,
        Array.from(transitions.values()),
      );
    },
  };
}
