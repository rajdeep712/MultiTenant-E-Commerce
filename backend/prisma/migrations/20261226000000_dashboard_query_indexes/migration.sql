-- Composite indexes aligned with dashboard tenant, date-range, sort, and filter patterns.
-- Replaces single-column indexes that are now covered by a composite prefix.

-- Order
DROP INDEX IF EXISTS "Order_storeId_idx";
DROP INDEX IF EXISTS "Order_checkoutId_idx";
CREATE INDEX "Order_storeId_createdAt_idx" ON "Order"("storeId", "createdAt" DESC);
CREATE INDEX "Order_storeId_status_createdAt_idx" ON "Order"("storeId", "status", "createdAt" DESC);
CREATE INDEX "Order_storeId_buyerId_createdAt_idx" ON "Order"("storeId", "buyerId", "createdAt" DESC);
CREATE INDEX "Order_storeId_status_paymentStatus_idx" ON "Order"("storeId", "status", "paymentStatus");

-- OrderItem
DROP INDEX IF EXISTS "OrderItem_orderId_idx";
CREATE INDEX "OrderItem_orderId_variantId_idx" ON "OrderItem"("orderId", "variantId");

-- Refund
DROP INDEX IF EXISTS "Refund_orderId_idx";
CREATE INDEX "Refund_orderId_createdAt_idx" ON "Refund"("orderId", "createdAt" DESC);

-- Product catalog
DROP INDEX IF EXISTS "ProductGroup_storeId_idx";
CREATE INDEX "ProductGroup_storeId_categoryId_idx" ON "ProductGroup"("storeId", "categoryId");
CREATE INDEX "ProductGroup_storeId_brand_idx" ON "ProductGroup"("storeId", "brand");
CREATE INDEX "ProductGroup_storeId_title_id_idx" ON "ProductGroup"("storeId", "title", "id");

DROP INDEX IF EXISTS "ProductVariant_productGroupId_idx";
CREATE INDEX "ProductVariant_productGroupId_createdAt_idx" ON "ProductVariant"("productGroupId", "createdAt" DESC);
CREATE INDEX "ProductVariant_productGroupId_status_variantStatus_createdAt_idx" ON "ProductVariant"("productGroupId", "status", "variantStatus", "createdAt" DESC);

DROP INDEX IF EXISTS "ProductImage_productVariantId_idx";
CREATE INDEX "ProductImage_productVariantId_isCover_createdAt_idx" ON "ProductImage"("productVariantId", "isCover" DESC, "createdAt" ASC);

DROP INDEX IF EXISTS "VariantSizeInventory_productVariantId_idx";
CREATE INDEX "VariantSizeInventory_productVariantId_sortOrder_idx" ON "VariantSizeInventory"("productVariantId", "sortOrder");

-- Settlements and payouts
DROP INDEX IF EXISTS "Settlement_storeId_idx";
CREATE INDEX "Settlement_storeId_createdAt_eligibleAt_idx" ON "Settlement"("storeId", "createdAt" DESC, "eligibleAt" DESC);
CREATE INDEX "Settlement_storeId_status_createdAt_eligibleAt_idx" ON "Settlement"("storeId", "status", "createdAt" DESC, "eligibleAt" DESC);

DROP INDEX IF EXISTS "Payout_storeId_idx";
CREATE INDEX "Payout_storeId_status_paidAt_createdAt_idx" ON "Payout"("storeId", "status", "paidAt" DESC, "createdAt" DESC);

-- Coupons
DROP INDEX IF EXISTS "Coupon_storeId_deletedAt_idx";
CREATE INDEX "Coupon_storeId_deletedAt_createdAt_idx" ON "Coupon"("storeId", "deletedAt", "createdAt" DESC);
CREATE INDEX "CouponRedemption_storeId_couponId_createdAt_idx" ON "CouponRedemption"("storeId", "couponId", "createdAt" DESC);

DROP INDEX IF EXISTS "CouponRedemptionItem_couponId_idx";
CREATE INDEX "CouponRedemptionItem_couponId_productGroupId_variantId_idx" ON "CouponRedemptionItem"("couponId", "productGroupId", "variantId");

-- Cart and wishlist analytics
DROP INDEX IF EXISTS "StoreCartItem_storeId_idx";
CREATE INDEX "StoreCartItem_storeId_createdAt_id_idx" ON "StoreCartItem"("storeId", "createdAt", "id");

DROP INDEX IF EXISTS "CartItem_variantId_idx";
CREATE INDEX "CartItem_variantId_createdAt_id_idx" ON "CartItem"("variantId", "createdAt", "id");

DROP INDEX IF EXISTS "WishlistItem_productGroupId_idx";
CREATE INDEX "WishlistItem_productGroupId_createdAt_id_idx" ON "WishlistItem"("productGroupId", "createdAt", "id");

-- Daily stats
DROP INDEX IF EXISTS "StoreDailyStat_storeId_idx";
