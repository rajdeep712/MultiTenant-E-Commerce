-- Connect each store to the seller application that created it.
ALTER TABLE "Store" ADD COLUMN "sellerApplicationId" TEXT;

UPDATE "Store" AS s
SET "sellerApplicationId" = sa."id"
FROM "SellerApplication" AS sa
WHERE sa."userId" = s."ownerId";

CREATE UNIQUE INDEX "Store_sellerApplicationId_key" ON "Store"("sellerApplicationId");

ALTER TABLE "Store" ADD CONSTRAINT "Store_sellerApplicationId_fkey"
FOREIGN KEY ("sellerApplicationId") REFERENCES "SellerApplication"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
