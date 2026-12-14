-- Track whether a checkout/order started from the marketplace or a storefront.
CREATE TYPE "OrderOrigin" AS ENUM ('MARKETPLACE', 'TENANT');

ALTER TABLE "Order" ADD COLUMN "origin" "OrderOrigin" NOT NULL DEFAULT 'MARKETPLACE';
ALTER TABLE "Checkout" ADD COLUMN "origin" "OrderOrigin" NOT NULL DEFAULT 'MARKETPLACE';

-- One cart line per user, store and variant. This cart is separate from the
-- marketplace Cart and is only used by store-scoped checkout.
CREATE TABLE "StoreCartItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreCartItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "StoreCartItem_userId_storeId_variantId_key" ON "StoreCartItem"("userId", "storeId", "variantId");
CREATE INDEX "StoreCartItem_userId_storeId_idx" ON "StoreCartItem"("userId", "storeId");
CREATE INDEX "StoreCartItem_storeId_idx" ON "StoreCartItem"("storeId");
CREATE INDEX "StoreCartItem_variantId_idx" ON "StoreCartItem"("variantId");

ALTER TABLE "StoreCartItem" ADD CONSTRAINT "StoreCartItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoreCartItem" ADD CONSTRAINT "StoreCartItem_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoreCartItem" ADD CONSTRAINT "StoreCartItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
