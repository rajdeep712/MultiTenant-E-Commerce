import prisma from "../db/prisma.js";
import {
  cacheGetJson,
  cacheSetJson,
  cacheSoftGetOrRevalidate,
} from "../lib/cache.js";
import { AppError } from "../utils/appError.js";
import {
  CACHE_TTL,
  catalogKeys,
  catalogTags,
} from "./catalog-cache.service.js";
import { syncProductCacheAndSearch } from "./product-cache.service.js";
import { revalidateCatalogTags } from "./revalidate.service.js";
import { queueStoreRatingRecompute } from "./storeRating.service.js";

const round2 = (n: number): number => Math.round(n * 100) / 100;

const DEFAULT_LIMIT = 3;
const MAX_LIMIT = 20;

export interface ProductReviewItem {
  id: string;
  userName: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  helpfulCount: number;
  helpfulVoted: boolean;
  createdAt: string;
}

export interface ReviewSummary {
  rating: number;
  totalReviews: number;
  breakdown: Record<string, number>;
}

export interface ProductReviewsPage {
  reviews: ProductReviewItem[];
  total: number;
  hasMore: boolean;
  nextOffset: number;
  summary: ReviewSummary;
}

export interface ReviewStatus {
  loggedIn: boolean;
  canReview: boolean;
  hasPurchased: boolean;
  alreadyReviewed: boolean;
  reason: "NOT_LOGGED_IN" | "NOT_PURCHASED" | "ALREADY_REVIEWED" | null;
  review: ProductReviewItem | null;
}

interface ReviewRow {
  id: string;
  userName: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  helpfulCount: number;
  createdAt: Date;
}

const mapReview = (
  review: ReviewRow,
  helpfulVoted = false,
): ProductReviewItem => ({
  id: review.id,
  userName: review.userName,
  rating: review.rating,
  title: review.title,
  comment: review.comment,
  isVerifiedPurchase: review.isVerifiedPurchase,
  helpfulCount: review.helpfulCount,
  helpfulVoted,
  createdAt: review.createdAt.toISOString(),
});

const reviewSelect = {
  id: true,
  userName: true,
  rating: true,
  title: true,
  comment: true,
  isVerifiedPurchase: true,
  helpfulCount: true,
  createdAt: true,
} as const;

const findGroupId = async (slug: string): Promise<string> => {
  const key = catalogKeys.groupSlug(slug);
  const cached = await cacheGetJson<{ groupId?: string }>(key);
  if (cached?.groupId) return cached.groupId;

  const group = await prisma.productGroup.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { id: true, storeId: true, slug: true },
  });

  if (!group) {
    throw new AppError("Product not found.", "PRODUCT_NOT_FOUND", 404);
  }

  await cacheSetJson(
    key,
    { storeId: group.storeId, groupId: group.id, slug: group.slug },
    CACHE_TTL.entity,
  );
  return group.id;
};

