import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";
import { enqueueStoreRatingRecompute } from "../queues/storeRating.queue.js";
import { invalidateStoreRatingCaches } from "./catalog-cache.service.js";

export const STORE_RATING_FORMULA_VERSION = 1;

const DAY_MS = 24 * 60 * 60 * 1000;
const REVIEW_WINDOW_DAYS = 365;
const ORDER_WINDOW_DAYS = 180;
const REVIEW_PRIOR_COUNT = 5;
const REVIEW_PRIOR_MEAN = 4;
const OUTCOME_PRIOR_WEIGHT = 10;
const RETURN_HEALTH_PRIOR = 0.95;
const ACCEPTANCE_PRIOR = 0.95;
const CANCELLATION_PRIOR = 0.98;
const MIN_STORE_AGE_DAYS = 10;
const MIN_PUBLISHED_PRODUCTS = 5;
const MIN_DECIDED_ORDERS = 5;

export type StoreRatingStatus = "NEW" | "RATED";

export interface StoreRatingMetrics {
  verifiedReviewCount: number;
  verifiedReviewAverage: number;
  acceptedOrderCount: number;
  manualCancelCount: number;
  nonAcceptanceCount: number;
  deliveredOrderCount: number;
  penalizedReturnOrderCount: number;
  publishedProductCount: number;
}

export interface CalculatedStoreRating {
  score: number;
  displayState: StoreRatingStatus;
  componentProduct: number;
  componentReturnHealth: number;
  componentAcceptance: number;
  componentCancellation: number;
  storeAgeDays: number;
  decidedOrderCount: number;
  reviewCount: number;
  orderCount: number;
}

export interface PublicStoreRating {
  rating: number | null;
  ratingStatus: StoreRatingStatus;
  reviewCount: number;
  orderCount: number;
}

interface RawReviewAggregate {
  review_count: number;
  review_average: number | null;
}

interface RawOrderAggregate {
  accepted_count: number;
  manual_cancel_count: number;
  non_acceptance_count: number;
  delivered_order_count: number;
}

