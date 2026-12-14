"use client";

import { BadgeCheck, Loader2, Star, ThumbsUp } from "lucide-react";

import type { ProductReviewItem, ReviewSummary } from "@/lib/review-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          style={{ width: size, height: size }}
          className={cn(
            i <= Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "text-foreground/20",
          )}
        />
      ))}
    </span>
  );
}

interface ReviewsSectionProps {
  reviews: ProductReviewItem[];
  summary: ReviewSummary;
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onReload: () => void;
  onOpenReview: () => void;
  onHelpful: (review: ProductReviewItem) => Promise<boolean> | void;
  isLoggedIn: boolean;
}

export function ReviewsSection({
  reviews,
  summary,
  loading,
  error,
  hasMore,
  loadingMore,
  onLoadMore,
  onReload,
  onOpenReview,
  onHelpful,
  isLoggedIn,
}: ReviewsSectionProps) {
  const max = Math.max(
    1,
    ...Object.values(summary.breakdown).map((count) => count),
  );

  const handleHelpful = (review: ProductReviewItem) => {
    if (review.helpfulVoted) return;
    void onHelpful(review);
  };

  return (
    <section id="reviews" className="mt-14 border-t border-foreground/10 pt-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-display">Customer Reviews</h2>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onOpenReview}
          className="cursor-pointer rounded-full border-foreground/15"
        >
          Add a review
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-foreground/10 bg-foreground/[0.03]"
            />
          ))}
        </div>
      ) : error && reviews.length === 0 ? (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span>{error}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onReload}
            className="cursor-pointer rounded-full"
          >
            Try again
          </Button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[280px_1fr] gap-10">
          <div className="lg:sticky lg:top-24 h-fit">
            <div className="flex items-end gap-3">
              <span className="text-5xl font-display leading-none">
                {summary.rating.toFixed(1)}
              </span>
              <div className="mb-1">
                <Stars value={summary.rating} />
                <p className="text-xs text-muted-foreground mt-1">
                  {summary.totalReviews} review
                  {summary.totalReviews === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = summary.breakdown[String(star)] ?? 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-8 text-muted-foreground">{star} star</span>
                    <div className="flex-1 h-1.5 rounded-full bg-foreground/10 overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${(count / max) * 100}%` }}
                      />
                    </div>
                    <span className="w-6 text-right text-muted-foreground">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-5">
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No written reviews yet. Be the first to review this product.
              </p>
            ) : (
              reviews.map((review) => (
                <article
                  key={review.id}
                  className="border border-foreground/10 rounded-2xl p-5 bg-card"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-foreground/10 flex items-center justify-center text-sm font-medium shrink-0">
                        {review.userName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {review.userName}
                        </p>
                        {review.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600">
                            <BadgeCheck className="w-3.5 h-3.5" />
                            Verified Purchase
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>

                  <div className="mt-3">
                    <Stars value={review.rating} />
                    {review.title && (
                      <h4 className="text-sm font-medium mt-2">{review.title}</h4>
                    )}
                    {review.comment && (
                      <p className="text-sm text-foreground/80 leading-relaxed mt-1.5">
                        {review.comment}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {isLoggedIn && (
                      <button
                        type="button"
                        onClick={() => handleHelpful(review)}
                        disabled={review.helpfulVoted}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                          review.helpfulVoted
                            ? "cursor-default border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                            : "cursor-pointer border-foreground/15 text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                        )}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        {review.helpfulVoted
                          ? "You found this helpful"
                          : "Found this helpful"}
                      </button>
                    )}
                    {review.helpfulCount > 0 && (
                      <span className="text-xs text-muted-foreground">
                        {review.helpfulCount}{" "}
                        {review.helpfulCount === 1 ? "person" : "people"} found
                        this helpful
                      </span>
                    )}
                  </div>
                </article>
              ))
            )}

            {hasMore && (
              <div className="flex justify-center pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loadingMore}
                  onClick={onLoadMore}
                  className="cursor-pointer rounded-full border-foreground/15"
                >
                  {loadingMore && (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  )}
                  {loadingMore ? "Loading…" : "Load more reviews"}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
