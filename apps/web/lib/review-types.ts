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

export type ReviewBlockedReason =
  | "NOT_LOGGED_IN"
  | "NOT_PURCHASED"
  | "ALREADY_REVIEWED"
  | null;

export interface ReviewFeed {
  reviews: ProductReviewItem[];
  summary: ReviewSummary;
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onReload: () => void;
  onHelpful: (review: ProductReviewItem) => Promise<boolean> | void;
  isLoggedIn: boolean;
  onWrite: () => void;
}

export interface ReviewStatus {
  loggedIn: boolean;
  canReview: boolean;
  hasPurchased: boolean;
  alreadyReviewed: boolean;
  reason: ReviewBlockedReason;
  review: ProductReviewItem | null;
}
