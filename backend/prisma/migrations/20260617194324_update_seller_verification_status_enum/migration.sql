/*
  Warnings:

  - The values [BUSINESS_PENDING,DOCUMENTS_PENDING] on the enum `SellerVerificationStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "SellerVerificationStatus_new" AS ENUM ('ONBORARDING', 'UNDER_REVIEW', 'UNDER_MANUAL_REVIEW', 'REJECTED', 'APPROVED');
ALTER TABLE "public"."SellerApplication" ALTER COLUMN "verificationStatus" DROP DEFAULT;
ALTER TABLE "SellerApplication" ALTER COLUMN "verificationStatus" TYPE "SellerVerificationStatus_new" USING ("verificationStatus"::text::"SellerVerificationStatus_new");
ALTER TYPE "SellerVerificationStatus" RENAME TO "SellerVerificationStatus_old";
ALTER TYPE "SellerVerificationStatus_new" RENAME TO "SellerVerificationStatus";
DROP TYPE "public"."SellerVerificationStatus_old";
ALTER TABLE "SellerApplication" ALTER COLUMN "verificationStatus" SET DEFAULT 'ONBORARDING';
COMMIT;

-- AlterTable
ALTER TABLE "SellerApplication" ALTER COLUMN "verificationStatus" SET DEFAULT 'ONBORARDING';
