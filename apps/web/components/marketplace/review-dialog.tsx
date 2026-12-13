"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import type { ProductReviewItem, ReviewStatus } from "@/lib/review-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface ReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  productTitle: string;
  onSaved: (review: ProductReviewItem) => void;
  returnUrl?: string;
}

export function ReviewDialog({
  open,
  onOpenChange,
  slug,
  productTitle,
  onSaved,
  returnUrl,
}: ReviewDialogProps) {
  const [status, setStatus] = useState<ReviewStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !slug) return;

    let cancelled = false;
    setRating(0);
    setHovered(0);
    setTitle("");
    setComment("");
    setError(null);
    setStatus(null);
    setChecking(true);

    api
      .get<ApiEnvelope<ReviewStatus>>(
        `/marketplace/products/${encodeURIComponent(slug)}/review-status`,
      )
      .then((res) => {
        if (!cancelled) setStatus(res.data.data);
      })
      .catch(() => {
        if (!cancelled) {
          setError("We couldn't check your review eligibility. Please try again.");
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, slug]);

  const submit = async () => {
    if (rating < 1 || saving) return;

    setSaving(true);
    setError(null);

    try {
      const res = await api.post<ApiEnvelope<{ review: ProductReviewItem }>>(
        `/marketplace/products/${encodeURIComponent(slug)}/reviews`,
        {
          rating,
          title: title.trim() || undefined,
          comment: comment.trim() || undefined,
        },
      );

      onSaved(res.data.data.review);
      toast.success("Thanks! Your review is posted.");
      onOpenChange(false);
    } catch (submitError: any) {
      const message =
        submitError?.response?.data?.message ||
        submitError?.message ||
        "Could not save your review.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const activeStars = hovered || rating;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Rate this product</DialogTitle>
          <DialogDescription className="line-clamp-2">
            {productTitle}
          </DialogDescription>
        </DialogHeader>

        {checking ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking your purchase…
          </div>
        ) : error && !status ? (
          <p className="py-6 text-sm text-destructive">{error}</p>
        ) : status?.reason === "NOT_LOGGED_IN" ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Sign in to review this product. Only buyers of this product can
              write a review.
            </p>
            <Button asChild className="cursor-pointer rounded-full">
              <Link
                href={`/login?redirect_url=${encodeURIComponent(
                  returnUrl ?? `/products/${slug}?review=1`,
                )}`}
              >
                Sign in
              </Link>
            </Button>
          </div>
        ) : status?.reason === "NOT_PURCHASED" ? (
          <div className="space-y-2 py-2">
            <p className="text-sm text-muted-foreground">
              You can review this product only after you buy it and the order is
              delivered.
            </p>
          </div>
        ) : status?.reason === "ALREADY_REVIEWED" ? (
          <div className="space-y-2 py-2">
            <p className="text-sm text-muted-foreground">
              You already reviewed this product. Only one review is allowed.
            </p>
            {status.review && (
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <span className="inline-flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={cn(
                        "h-3.5 w-3.5",
                        star <= status.review!.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-foreground/20",
                      )}
                    />
                  ))}
                </span>
                {status.review.title && (
                  <p className="mt-1.5 text-sm font-medium">
                    {status.review.title}
                  </p>
                )}
                {status.review.comment && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {status.review.comment}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-medium text-foreground">
                Your rating <span className="text-destructive">*</span>
              </p>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHovered(star)}
                    onMouseLeave={() => setHovered(0)}
                    aria-label={`${star} star${star === 1 ? "" : "s"}`}
                    aria-pressed={rating === star}
                    className="cursor-pointer rounded p-0.5 transition hover:scale-110"
                  >
                    <Star
                      className={cn(
                        "h-7 w-7",
                        star <= activeStars
                          ? "fill-amber-400 text-amber-400"
                          : "text-foreground/25",
                      )}
                    />
                  </button>
                ))}
                <span className="ml-1 text-xs text-muted-foreground">
                  {rating > 0 ? `${rating} of 5` : "Tap a star"}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="review-title"
                className="text-xs font-medium text-foreground"
              >
                Title <span className="text-muted-foreground">(optional)</span>
              </label>
              <input
                id="review-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={120}
                placeholder="Sum up your experience"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="review-comment"
                className="text-xs font-medium text-foreground"
              >
                Comment{" "}
                <span className="text-muted-foreground">(optional)</span>
              </label>
              <textarea
                id="review-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="What did you like or dislike?"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
            className="cursor-pointer rounded-full"
          >
            Cancel
          </Button>
          {status?.canReview && (
            <Button
              type="button"
              disabled={rating < 1 || saving}
              onClick={() => void submit()}
              className="cursor-pointer rounded-full disabled:cursor-not-allowed"
            >
              {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              {saving ? "Saving…" : "Save review"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
