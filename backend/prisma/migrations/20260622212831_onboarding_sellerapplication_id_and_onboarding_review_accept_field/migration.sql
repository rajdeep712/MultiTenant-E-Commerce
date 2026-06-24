/*
  Warnings:

  - A unique constraint covering the columns `[sellerApplicationId]` on the table `SellerOnboarding` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `sellerApplicationId` to the `SellerOnboarding` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "SellerOnboarding" ADD COLUMN     "reviewAccept" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sellerApplicationId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "SellerOnboarding_sellerApplicationId_key" ON "SellerOnboarding"("sellerApplicationId");