const buildSummary = async (productGroupId: string): Promise<ReviewSummary> => {
  const [agg, rows] = await Promise.all([
    prisma.productReview.aggregate({
      where: { productGroupId },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.productReview.groupBy({
      by: ["rating"],
      where: { productGroupId },
      _count: { _all: true },
    }),
  ]);

  const breakdown: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  for (const row of rows) {
    const key = String(Math.min(5, Math.max(1, row.rating)));
    breakdown[key] = row._count._all;
  }

  return {
    rating: round2(agg._avg.rating ?? 0),
    totalReviews: agg._count._all,
    breakdown,
  };
};

/** Review ids the given user already marked as helpful. */
const findVotedReviewIds = async (
  userId: string | null,
  reviewIds: string[],
): Promise<Set<string>> => {
  if (!userId || reviewIds.length === 0) return new Set();

  const rows = await prisma.productReviewHelpful.findMany({
    where: { userId, reviewId: { in: reviewIds } },
    select: { reviewId: true },
  });

  return new Set(rows.map((row) => row.reviewId));
};

const computeReviewsPage = async (
  productGroupId: string,
  offset: number,
  limit: number,
  userId: string | null,
): Promise<ProductReviewsPage> => {
  const where = {
    productGroupId,
    OR: [{ title: { not: null } }, { comment: { not: null } }],
  };

  const [rows, total, summary] = await Promise.all([
    prisma.productReview.findMany({
      where,
      orderBy: [
        { helpfulCount: "desc" },
        { createdAt: "desc" },
        { id: "desc" },
      ],
      skip: offset,
      take: limit,
      select: reviewSelect,
    }),
    prisma.productReview.count({ where }),
    buildSummary(productGroupId),
  ]);

  const kept = rows.filter(
    (review) =>
      (review.title?.trim().length ?? 0) > 0 ||
      (review.comment?.trim().length ?? 0) > 0,
  );

  const voted = await findVotedReviewIds(
    userId,
    kept.map((review) => review.id),
  );

  return {
    reviews: kept.map((review) => mapReview(review, voted.has(review.id))),
    total,
    hasMore: offset + limit < total,
    nextOffset: offset + limit,
    summary,
  };
};

const refreshTopReviewsCache = async (
  productGroupId: string,
): Promise<ProductReviewsPage> => {
  const data = await computeReviewsPage(productGroupId, 0, DEFAULT_LIMIT, null);
  await cacheSetJson(
    catalogKeys.topReviews(productGroupId),
    data,
    CACHE_TTL.entity,
  );
  return data;
};

export const listProductReviews = async (
  slug: string,
  options: { offset?: number; limit?: number; userId?: string | null } = {},
): Promise<ProductReviewsPage> => {
  const productGroupId = await findGroupId(slug);
  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));
  const rawLimit = Math.floor(Number(options.limit) || DEFAULT_LIMIT);
  const limit = Math.min(Math.max(rawLimit, 1), MAX_LIMIT);
  const userId = options.userId ?? null;

  if (offset === 0 && limit === DEFAULT_LIMIT) {
    const key = catalogKeys.topReviews(productGroupId);
    let data = await cacheGetJson<ProductReviewsPage>(key);
    if (!data) {
      data = await refreshTopReviewsCache(productGroupId);
    }

    if (userId) {
      const voted = await findVotedReviewIds(
        userId,
        data.reviews.map((review) => review.id),
      );
      return {
        ...data,
        reviews: data.reviews.map((review) => ({
          ...review,
          helpfulVoted: voted.has(review.id),
        })),
      };
    }
    return data;
  }

  if (!userId) {
    const key = catalogKeys.reviewsPage(productGroupId, offset, limit);
    return cacheSoftGetOrRevalidate(
      key,
      () => computeReviewsPage(productGroupId, offset, limit, null),
      { freshSeconds: 120, physicalTtlSeconds: CACHE_TTL.aggregate },
    );
  }

  return computeReviewsPage(productGroupId, offset, limit, userId);
};

export const getMyHelpfulVotes = async (
  userId: string,
  ids: string[],
): Promise<{ votedIds: string[] }> => {
  const reviewIds = [...new Set(ids.filter(Boolean))].slice(0, 100);
  const rows = await findVotedReviewIds(userId, reviewIds);
  return { votedIds: [...rows] };
};

const hasPurchasedGroup = async (
  userId: string,
  productGroupId: string,
): Promise<boolean> => {
  const item = await prisma.orderItem.findFirst({
    where: {
      variant: { productGroupId },
      order: { buyerId: userId, status: "DELIVERED" },
    },
    select: { id: true },
  });

  return Boolean(item);
};

export const getReviewStatus = async (
  slug: string,
  userId: string | null,
): Promise<ReviewStatus> => {
  const productGroupId = await findGroupId(slug);

  if (!userId) {
    return {
      loggedIn: false,
      canReview: false,
      hasPurchased: false,
      alreadyReviewed: false,
      reason: "NOT_LOGGED_IN",
      review: null,
    };
  }

  const [existing, purchased] = await Promise.all([
    prisma.productReview.findUnique({
      where: { productGroupId_userId: { productGroupId, userId } },
      select: reviewSelect,
    }),
    hasPurchasedGroup(userId, productGroupId),
  ]);

  if (existing) {
    const voted = await findVotedReviewIds(userId, [existing.id]);

    return {
      loggedIn: true,
      canReview: false,
      hasPurchased: true,
      alreadyReviewed: true,
      reason: "ALREADY_REVIEWED",
      review: mapReview(existing, voted.has(existing.id)),
    };
  }

  if (!purchased) {
    return {
      loggedIn: true,
      canReview: false,
      hasPurchased: false,
      alreadyReviewed: false,
      reason: "NOT_PURCHASED",
      review: null,
    };
  }

  return {
    loggedIn: true,
    canReview: true,
    hasPurchased: true,
    alreadyReviewed: false,
    reason: null,
    review: null,
  };
};

