/*
  Warnings:

  - The values [UNDER_REVIEW] on the enum `SellerVerificationStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `documents` on the `SellerApplication` table. All the data in the column will be lost.
  - You are about to drop the column `rejectionReason` on the `SellerApplication` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "SellerDocumentType" AS ENUM ('PAN', 'GST', 'BANK_PROOF', 'TRADE_LICENSE', 'TRADEMARK_CERTIFICATE', 'COI');

-- AlterEnum
BEGIN;
CREATE TYPE "SellerVerificationStatus_new" AS ENUM ('ONBORARDING', 'DOCUMENTS_PROCESSING', 'DOCUMENTS_REUPLOAD_REQUIRED', 'UNDER_MANUAL_REVIEW', 'REJECTED', 'APPROVED');
ALTER TABLE "public"."SellerApplication" ALTER COLUMN "verificationStatus" DROP DEFAULT;
ALTER TABLE "SellerApplication" ALTER COLUMN "verificationStatus" TYPE "SellerVerificationStatus_new" USING ("verificationStatus"::text::"SellerVerificationStatus_new");
ALTER TYPE "SellerVerificationStatus" RENAME TO "SellerVerificationStatus_old";
ALTER TYPE "SellerVerificationStatus_new" RENAME TO "SellerVerificationStatus";
DROP TYPE "public"."SellerVerificationStatus_old";
ALTER TABLE "SellerApplication" ALTER COLUMN "verificationStatus" SET DEFAULT 'ONBORARDING';
COMMIT;

-- AlterTable
ALTER TABLE "SellerApplication" DROP COLUMN "documents",
DROP COLUMN "rejectionReason",
ADD COLUMN     "documentIssues" JSONB,
ADD COLUMN     "extractedData" JSONB,
ADD COLUMN     "rejectionReasons" JSONB,
ADD COLUMN     "reviewedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "SellerDocument" (
    "id" TEXT NOT NULL,
    "sellerApplicationId" TEXT NOT NULL,
    "documentType" "SellerDocumentType" NOT NULL,
    "cloudinaryUrl" TEXT NOT NULL,
    "cloudinaryPublicId" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SellerDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SellerDocument_sellerApplicationId_idx" ON "SellerDocument"("sellerApplicationId");

-- CreateIndex
CREATE INDEX "SellerDocument_documentType_idx" ON "SellerDocument"("documentType");

-- AddForeignKey
ALTER TABLE "SellerDocument" ADD CONSTRAINT "SellerDocument_sellerApplicationId_fkey" FOREIGN KEY ("sellerApplicationId") REFERENCES "SellerApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;
