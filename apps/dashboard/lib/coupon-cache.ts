import {
  dashboardStoreKey,
  dashboardStorePathMatcher,
  type DashboardParams,
} from "@/lib/dashboard-cache";
import type { OptimisticPatch } from "@/lib/optimistic";
import type {
  CouponDiscountType,
  CouponListItem,
  CouponListPage,
  CouponScope,
  CouponStatus,
  CouponStatusFilter,
  CouponTargetCategory,
  CouponTargetVariant,
} from "@/lib/dashboard-types";

export interface CouponListFilters {
  page: number;
  limit: number;
  status: CouponStatusFilter;
  search?: string;
}

export interface CouponWriteInput {
  name: string;
  code: string;
  description?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount?: number | null;
  scope: CouponScope;
  categoryIds: string[];
  variantIds: string[];
  startsAt: string | null;
  endsAt: string | null;
}

interface ParsedCouponListQuery {
  page: number;
  limit: number;
  status: CouponStatusFilter;
  search: string;
}

const COUPON_STATUSES: CouponStatusFilter[] = [
  "ALL",
  "ACTIVE",
  "SCHEDULED",
  "EXPIRED",
  "INACTIVE",
];

const STATUS_SUMMARY_KEY: Record<
  CouponStatus,
  "active" | "scheduled" | "expired" | "inactive"
> = {
  ACTIVE: "active",
  SCHEDULED: "scheduled",
  EXPIRED: "expired",
  INACTIVE: "inactive",
};

const round2 = (value: number) => Math.round(value * 100) / 100;
const clampCount = (value: number) => Math.max(0, value);

let temporarySequence = 0;

export function temporaryCouponId() {
  temporarySequence += 1;
  return `optimistic-coupon-${Date.now()}-${temporarySequence}`;
}

export function isTemporaryCouponId(id: string) {
  return id.startsWith("optimistic-coupon-");
}

export function couponListParams(
  filters: CouponListFilters,
): DashboardParams {
  const search = filters.search?.trim();
  return {
    page: filters.page,
    limit: filters.limit,
    status: filters.status,
    ...(search ? { search } : {}),
  };
}

export function couponListKey(storeId: string, filters: CouponListFilters) {
  return dashboardStoreKey(
    storeId,
    "/dashboard/coupons",
    couponListParams(filters),
  );
}

export function couponStatsKey(
  storeId: string,
  couponId: string,
  filters: { productPage: number; orderPage: number; limit: number },
) {
  return dashboardStoreKey(
    storeId,
    `/dashboard/coupons/${encodeURIComponent(couponId)}/stats`,
    {
      productPage: filters.productPage,
      orderPage: filters.orderPage,
      limit: filters.limit,
    },
  );
}

export function couponListMatcher(storeId: string) {
  return dashboardStorePathMatcher(storeId, "/dashboard/coupons");
}

function parseCouponListQuery(key: string): ParsedCouponListQuery {
  const queryIndex = key.indexOf("?");
  const params = new URLSearchParams(
    queryIndex === -1 ? "" : key.slice(queryIndex + 1),
  );
  const rawPage = Number(params.get("page"));
  const rawLimit = Number(params.get("limit"));
  const rawStatus = params.get("status")?.trim().toUpperCase() ?? "";
  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(50, Math.floor(rawLimit))
      : 10;
  const status = COUPON_STATUSES.includes(rawStatus as CouponStatusFilter)
    ? (rawStatus as CouponStatusFilter)
    : "ALL";
  const search = params.get("search")?.trim().toLowerCase() ?? "";

  return { page, limit, status, search };
}

function parseTimestamp(value: string | null) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function computeCouponStatus(
  coupon: Pick<CouponListItem, "isActive" | "startsAt" | "endsAt">,
  now = new Date(),
): CouponStatus {
  if (!coupon.isActive) return "INACTIVE";
  const nowTime = now.getTime();
  const startsAt = parseTimestamp(coupon.startsAt);
  const endsAt = parseTimestamp(coupon.endsAt);
  if (startsAt !== null && startsAt > nowTime) return "SCHEDULED";
  if (endsAt !== null && endsAt < nowTime) return "EXPIRED";
  return "ACTIVE";
}

function matchesStatusFilter(
  coupon: Pick<CouponListItem, "isActive" | "startsAt" | "endsAt">,
  status: CouponStatusFilter,
  now: Date,
) {
  if (status === "ALL") return true;
  if (status === "INACTIVE") return !coupon.isActive;
  if (!coupon.isActive) return false;

  const nowTime = now.getTime();
  const startsAt = parseTimestamp(coupon.startsAt);
  const endsAt = parseTimestamp(coupon.endsAt);

  if (status === "SCHEDULED") {
    return startsAt !== null && startsAt > nowTime;
  }
  if (status === "EXPIRED") {
    return endsAt !== null && endsAt < nowTime;
  }
  return (
    (startsAt === null || startsAt <= nowTime) &&
    (endsAt === null || endsAt >= nowTime)
  );
}

