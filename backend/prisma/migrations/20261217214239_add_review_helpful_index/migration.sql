-- CreateIndex
CREATE INDEX "ProductReview_productGroupId_helpfulCount_createdAt_id_idx" ON "ProductReview"("productGroupId", "helpfulCount" DESC, "createdAt" DESC, "id" DESC);
