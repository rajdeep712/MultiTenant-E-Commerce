import {
  dashboardStorePathMatcher,
  type DashboardParams,
} from "@/lib/dashboard-cache";
import type { OptimisticPatch } from "@/lib/optimistic";
import type {
  InventoryPage,
  InventoryRow,
  InventorySort,
  InventoryStockFilter,
} from "@/lib/dashboard-types";

export interface InventoryListFilters {
  page: number;
  limit: number;
  stock: InventoryStockFilter;
  sort: InventorySort;
  search?: string;
  categoryId?: string;
  brand?: string;
}

export interface InventoryUpdateInput {
  quantity: number;
  lowStockThreshold: number;
  sizes?: Array<{
    sizeLabel: string;
    quantity: number;
    lowStockThreshold: number;
  }>;
}

export interface InventoryUpdateResult {
  id: string;
  quantity: number;
  lowStockThreshold: number;
  variantStatus: string;
  updatedAt: string;
  sizes: Array<{
    sku: string;
    sizeLabel: string;
    quantity: number;
    lowStockThreshold: number;
    variantStatus: string;
  }>;
}

interface ParsedInventoryQuery {
  page: number;
  limit: number;
  stock: InventoryStockFilter;
  sort: InventorySort;
  search: string;
  categoryId: string;
  brand: string;
}

const STOCK_FILTERS: InventoryStockFilter[] = ["all", "in", "low", "out"];
const SORTS: InventorySort[] = [
  "updated",
  "stock",
  "stock_desc",
  "name",
  "sales",
];

export function inventoryListParams(
  filters: InventoryListFilters,
): DashboardParams {
  const search = filters.search?.trim();
  const categoryId = filters.categoryId?.trim();
  const brand = filters.brand?.trim();
  return {
    page: filters.page,
    limit: filters.limit,
    stock: filters.stock,
    sort: filters.sort,
    ...(search ? { search } : {}),
    ...(categoryId && categoryId !== "All" ? { categoryId } : {}),
    ...(brand && brand !== "All" ? { brand } : {}),
  };
}

export function inventoryListMatcher(storeId: string) {
  return dashboardStorePathMatcher(storeId, "/dashboard/inventory");
}

function parseInventoryQuery(key: string): ParsedInventoryQuery {
  const queryIndex = key.indexOf("?");
  const params = new URLSearchParams(
    queryIndex === -1 ? "" : key.slice(queryIndex + 1),
  );
  const rawPage = Number(params.get("page"));
  const rawLimit = Number(params.get("limit"));
  const rawStock = params.get("stock") as InventoryStockFilter | null;
  const rawSort = params.get("sort") as InventorySort | null;

  return {
    page:
      Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
    limit:
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(50, Math.floor(rawLimit))
        : 10,
    stock: rawStock && STOCK_FILTERS.includes(rawStock) ? rawStock : "all",
    sort: rawSort && SORTS.includes(rawSort) ? rawSort : "updated",
    search: params.get("search")?.trim().toLowerCase() ?? "",
    categoryId: params.get("categoryId")?.trim() ?? "",
    brand: params.get("brand")?.trim() ?? "",
  };
}

function matchesStockFilter(row: InventoryRow, stock: InventoryStockFilter) {
  if (stock === "in") return row.quantity > row.lowStockThreshold;
  if (stock === "low") {
    return row.quantity > 0 && row.quantity <= row.lowStockThreshold;
  }
  if (stock === "out") return row.quantity <= 0;
  return true;
}

function matchesInventoryQuery(
  row: InventoryRow,
  query: ParsedInventoryQuery,
) {
  if (query.categoryId && row.categoryId !== query.categoryId) return false;
  if (query.brand && row.brand !== query.brand) return false;
  if (query.search) {
    const haystack = [
      row.name,
      row.sku,
      ...row.sizes.map((size) => size.sku),
      row.title,
      row.brand,
      row.categoryName,
    ]
      .join("\n")
      .toLowerCase();
    if (!haystack.includes(query.search)) return false;
  }
  return matchesStockFilter(row, query.stock);
}

function compareInventoryRows(
  left: InventoryRow,
  right: InventoryRow,
  sort: InventorySort,
) {
  const byName = left.name.localeCompare(right.name);
  if (sort === "name") return byName;
  if (sort === "sales") {
    return right.sales - left.sales || byName;
  }
  if (sort === "stock") {
    return left.quantity - right.quantity || byName;
  }
  if (sort === "stock_desc") {
    return right.quantity - left.quantity || byName;
  }
  return (
    Date.parse(right.stockUpdatedAt) - Date.parse(left.stockUpdatedAt) ||
    byName
  );
}

function deriveStockStatus(quantity: number, threshold: number) {
  if (quantity <= 0) return "OUT_OF_STOCK";
  if (quantity <= threshold) return "LOW_STOCK";
  return "IN_STOCK";
}

