-- AlterTable
ALTER TABLE "Checkout" ADD COLUMN     "idempotencyKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Checkout_buyerId_idempotencyKey_key" ON "Checkout"("buyerId", "idempotencyKey");

