-- AlterTable
ALTER TABLE "CartItem" ADD COLUMN "sizeLabel" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StoreCartItem" ADD COLUMN "sizeLabel" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "CheckoutItem" ADD COLUMN "sizeLabel" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN "sizeLabel" TEXT NOT NULL DEFAULT '';

-- DropIndex
DROP INDEX "CartItem_cartId_variantId_key";

-- DropIndex
DROP INDEX "StoreCartItem_userId_storeId_variantId_key";

-- CreateIndex
CREATE UNIQUE INDEX "CartItem_cartId_variantId_sizeLabel_key" ON "CartItem"("cartId", "variantId", "sizeLabel");

-- CreateIndex
CREATE UNIQUE INDEX "StoreCartItem_userId_storeId_variantId_sizeLabel_key" ON "StoreCartItem"("userId", "storeId", "variantId", "sizeLabel");