export const createProductReview = async (
  userId: string,
  slug: string,
  input: { rating?: unknown; title?: unknown; comment?: unknown },
): Promise<{ review: ProductReviewItem; summary: ReviewSummary }> => {
  const productGroupId = await findGroupId(slug);

  const rating = Math.floor(Number(input.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new AppError(
      "Choose a star rating from 1 to 5.",
      "INVALID_RATING",
      400,
    );
  }

  const title =
    typeof input.title === "string" ? input.title.trim().slice(0, 120) : "";
  const comment =
    typeof input.comment === "string"
      ? input.comment.trim().slice(0, 2000)
      : "";

  const purchased = await hasPurchasedGroup(userId, productGroupId);
  if (!purchased) {
    throw new AppError(
      "Only buyers of this product can write a review.",
      "NOT_PURCHASED",
      403,
    );
  }

  const existing = await prisma.productReview.findUnique({
    where: { productGroupId_userId: { productGroupId, userId } },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(
      "You already reviewed this product.",
      "REVIEW_EXISTS",
      409,
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });

  const created = await prisma.productReview.create({
    data: {
      productGroupId,
      userId,
      userName: user?.name?.trim() || "Buyer",
      rating,
      title: title.length > 0 ? title : null,
      comment: comment.length > 0 ? comment : null,
      isVerifiedPurchase: true,
      helpfulCount: 0,
    },
    select: reviewSelect,
  });

  const summary = await buildSummary(productGroupId);
  const ratedGroup = await prisma.productGroup.update({
    where: { id: productGroupId },
    data: {
      averageRating: summary.rating,
      totalReviews: summary.totalReviews,
      totalRatings: summary.totalReviews,
    },
    select: { storeId: true },
  });
  queueStoreRatingRecompute(ratedGroup.storeId, "verified_review_created");

  await refreshTopReviewsCache(productGroupId);
  await syncProductCacheAndSearch(productGroupId, { oldSlug: slug });
  revalidateCatalogTags([catalogTags.productReviews(slug)]);

  return { review: mapReview(created), summary };
};

/**
 * One helpful vote per user per review. A second click returns the current
 * count and changes nothing.
 */
export const markReviewHelpful = async (
  reviewId: string,
  userId: string,
): Promise<{
  id: string;
  helpfulCount: number;
  helpfulVoted: boolean;
  alreadyVoted: boolean;
}> => {
  const review = await prisma.productReview.findUnique({
    where: { id: reviewId },
    select: {
      id: true,
      helpfulCount: true,
      productGroupId: true,
      productGroup: { select: { slug: true } },
    },
  });

  if (!review) {
    throw new AppError("Review not found.", "REVIEW_NOT_FOUND", 404);
  }

  const existing = await prisma.productReviewHelpful.findUnique({
    where: { reviewId_userId: { reviewId, userId } },
    select: { id: true },
  });

  if (existing) {
    return {
      id: review.id,
      helpfulCount: review.helpfulCount,
      helpfulVoted: true,
      alreadyVoted: true,
    };
  }

  try {
    await prisma.productReviewHelpful.create({ data: { reviewId, userId } });
  } catch {
    // Two fast clicks can race each other. Keep the count unchanged.
    const current = await prisma.productReview.findUnique({
      where: { id: reviewId },
      select: { helpfulCount: true },
    });

    return {
      id: reviewId,
      helpfulCount: current?.helpfulCount ?? review.helpfulCount,
      helpfulVoted: true,
      alreadyVoted: true,
    };
  }

  const updated = await prisma.productReview.update({
    where: { id: reviewId },
    data: { helpfulCount: { increment: 1 } },
    select: { id: true, helpfulCount: true },
  });

  await refreshTopReviewsCache(review.productGroupId);
  revalidateCatalogTags([
    catalogTags.product(review.productGroup.slug),
    catalogTags.productReviews(review.productGroup.slug),
  ]);

  return {
    id: updated.id,
    helpfulCount: updated.helpfulCount,
    helpfulVoted: true,
    alreadyVoted: false,
  };
};