function matchesCouponQuery(
  coupon: CouponListItem,
  query: ParsedCouponListQuery,
  now: Date,
) {
  if (!matchesStatusFilter(coupon, query.status, now)) return false;
  if (!query.search) return true;
  const haystack = [
    coupon.name,
    coupon.code,
    coupon.description ?? "",
  ]
    .join("\n")
    .toLowerCase();
  return haystack.includes(query.search);
}

function cloneSummary(summary: CouponListPage["summary"]) {
  return { ...summary };
}

function adjustStatusCount(
  summary: CouponListPage["summary"],
  status: CouponStatus,
  delta: number,
) {
  const key = STATUS_SUMMARY_KEY[status];
  summary[key] = clampCount(summary[key] + delta);
}

function withDerivedPage(
  current: CouponListPage,
  query: ParsedCouponListQuery,
  coupons: CouponListItem[],
  total: number,
  summary: CouponListPage["summary"],
): CouponListPage {
  return {
    ...current,
    coupons,
    total: clampCount(total),
    totalPages: Math.ceil(clampCount(total) / query.limit),
    summary,
  };
}

export function upsertCouponInList(
  key: string,
  current: CouponListPage | undefined,
  coupon: CouponListItem,
  previous: CouponListItem | null = null,
  now = new Date(),
): CouponListPage | undefined {
  if (!current) return current;
  const query = parseCouponListQuery(key);
  const previousMatches = previous
    ? matchesCouponQuery(previous, query, now)
    : false;
  const nextMatches = matchesCouponQuery(coupon, query, now);
  const total =
    current.total + (nextMatches ? 1 : 0) - (previousMatches ? 1 : 0);
  const summary = cloneSummary(current.summary);

  if (previous) {
    adjustStatusCount(summary, computeCouponStatus(previous, now), -1);
    adjustStatusCount(summary, computeCouponStatus(coupon, now), 1);
  } else {
    summary.total += 1;
    adjustStatusCount(summary, computeCouponStatus(coupon, now), 1);
  }

  let coupons = current.coupons;
  if (previous) {
    const existingIndex = current.coupons.findIndex(
      (entry) => entry.id === previous.id || entry.id === coupon.id,
    );
    if (existingIndex >= 0) {
      coupons = nextMatches
        ? current.coupons.map((entry, index) =>
            index === existingIndex ? coupon : entry,
          )
        : current.coupons.filter((_, index) => index !== existingIndex);
    } else if (nextMatches && !previousMatches && query.page === 1) {
      coupons = [
        coupon,
        ...current.coupons.filter((entry) => entry.id !== coupon.id),
      ].slice(0, query.limit);
    }
  } else if (nextMatches && query.page === 1) {
    coupons = [
      coupon,
      ...current.coupons.filter((entry) => entry.id !== coupon.id),
    ].slice(0, query.limit);
  }

  return withDerivedPage(current, query, coupons, total, summary);
}

export function replaceOptimisticCouponInList(
  key: string,
  current: CouponListPage | undefined,
  optimistic: CouponListItem,
  authoritative: CouponListItem,
  now = new Date(),
): CouponListPage | undefined {
  if (!current) return current;
  const query = parseCouponListQuery(key);
  const optimisticMatches = matchesCouponQuery(optimistic, query, now);
  const authoritativeMatches = matchesCouponQuery(
    authoritative,
    query,
    now,
  );
  const total =
    current.total +
    (authoritativeMatches ? 1 : 0) -
    (optimisticMatches ? 1 : 0);
  const summary = cloneSummary(current.summary);

  adjustStatusCount(summary, computeCouponStatus(optimistic, now), -1);
  adjustStatusCount(summary, computeCouponStatus(authoritative, now), 1);
  summary.orders = clampCount(
    summary.orders + authoritative.orders - optimistic.orders,
  );
  summary.units = clampCount(
    summary.units + authoritative.units - optimistic.units,
  );
  summary.discountAmount = Math.max(
    0,
    round2(
      summary.discountAmount +
        authoritative.discountAmount -
        optimistic.discountAmount,
    ),
  );

  const existingIndex = current.coupons.findIndex(
    (entry) =>
      entry.id === optimistic.id || entry.id === authoritative.id,
  );
  let coupons: CouponListItem[];

  if (!authoritativeMatches) {
    coupons = current.coupons.filter(
      (entry) =>
        entry.id !== optimistic.id && entry.id !== authoritative.id,
    );
  } else if (existingIndex >= 0) {
    coupons = [
      ...current.coupons
        .slice(0, existingIndex)
        .filter(
          (entry) =>
            entry.id !== optimistic.id && entry.id !== authoritative.id,
        ),
      authoritative,
      ...current.coupons
        .slice(existingIndex + 1)
        .filter(
          (entry) =>
            entry.id !== optimistic.id && entry.id !== authoritative.id,
        ),
    ];
  } else if (query.page === 1) {
    coupons = [
      authoritative,
      ...current.coupons.filter(
        (entry) =>
          entry.id !== optimistic.id && entry.id !== authoritative.id,
      ),
    ].slice(0, query.limit);
  } else {
    coupons = current.coupons.filter(
      (entry) =>
        entry.id !== optimistic.id && entry.id !== authoritative.id,
    );
  }

  return withDerivedPage(current, query, coupons, total, summary);
}

