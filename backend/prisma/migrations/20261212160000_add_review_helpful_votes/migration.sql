-- One helpful vote per user per review.
CREATE TABLE "ProductReviewHelpful" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductReviewHelpful_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductReviewHelpful_reviewId_userId_key" ON "ProductReviewHelpful"("reviewId", "userId");
CREATE INDEX "ProductReviewHelpful_reviewId_idx" ON "ProductReviewHelpful"("reviewId");
CREATE INDEX "ProductReviewHelpful_userId_idx" ON "ProductReviewHelpful"("userId");

ALTER TABLE "ProductReviewHelpful" ADD CONSTRAINT "ProductReviewHelpful_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "ProductReview"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductReviewHelpful" ADD CONSTRAINT "ProductReviewHelpful_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
