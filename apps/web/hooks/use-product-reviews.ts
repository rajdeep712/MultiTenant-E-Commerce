"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "@/lib/api";
import type {
  ProductReviewItem,
  ProductReviewsPage,
  ReviewSummary,
} from "@/lib/review-types";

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
 * detail response. The first page holds 3 best rated reviews.
 */
export function useProductReviews(slug: string, initial: ReviewSummary) {
  const [reviews, setReviews] = useState<ProductReviewItem[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const offsetRef = useRef(0);
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (!slug) return;

    setLoading(!loadedRef.current);
    setError(null);

    try {
      const res = await api.get<ApiEnvelope<ProductReviewsPage>>(
        `/marketplace/products/${encodeURIComponent(slug)}/reviews`,
        { params: { offset: 0, limit: PAGE_SIZE } },
      );
      const data = res.data.data;
      setReviews(data.reviews);
      setSummary(data.summary);
      setHasMore(data.hasMore);
      offsetRef.current = data.nextOffset;
      loadedRef.current = true;
    } catch {
      setError("We couldn't load the reviews right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadedRef.current = false;
    setReviews([]);
    setSummary(initial);
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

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
        return [...prev, ...data.reviews.filter((review) => !seen.has(review.id))];
      });
      setHasMore(data.hasMore);
      offsetRef.current = data.nextOffset;
    } catch {
      setError("We couldn't load more reviews. Please try again.");
    } finally {
      setLoadingMore(false);
    }
  }, [slug, loadingMore, hasMore]);

  const addReview = useCallback((review: ProductReviewItem) => {
    setReviews((prev) => [review, ...prev.filter((item) => item.id !== review.id)]);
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
            ? { ...item, helpfulCount: Math.max(0, item.helpfulCount - 1) }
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