export function buildOptimisticInventoryRow(
  row: InventoryRow,
  input: InventoryUpdateInput,
  now = new Date(),
): InventoryRow {
  const nested = row.sizes.length > 0;
  const sizes = nested
    ? row.sizes.map((size) => {
        const incoming = input.sizes?.find(
          (entry) => entry.sizeLabel === size.sizeLabel,
        );
        const quantity = Math.max(
          0,
          Math.trunc(incoming?.quantity ?? size.quantity),
        );
        const lowStockThreshold = Math.max(
          0,
          Math.trunc(incoming?.lowStockThreshold ?? size.lowStockThreshold),
        );
        return {
          ...size,
          quantity,
          lowStockThreshold,
          variantStatus: deriveStockStatus(quantity, lowStockThreshold),
        };
      })
    : row.sizes;
  const quantity = nested
    ? sizes.reduce((sum, size) => sum + size.quantity, 0)
    : Math.max(0, Math.trunc(input.quantity));
  const lowStockThreshold = Math.max(
    0,
    Math.trunc(input.lowStockThreshold),
  );

  return {
    ...row,
    quantity,
    lowStockThreshold,
    variantStatus: deriveStockStatus(quantity, lowStockThreshold),
    stockUpdatedAt: now.toISOString(),
    sizes,
  };
}

export function buildInventoryRowFromResult(
  row: InventoryRow,
  result: InventoryUpdateResult,
): InventoryRow {
  return {
    ...row,
    quantity: result.quantity,
    lowStockThreshold: result.lowStockThreshold,
    variantStatus: result.variantStatus,
    stockUpdatedAt: result.updatedAt,
    sizes:
      row.sizes.length > 0
        ? result.sizes.map((size) => ({
            sku:
              size.sku ||
              row.sizes.find((entry) => entry.sizeLabel === size.sizeLabel)
                ?.sku ||
              "",
            sizeLabel: size.sizeLabel,
            quantity: size.quantity,
            lowStockThreshold: size.lowStockThreshold,
            variantStatus: size.variantStatus,
          }))
        : row.sizes,
  };
}

export function applyInventoryVariantChange(
  key: string,
  current: InventoryPage | undefined,
  previous: InventoryRow,
  next: InventoryRow,
): InventoryPage | undefined {
  if (!current) return current;
  const query = parseInventoryQuery(key);
  const previousMatches = matchesInventoryQuery(previous, query);
  const nextMatches = matchesInventoryQuery(next, query);
  const total =
    current.total + (nextMatches ? 1 : 0) - (previousMatches ? 1 : 0);

  const summary = { ...current.summary };
  const quantityDelta = next.quantity - previous.quantity;
  const previousLow =
    previous.quantity > 0 &&
    previous.quantity <= previous.lowStockThreshold;
  const nextLow =
    next.quantity > 0 && next.quantity <= next.lowStockThreshold;
  summary.units = Math.max(0, summary.units + quantityDelta);
  summary.lowStock = Math.max(
    0,
    summary.lowStock + (nextLow ? 1 : 0) - (previousLow ? 1 : 0),
  );
  summary.outOfStock = Math.max(
    0,
    summary.outOfStock +
      (next.quantity <= 0 ? 1 : 0) -
      (previous.quantity <= 0 ? 1 : 0),
  );
  summary.stockValue = Math.max(
    0,
    summary.stockValue + quantityDelta * next.price,
  );

  const existingIndex = current.variants.findIndex(
    (entry) => entry.id === next.id,
  );
  const hadVisible = existingIndex >= 0;
  const withoutRow = current.variants.filter(
    (entry) => entry.id !== next.id,
  );
  let variants = withoutRow;

  if (nextMatches) {
    if (query.page === 1) {
      const shouldInsert =
        hadVisible ||
        !previousMatches ||
        query.sort === "updated" ||
        query.sort === "stock" ||
        query.sort === "stock_desc";
      if (shouldInsert) {
        variants =
          query.sort === "updated"
            ? [next, ...withoutRow].slice(0, query.limit)
            : [next, ...withoutRow]
                .sort((left, right) =>
                  compareInventoryRows(left, right, query.sort),
                )
                .slice(0, query.limit);
      }
    } else if (hadVisible) {
      if (query.sort === "updated") {
        variants = withoutRow;
      } else {
        variants = current.variants.map((entry) =>
          entry.id === next.id ? next : entry,
        );
        if (query.sort === "stock" || query.sort === "stock_desc") {
          variants = [...variants].sort((left, right) =>
            compareInventoryRows(left, right, query.sort),
          );
        }
      }
    }
  }

  return {
    ...current,
    variants,
    total: Math.max(0, total),
    totalPages: Math.ceil(Math.max(0, total) / query.limit),
    summary,
  };
}

export function inventoryVariantPatch<TResult>(
  storeId: string,
  previous: InventoryRow,
  optimistic: InventoryRow,
  resolveResult: (result: TResult) => InventoryRow,
): OptimisticPatch<InventoryPage, TResult> {
  return {
    match: inventoryListMatcher(storeId),
    optimisticData: (current, key) =>
      applyInventoryVariantChange(key, current, previous, optimistic),
    reconcile: (current, result, key) =>
      applyInventoryVariantChange(
        key,
        current,
        optimistic,
        resolveResult(result),
      ),
  };
}
