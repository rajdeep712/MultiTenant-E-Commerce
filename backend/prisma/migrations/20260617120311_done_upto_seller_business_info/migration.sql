/*
  Warnings:

  - A unique constraint covering the columns `[googleSub]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "Provider" AS ENUM ('LOCAL', 'GOOGLE');

-- CreateEnum
CREATE TYPE "BusinessType" AS ENUM ('INDIVIDUAL', 'SMALL_BUSINESS', 'BRAND', 'COMPANY');

-- CreateEnum
CREATE TYPE "SellerVerificationStatus" AS ENUM ('BUSINESS_PENDING', 'DOCUMENTS_PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'UNDER_MANUAL_REVIEW');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "googleSub" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "provider" "Provider" NOT NULL DEFAULT 'LOCAL',
ALTER COLUMN "password" DROP NOT NULL;

-- CreateTable
CREATE TABLE "SellerApplication" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessType" "BusinessType" NOT NULL,
    "storeName" TEXT,
    "storeSlug" TEXT,
    "storeDescription" TEXT,
    "businessEmail" TEXT,
    "businessPhone" TEXT,
    "businessAddress" JSONB,
    "documents" JSONB,
    "extraInfo" JSONB,
    "bankDetails" JSONB,
    "verificationStatus" "SellerVerificationStatus" NOT NULL DEFAULT 'BUSINESS_PENDING',
    "riskScore" DOUBLE PRECISION,
    "approvedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SellerApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SellerOnboarding" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessInfo" BOOLEAN NOT NULL DEFAULT false,
    "documents" BOOLEAN NOT NULL DEFAULT false,
    "reviewDone" BOOLEAN NOT NULL DEFAULT false,
    "storeSetup" BOOLEAN NOT NULL DEFAULT false,
    "customization" BOOLEAN NOT NULL DEFAULT false,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SellerOnboarding_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SellerApplication_userId_key" ON "SellerApplication"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SellerApplication_storeSlug_key" ON "SellerApplication"("storeSlug");

-- CreateIndex
CREATE INDEX "SellerApplication_verificationStatus_idx" ON "SellerApplication"("verificationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "SellerOnboarding_userId_key" ON "SellerOnboarding"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_googleSub_key" ON "User"("googleSub");

-- AddForeignKey
ALTER TABLE "SellerApplication" ADD CONSTRAINT "SellerApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SellerOnboarding" ADD CONSTRAINT "SellerOnboarding_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
