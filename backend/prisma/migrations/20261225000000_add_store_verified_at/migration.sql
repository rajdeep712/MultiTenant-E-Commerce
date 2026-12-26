-- Store verification timestamp anchors seller analytics windows.
ALTER TABLE "Store" ADD COLUMN "verifiedAt" TIMESTAMP(3);

-- Preserve the exact approval time for already-approved applications.
UPDATE "Store" AS store
SET "verifiedAt" = COALESCE(submission."processedAt", application."reviewedAt", store."createdAt")
FROM "SellerApplication" AS application
LEFT JOIN "SellerVerificationSubmission" AS submission
  ON submission."id" = application."currentSubmissionId"
WHERE store."sellerApplicationId" = application."id"
  AND application."verificationStatus" = 'APPROVED';

-- Legacy/seeded stores without an approved application retain their creation
-- timestamp so existing dashboards keep working.
UPDATE "Store"
SET "verifiedAt" = "createdAt"
WHERE "verifiedAt" IS NULL;
