import {
  dashboardStorePathMatcher,
  type DashboardParams,
} from "@/lib/dashboard-cache";
import type { OptimisticPatch } from "@/lib/optimistic";
import type {
  DiscountCatalog,
  DiscountVariant,
} from "@/lib/dashboard-types";

export interface DiscountListFilters {
  page: number;
  limit: number;
  search?: string;
}

const roundTwo = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export function discountListParams(
  filters: DiscountListFilters,
): DashboardParams {
  const search = filters.search?.trim();
  return {
    page: filters.page,
    limit: filters.limit,
    ...(search ? { search } : {}),
  };
}

export function discountListMatcher(storeId: string) {
  return dashboardStorePathMatcher(storeId, "/dashboard/discounts");
}

export function buildOptimisticDiscountVariant(
  base: DiscountVariant,
  prices: { actualPrice: number; sellingPrice: number },
): DiscountVariant {
  const actualPrice = roundTwo(prices.actualPrice);
  const sellingPrice = roundTwo(prices.sellingPrice);
  return {
    ...base,
    actualPrice,
    sellingPrice,
    discountPercent:
      actualPrice <= 0
        ? 0
        : Math.max(
            0,
            roundTwo(((actualPrice - sellingPrice) / actualPrice) * 100),
          ),
  };
}

export function replaceDiscountVariantInCatalog(
  current: DiscountCatalog | undefined,
  variant: DiscountVariant,
): DiscountCatalog | undefined {
  if (!current) return current;
  let changed = false;
  const groups = current.groups.map((group) => {
    if (!group.variants.some((entry) => entry.id === variant.id)) {
      return group;
    }
    changed = true;
    return {
      ...group,
      variants: group.variants.map((entry) =>
        entry.id === variant.id ? variant : entry,
      ),
    };
  });
  return changed ? { ...current, groups } : current;
}

export function discountVariantPatch<TResult>(
  storeId: string,
  optimistic: DiscountVariant,
  resolveResult: (result: TResult) => DiscountVariant,
): OptimisticPatch<DiscountCatalog, TResult> {
  return {
    match: discountListMatcher(storeId),
    optimisticData: (current) =>
      replaceDiscountVariantInCatalog(current, optimistic),
    reconcile: (current, result) =>
      replaceDiscountVariantInCatalog(current, resolveResult(result)),
  };
}
