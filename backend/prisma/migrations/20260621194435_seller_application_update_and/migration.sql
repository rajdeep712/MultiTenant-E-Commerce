/*
  Warnings:

  - You are about to drop the column `approvedAt` on the `SellerApplication` table. All the data in the column will be lost.
  - You are about to drop the column `documentIssues` on the `SellerApplication` table. All the data in the column will be lost.
  - You are about to drop the column `extractedData` on the `SellerApplication` table. All the data in the column will be lost.
  - You are about to drop the column `rejectedAt` on the `SellerApplication` table. All the data in the column will be lost.
  - You are about to drop the column `rejectionReasons` on the `SellerApplication` table. All the data in the column will be lost.
  - You are about to drop the column `riskScore` on the `SellerApplication` table. All the data in the column will be lost.
  - You are about to drop the column `sellerApplicationId` on the `SellerDocument` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[currentSubmissionId]` on the table `SellerApplication` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `submissionId` to the `SellerDocument` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('DOCUMENTS_PROCESSING', 'DOCUMENTS_REUPLOAD_REQUIRED', 'UNDER_MANUAL_REVIEW', 'REJECTED', 'APPROVED');

-- DropForeignKey
ALTER TABLE "SellerDocument" DROP CONSTRAINT "SellerDocument_sellerApplicationId_fkey";

-- DropIndex
DROP INDEX "SellerDocument_sellerApplicationId_idx";

-- AlterTable
ALTER TABLE "SellerApplication" DROP COLUMN "approvedAt",
DROP COLUMN "documentIssues",
DROP COLUMN "extractedData",
DROP COLUMN "rejectedAt",
DROP COLUMN "rejectionReasons",
DROP COLUMN "riskScore",
ADD COLUMN     "currentSubmissionId" TEXT,
ADD COLUMN     "lastSubmissionAt" TIMESTAMP(3),
ADD COLUMN     "submissionCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "SellerDocument" DROP COLUMN "sellerApplicationId",
ADD COLUMN     "submissionId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "SellerVerificationSubmission" (
    "id" TEXT NOT NULL,
    "sellerApplicationId" TEXT NOT NULL,
    "submissionNumber" INTEGER NOT NULL,
    "status" "SubmissionStatus" NOT NULL,
    "riskScore" DOUBLE PRECISION,
    "extractedData" JSONB,
    "documentIssues" JSONB,
    "rejectionReasons" JSONB,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "SellerVerificationSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SellerVerificationSubmission_sellerApplicationId_idx" ON "SellerVerificationSubmission"("sellerApplicationId");

-- CreateIndex
CREATE UNIQUE INDEX "SellerVerificationSubmission_sellerApplicationId_submission_key" ON "SellerVerificationSubmission"("sellerApplicationId", "submissionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "SellerApplication_currentSubmissionId_key" ON "SellerApplication"("currentSubmissionId");

-- CreateIndex
CREATE INDEX "SellerDocument_submissionId_idx" ON "SellerDocument"("submissionId");

-- AddForeignKey
ALTER TABLE "SellerApplication" ADD CONSTRAINT "SellerApplication_currentSubmissionId_fkey" FOREIGN KEY ("currentSubmissionId") REFERENCES "SellerVerificationSubmission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SellerVerificationSubmission" ADD CONSTRAINT "SellerVerificationSubmission_sellerApplicationId_fkey" FOREIGN KEY ("sellerApplicationId") REFERENCES "SellerApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SellerDocument" ADD CONSTRAINT "SellerDocument_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "SellerVerificationSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