export function removeCouponFromList(
  key: string,
  current: CouponListPage | undefined,
  coupon: CouponListItem,
  now = new Date(),
): CouponListPage | undefined {
  if (!current) return current;
  const query = parseCouponListQuery(key);
  const existedInQuery = matchesCouponQuery(coupon, query, now);
  const total = current.total - (existedInQuery ? 1 : 0);
  const summary = cloneSummary(current.summary);

  summary.total = clampCount(summary.total - 1);
  adjustStatusCount(summary, computeCouponStatus(coupon, now), -1);
  summary.orders = clampCount(summary.orders - coupon.orders);
  summary.units = clampCount(summary.units - coupon.units);
  summary.discountAmount = Math.max(
    0,
    round2(summary.discountAmount - coupon.discountAmount),
  );

  const coupons = current.coupons.filter((entry) => entry.id !== coupon.id);
  return withDerivedPage(current, query, coupons, total, summary);
}

export function buildOptimisticCoupon(
  input: CouponWriteInput,
  options: {
    storeId: string;
    existing?: CouponListItem | null;
    categories?: CouponTargetCategory[];
    variants?: CouponTargetVariant[];
    now?: Date;
    id?: string;
  },
): CouponListItem {
  const now = options.now ?? new Date();
  const existing = options.existing ?? null;
  const categorySource = options.categories ?? existing?.categories ?? [];
  const variantSource = options.variants ?? existing?.variants ?? [];
  const categoryMap = new Map(
    categorySource.map((category) => [category.id, category]),
  );
  const variantMap = new Map(
    variantSource.map((variant) => [variant.id, variant]),
  );
  const categories =
    input.scope === "CATEGORIES"
      ? [...new Set(input.categoryIds)]
          .map((id) => categoryMap.get(id))
          .filter(
            (category): category is CouponTargetCategory =>
              Boolean(category),
          )
      : [];
  const variants =
    input.scope === "VARIANTS"
      ? [...new Set(input.variantIds)]
          .map((id) => variantMap.get(id))
          .filter(
            (variant): variant is CouponTargetVariant => Boolean(variant),
          )
      : [];
  const isActive = existing?.isActive ?? true;
  const startsAt = input.startsAt;
  const endsAt = input.endsAt;

  return {
    id: options.id ?? existing?.id ?? temporaryCouponId(),
    name: input.name.trim() || existing?.name || "Coupon",
    code: input.code.trim().toUpperCase(),
    description: input.description?.trim() || null,
    discountType: input.discountType,
    discountValue: input.discountValue,
    maxDiscountAmount:
      input.discountType === "PERCENTAGE"
        ? (input.maxDiscountAmount ?? null)
        : null,
    scope: input.scope,
    isActive,
    startsAt,
    endsAt,
    createdAt: existing?.createdAt ?? now.toISOString(),
    status: computeCouponStatus({ isActive, startsAt, endsAt }, now),
    categories,
    variants,
    orders: existing?.orders ?? 0,
    units: existing?.units ?? 0,
    discountAmount: existing?.discountAmount ?? 0,
  };
}

export function setCouponActive(
  coupon: CouponListItem,
  isActive: boolean,
  now = new Date(),
): CouponListItem {
  return {
    ...coupon,
    isActive,
    status: computeCouponStatus({ ...coupon, isActive }, now),
  };
}

export function mergeCouponResult(
  result: CouponListItem,
  previous?: CouponListItem | null,
): CouponListItem {
  if (!previous) return result;
  return {
    ...result,
    orders: previous.orders,
    units: previous.units,
    discountAmount: previous.discountAmount,
  };
}

export function couponUpsertPatch<TResult>(
  storeId: string,
  optimistic: CouponListItem,
  previous: CouponListItem | null,
  resolveResult: (result: TResult) => CouponListItem,
): OptimisticPatch<CouponListPage, TResult> {
  return {
    match: couponListMatcher(storeId),
    optimisticData: (current, key) =>
      upsertCouponInList(key, current, optimistic, previous),
    reconcile: (current, result, key) =>
      replaceOptimisticCouponInList(
        key,
        current,
        optimistic,
        resolveResult(result),
      ),
  };
}

export function couponDeletePatch(
  storeId: string,
  coupon: CouponListItem,
): OptimisticPatch<CouponListPage, unknown> {
  return {
    match: couponListMatcher(storeId),
    optimisticData: (current, key) =>
      removeCouponFromList(key, current, coupon),
  };
}
