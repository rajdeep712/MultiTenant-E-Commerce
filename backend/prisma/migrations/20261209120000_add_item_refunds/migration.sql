-- AlterTable
ALTER TABLE "Refund" ADD COLUMN     "merchantRefundId" TEXT,
ADD COLUMN     "orderItemId" TEXT;

-- AlterTable
ALTER TABLE "Settlement" ADD COLUMN     "refundedAmount" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "Refund_merchantRefundId_key" ON "Refund"("merchantRefundId");

-- CreateIndex
CREATE UNIQUE INDEX "Refund_orderItemId_key" ON "Refund"("orderItemId");

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
