-- AlterTable
ALTER TABLE "CheckoutItem" ADD COLUMN     "couponEligible" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "discountAmount" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "CheckoutStore" ADD COLUMN     "couponCode" TEXT,
ADD COLUMN     "couponId" TEXT,
ADD COLUMN     "discountAmount" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "couponCode" TEXT;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "discountAmount" DECIMAL(65,30) NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "CheckoutStore_couponId_idx" ON "CheckoutStore"("couponId");

-- AddForeignKey
ALTER TABLE "CheckoutStore" ADD CONSTRAINT "CheckoutStore_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "Coupon"("id") ON DELETE SET NULL ON UPDATE CASCADE;