interface RawReturnAggregate {
  penalized_return_order_count: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

const nonNegativeInteger = (value: unknown): number => {
  const parsed = Math.floor(Number(value));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

export const calculateStoreRating = (input: {
  now: Date;
  storeCreatedAt: Date;
  metrics: StoreRatingMetrics;
}): CalculatedStoreRating => {
  const { metrics } = input;
  const verifiedReviewCount = nonNegativeInteger(metrics.verifiedReviewCount);
  const reviewAverage =
    verifiedReviewCount > 0 && Number.isFinite(metrics.verifiedReviewAverage)
      ? clamp(metrics.verifiedReviewAverage, 1, 5)
      : REVIEW_PRIOR_MEAN;

  const acceptedOrderCount = nonNegativeInteger(metrics.acceptedOrderCount);
  const manualCancelCount = nonNegativeInteger(metrics.manualCancelCount);
  const nonAcceptanceCount = nonNegativeInteger(metrics.nonAcceptanceCount);
  const deliveredOrderCount = nonNegativeInteger(metrics.deliveredOrderCount);
  const penalizedReturnOrderCount = Math.min(
    nonNegativeInteger(metrics.penalizedReturnOrderCount),
    deliveredOrderCount,
  );
  const publishedProductCount = nonNegativeInteger(
    metrics.publishedProductCount,
  );

  const componentProduct = clamp(
    (reviewAverage * verifiedReviewCount +
      REVIEW_PRIOR_MEAN * REVIEW_PRIOR_COUNT) /
      (verifiedReviewCount + REVIEW_PRIOR_COUNT),
    1,
    5,
  );

  const componentReturnHealth = clamp(
    ((deliveredOrderCount - penalizedReturnOrderCount) +
      OUTCOME_PRIOR_WEIGHT * RETURN_HEALTH_PRIOR) /
      (deliveredOrderCount + OUTCOME_PRIOR_WEIGHT),
    0,
    1,
  );

  const decidedOrderCount =
    acceptedOrderCount + manualCancelCount + nonAcceptanceCount;

  const componentAcceptance = clamp(
    (acceptedOrderCount + OUTCOME_PRIOR_WEIGHT * ACCEPTANCE_PRIOR) /
      (decidedOrderCount + OUTCOME_PRIOR_WEIGHT),
    0,
    1,
  );

  const componentCancellation = clamp(
    (acceptedOrderCount + OUTCOME_PRIOR_WEIGHT * CANCELLATION_PRIOR) /
      (acceptedOrderCount + manualCancelCount + OUTCOME_PRIOR_WEIGHT),
    0,
    1,
  );

  const score = clamp(
    0.45 * componentProduct +
      0.2 * (1 + 4 * componentReturnHealth) +
      0.2 * (1 + 4 * componentAcceptance) +
      0.15 * (1 + 4 * componentCancellation),
    1,
    5,
  );

  const storeAgeDays = Math.max(
    0,
    Math.floor(
      (input.now.getTime() - input.storeCreatedAt.getTime()) / DAY_MS,
    ),
  );

  const displayState: StoreRatingStatus =
    storeAgeDays >= MIN_STORE_AGE_DAYS &&
    publishedProductCount >= MIN_PUBLISHED_PRODUCTS &&
    decidedOrderCount >= MIN_DECIDED_ORDERS
      ? "RATED"
      : "NEW";

  return {
    score: Math.round(score * 10000) / 10000,
    displayState,
    componentProduct: Math.round(componentProduct * 10000) / 10000,
    componentReturnHealth:
      Math.round(componentReturnHealth * 10000) / 10000,
    componentAcceptance:
      Math.round(componentAcceptance * 10000) / 10000,
    componentCancellation:
      Math.round(componentCancellation * 10000) / 10000,
    storeAgeDays,
    decidedOrderCount,
    reviewCount: verifiedReviewCount,
    orderCount: decidedOrderCount,
  };
};

export const publicStoreRating = (
  snapshot:
    | {
        score: number;
        displayState: string;
        verifiedReviewCount: number;
        acceptedOrderCount: number;
        manualCancelCount: number;
        nonAcceptanceCount: number;
      }
    | null
    | undefined,
): PublicStoreRating => {
  const rated = snapshot?.displayState === "RATED";
  return {
    rating: rated ? round2(Number(snapshot!.score)) : null,
    ratingStatus: rated ? "RATED" : "NEW",
    reviewCount: snapshot?.verifiedReviewCount ?? 0,
    orderCount: snapshot
      ? snapshot.acceptedOrderCount +
        snapshot.manualCancelCount +
        snapshot.nonAcceptanceCount
      : 0,
  };
};

export const queueStoreRatingRecompute = (
  storeId: string,
  reason?: string,
): void => {
  if (!storeId) return;
  void enqueueStoreRatingRecompute(storeId, reason).catch((error) => {
    console.error(
      `Could not enqueue store rating recompute for ${storeId}:`,
      error instanceof Error ? error.message : error,
    );
  });
};

export interface StoreRatingRefreshResult {
  storeId: string;
  changed: boolean;
  snapshot: {
    score: number;
    displayState: StoreRatingStatus;
    componentProduct: number;
    componentReturnHealth: number;
    componentAcceptance: number;
    componentCancellation: number;
    verifiedReviewCount: number;
    deliveredOrderCount: number;
    penalizedReturnOrderCount: number;
    acceptedOrderCount: number;
    manualCancelCount: number;
    nonAcceptanceCount: number;
    publishedProductCount: number;
    storeAgeDays: number;
    formulaVersion: number;
    reviewWindowStartAt: Date;
    orderWindowStartAt: Date;
    computedAt: Date;
  };
}

export const refreshStoreRating = async (
  storeId: string,
  options: { invalidate?: boolean } = {},
): Promise<StoreRatingRefreshResult | null> => {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, slug: true, createdAt: true },
  });
  if (!store) return null;

  const now = new Date();
  const reviewWindowStartAt = new Date(
    now.getTime() - REVIEW_WINDOW_DAYS * DAY_MS,
  );
  const orderWindowStartAt = new Date(
    now.getTime() - ORDER_WINDOW_DAYS * DAY_MS,
  );

  const [existing, reviewRows, orderRows, returnRows, productRows] =
    await Promise.all([
      prisma.storeRatingSnapshot.findUnique({ where: { storeId } }),
      prisma.$queryRaw<RawReviewAggregate[]>(Prisma.sql`
        SELECT
          COUNT(*)::int AS review_count,
          AVG(pr.rating)::float8 AS review_average
        FROM "ProductReview" pr
        JOIN "ProductGroup" pg ON pg.id = pr."productGroupId"
        WHERE pg."storeId" = ${storeId}
          AND pr."createdAt" >= ${reviewWindowStartAt}
          AND pr."isVerifiedPurchase" = true
      `),
      prisma.$queryRaw<RawOrderAggregate[]>(Prisma.sql`
        WITH window_orders AS (
          SELECT
            o.status,
            o."paymentStatus",
            o."paidAt",
            o."deliveredAt",
            o."confirmedOnceAt",
            o."acceptanceDeadline",
            o."cancellationSource"::text AS cancellation_source,
            o."cancelledBy",
            (
              o."confirmedOnceAt" IS NOT NULL
              OR (
                o."confirmedOnceAt" IS NULL
                AND o.status IN ('PROCESSING', 'SHIPPED', 'DELIVERED', 'RETURNED')
              )
            ) AS accepted,
            (
              o.status = 'CANCELLED'
              AND COALESCE(
                o."cancellationSource"::text,
                CASE
                  WHEN o."cancelledBy" = 'SELLER' THEN 'SELLER'
                  WHEN o."cancelledBy" = 'BUYER' THEN 'BUYER'
                  ELSE NULL
                END
              ) = 'SELLER'
            ) AS manual_cancel,
            (
              o.status = 'CANCELLED'
              AND COALESCE(
                o."cancellationSource"::text,
                CASE
                  WHEN o."cancelledBy" = 'SELLER' THEN 'SELLER'
                  WHEN o."cancelledBy" = 'BUYER' THEN 'BUYER'
                  ELSE NULL
                END
              ) = 'AUTO_ACCEPTANCE_SLA'
            ) AS auto_cancel,
            (
              o.status = 'PENDING'
              AND o."confirmedOnceAt" IS NULL
              AND o."paymentStatus" = 'PAID'
              AND COALESCE(
                o."acceptanceDeadline",
                o."paidAt" + INTERVAL '48 hours'
              ) <= ${now}
            ) AS overdue_pending
          FROM "Order" o
          WHERE o."storeId" = ${storeId}
            AND o."paidAt" IS NOT NULL
            AND o."paidAt" >= ${orderWindowStartAt}
        )
        SELECT
          COALESCE(SUM(CASE WHEN accepted THEN 1 ELSE 0 END), 0)::int AS accepted_count,
          COALESCE(
            SUM(CASE WHEN NOT accepted AND manual_cancel THEN 1 ELSE 0 END),
            0
          )::int AS manual_cancel_count,
          COALESCE(
            SUM(
              CASE
                WHEN NOT accepted AND (auto_cancel OR overdue_pending) THEN 1
                ELSE 0
              END
            ),
            0
          )::int AS non_acceptance_count,
          COALESCE(
            SUM(CASE WHEN "deliveredAt" IS NOT NULL THEN 1 ELSE 0 END),
            0
          )::int AS delivered_order_count
        FROM window_orders
      `),
      prisma.$queryRaw<RawReturnAggregate[]>(Prisma.sql`
        SELECT COUNT(DISTINCT o.id)::int AS penalized_return_order_count
        FROM "Order" o
        JOIN "Refund" r ON r."orderId" = o.id
        WHERE o."storeId" = ${storeId}
          AND o."paidAt" IS NOT NULL
          AND o."paidAt" >= ${orderWindowStartAt}
          AND o."deliveredAt" IS NOT NULL
          AND r.kind = 'RETURN'
          AND r.status = 'SUCCESS'
          AND r."returnFault" = 'SELLER'
      `),
      prisma.$queryRaw<{ product_count: number }[]>(Prisma.sql`
        SELECT COUNT(*)::int AS product_count
        FROM "ProductGroup" pg
        WHERE pg."storeId" = ${storeId}
          AND pg.status = 'PUBLISHED'
      `),
    ]);

  const review = reviewRows[0];
  const orders = orderRows[0];
  const returns = returnRows[0];
  const publishedProductCount = nonNegativeInteger(
    productRows[0]?.product_count,
  );

  const calculated = calculateStoreRating({
    now,
    storeCreatedAt: store.createdAt,
    metrics: {
      verifiedReviewCount: nonNegativeInteger(review?.review_count),
      verifiedReviewAverage: Number(review?.review_average ?? 0),
      acceptedOrderCount: nonNegativeInteger(orders?.accepted_count),
      manualCancelCount: nonNegativeInteger(orders?.manual_cancel_count),
      nonAcceptanceCount: nonNegativeInteger(orders?.non_acceptance_count),
      deliveredOrderCount: nonNegativeInteger(orders?.delivered_order_count),
      penalizedReturnOrderCount: nonNegativeInteger(
        returns?.penalized_return_order_count,
      ),
      publishedProductCount,
    },
  });

  const snapshot = {
    score: calculated.score,
    displayState: calculated.displayState,
    componentProduct: calculated.componentProduct,
    componentReturnHealth: calculated.componentReturnHealth,
    componentAcceptance: calculated.componentAcceptance,
    componentCancellation: calculated.componentCancellation,
    verifiedReviewCount: calculated.reviewCount,
    deliveredOrderCount: nonNegativeInteger(orders?.delivered_order_count),
    penalizedReturnOrderCount: nonNegativeInteger(
      returns?.penalized_return_order_count,
    ),
    acceptedOrderCount: nonNegativeInteger(orders?.accepted_count),
    manualCancelCount: nonNegativeInteger(orders?.manual_cancel_count),
    nonAcceptanceCount: nonNegativeInteger(orders?.non_acceptance_count),
    publishedProductCount,
    storeAgeDays: calculated.storeAgeDays,
    formulaVersion: STORE_RATING_FORMULA_VERSION,
    reviewWindowStartAt,
    orderWindowStartAt,
    computedAt: now,
  };

  await prisma.storeRatingSnapshot.upsert({
    where: { storeId },
    create: { storeId, ...snapshot },
    update: snapshot,
  });

  const publicChanged =
    !existing ||
    existing.displayState !== snapshot.displayState ||
    round2(existing.score) !== round2(snapshot.score) ||
    existing.verifiedReviewCount !== snapshot.verifiedReviewCount ||
    existing.acceptedOrderCount +
      existing.manualCancelCount +
      existing.nonAcceptanceCount !==
      snapshot.acceptedOrderCount +
        snapshot.manualCancelCount +
        snapshot.nonAcceptanceCount;

  if (publicChanged && options.invalidate !== false) {
    const groups = await prisma.productGroup.findMany({
      where: { storeId },
      select: { id: true, slug: true },
    });
    await invalidateStoreRatingCaches({
      storeId,
      slug: store.slug,
      groupIds: groups.map((group) => group.id),
      groupSlugs: groups.map((group) => group.slug),
    });
  }

  return { storeId, changed: publicChanged, snapshot };
};

export const refreshAllStoreRatings = async (): Promise<{
  refreshed: number;
  changed: number;
  failed: number;
}> => {
  const stores = await prisma.store.findMany({ select: { id: true } });
  let refreshed = 0;
  let changed = 0;
  let failed = 0;

  for (const store of stores) {
    try {
      const result = await refreshStoreRating(store.id);
      refreshed += 1;
      if (result?.changed) changed += 1;
    } catch (error) {
      failed += 1;
      console.error(
        `Failed to refresh store rating for ${store.id}:`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  return { refreshed, changed, failed };
};
