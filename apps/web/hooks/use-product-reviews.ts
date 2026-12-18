"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "@/lib/api";
import type {
  ProductReviewItem,
  ProductReviewsPage,
  ReviewSummary,
} from "@/lib/review-types";
import { useAuthStore } from "@/stores/auth-store";

const PAGE_SIZE = 3;

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

const mergeSummary = (
  summary: ReviewSummary,
  review: ProductReviewItem,
): ReviewSummary => {
  const total = summary.totalReviews + 1;
  const breakdown = { ...summary.breakdown };
  const key = String(Math.min(5, Math.max(1, review.rating)));
  breakdown[key] = (breakdown[key] ?? 0) + 1;
  const weighted = summary.rating * summary.totalReviews + review.rating;
  const rating = total > 0 ? Math.round((weighted / total) * 100) / 100 : review.rating;

  return { rating, totalReviews: total, breakdown };
};

/**
 * Loads the written reviews with their own call, separate from the product
 * detail response. The first page holds 3 best rated reviews and can be
 * seeded from SSR data.
 */
export function useProductReviews(
  slug: string,
  initial: ReviewSummary,
  initialReviews: ProductReviewsPage | null = null,
) {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const [reviews, setReviews] = useState<ProductReviewItem[]>(
    initialReviews?.reviews ?? [],
  );
  const [summary, setSummary] = useState<ReviewSummary>(
    initialReviews?.summary ?? initial,
  );
  const [loading, setLoading] = useState(!initialReviews);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(initialReviews?.hasMore ?? false);
  const [loadingMore, setLoadingMore] = useState(false);
  const offsetRef = useRef(initialReviews?.nextOffset ?? 0);
  const initializedRef = useRef(Boolean(initialReviews));
  const checkedVoteIdsRef = useRef<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (!slug) return;

    setLoading(!initializedRef.current);
    setError(null);

    try {
      const res = await api.get<ApiEnvelope<ProductReviewsPage>>(
        `/marketplace/products/${encodeURIComponent(slug)}/reviews`,
        { params: { offset: 0, limit: PAGE_SIZE } },
      );
      const data = res.data.data;
      setReviews((prev) => {
        const voted = new Set(
          prev
            .filter((review) => review.helpfulVoted)
            .map((review) => review.id),
        );
        return data.reviews.map((review) =>
          voted.has(review.id) ? { ...review, helpfulVoted: true } : review,
        );
      });
      setSummary(data.summary);
      setHasMore(data.hasMore);
      offsetRef.current = data.nextOffset;
      initializedRef.current = true;
    } catch {
      setError("We couldn't load the reviews right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    offsetRef.current = initialReviews?.nextOffset ?? 0;
    checkedVoteIdsRef.current = new Set();

    if (initialReviews) {
      initializedRef.current = true;
      setReviews(initialReviews.reviews);
      setSummary(initialReviews.summary);
      setHasMore(initialReviews.hasMore);
      setLoading(false);
      setError(null);
      return;
    }

    initializedRef.current = false;
    setReviews([]);
    setSummary(initial);
    setHasMore(false);
    setLoading(true);
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const reviewsKey = reviews.map((review) => review.id).join(",");

  useEffect(() => {
    checkedVoteIdsRef.current = new Set();
    setReviews((prev) =>
      prev.some((review) => review.helpfulVoted)
        ? prev.map((review) => ({ ...review, helpfulVoted: false }))
        : prev,
    );
  }, [userId]);

  useEffect(() => {
    if (!userId || !reviewsKey) return;

    const reviewIds = reviewsKey.split(",").filter(Boolean);
    const pendingIds = reviewIds.filter(
      (id) => !checkedVoteIdsRef.current.has(id),
    );
    if (pendingIds.length === 0) return;

    let cancelled = false;
    let settled = false;
    for (const id of pendingIds) checkedVoteIdsRef.current.add(id);

    api
      .get<ApiEnvelope<{ votedIds: string[] }>>("/marketplace/reviews/my-votes", {
        params: { ids: pendingIds.join(",") },
      })
      .then((res) => {
        settled = true;
        if (cancelled) return;
        const voted = new Set(res.data.data.votedIds);
        if (voted.size === 0) return;
        setReviews((prev) =>
          prev.map((item) =>
            voted.has(item.id) ? { ...item, helpfulVoted: true } : item,
          ),
        );
      })
      .catch(() => {
        settled = true;
        for (const id of pendingIds) checkedVoteIdsRef.current.delete(id);
      });

    return () => {
      cancelled = true;
      if (!settled) {
        for (const id of pendingIds) checkedVoteIdsRef.current.delete(id);
      }
    };
  }, [userId, reviewsKey]);

  const loadMore = useCallback(async () => {
    if (!slug || loadingMore || !hasMore) return;

    setLoadingMore(true);
    try {
      const res = await api.get<ApiEnvelope<ProductReviewsPage>>(
        `/marketplace/products/${encodeURIComponent(slug)}/reviews`,
        { params: { offset: offsetRef.current, limit: PAGE_SIZE } },
      );
      const data = res.data.data;
      setReviews((prev) => {
        const seen = new Set(prev.map((review) => review.id));
        return [
          ...prev,
          ...data.reviews.filter((review) => !seen.has(review.id)),
        ];
      });
      setSummary(data.summary);
      setHasMore(data.hasMore);
      offsetRef.current = data.nextOffset;
    } catch {
      setError("We couldn't load more reviews. Please try again.");
    } finally {
      setLoadingMore(false);
    }
  }, [slug, loadingMore, hasMore]);

  const addReview = useCallback((review: ProductReviewItem) => {
    setReviews((prev) => [
      review,
      ...prev.filter((item) => item.id !== review.id),
    ]);
    setSummary((prev) => mergeSummary(prev, review));
  }, []);

  const markHelpful = useCallback(async (review: ProductReviewItem) => {
    let reverted = false;

    if (review.helpfulVoted) return false;

    setReviews((prev) =>
      prev.map((item) =>
        item.id === review.id
          ? {
              ...item,
              helpfulCount: item.helpfulCount + 1,
              helpfulVoted: true,
            }
          : item,
      ),
    );

    try {
      const res = await api.post<
        ApiEnvelope<{ helpfulCount: number; helpfulVoted: boolean }>
      >(`/marketplace/reviews/${encodeURIComponent(review.id)}/helpful`);
      const data = res.data.data;

      setReviews((prev) =>
        prev.map((item) =>
          item.id === review.id
            ? {
                ...item,
                helpfulCount: data.helpfulCount,
                helpfulVoted: data.helpfulVoted,
              }
            : item,
        ),
      );
    } catch {
      reverted = true;
      setReviews((prev) =>
        prev.map((item) =>
          item.id === review.id
            ? {
                ...item,
                helpfulCount: review.helpfulCount,
                helpfulVoted: false,
              }
            : item,
        ),
      );
    }

    return reverted;
  }, []);

  return {
    reviews,
    summary,
    loading,
    error,
    hasMore,
    loadingMore,
    loadMore,
    reload: load,
    addReview,
    markHelpful,
  };
}
