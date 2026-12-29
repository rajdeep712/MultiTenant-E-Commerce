-- CreateEnum
CREATE TYPE "StoreRatingDisplayState" AS ENUM ('NEW', 'RATED');

-- CreateEnum
CREATE TYPE "OrderCancellationSource" AS ENUM ('BUYER', 'SELLER', 'AUTO_ACCEPTANCE_SLA');

-- CreateEnum
CREATE TYPE "RefundKind" AS ENUM ('CANCELLATION', 'RETURN');

-- CreateEnum
CREATE TYPE "ReturnReasonCode" AS ENUM (
    'DAMAGED',
    'DEFECTIVE',
    'WRONG_ITEM',
    'NOT_AS_DESCRIBED',
    'MISSING_PARTS',
    'CHANGED_MIND',
    'ORDERED_WRONG',
    'UNDETERMINED'
);

-- CreateEnum
CREATE TYPE "ReturnFault" AS ENUM ('BUYER', 'SELLER', 'UNDETERMINED');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'ORDER_ACCEPTANCE_REMINDER';
ALTER TYPE "NotificationType" ADD VALUE 'ORDER_AUTO_CANCELLED';

-- CreateTable
CREATE TABLE "StoreRatingSnapshot" (
    "storeId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "displayState" "StoreRatingDisplayState" NOT NULL DEFAULT 'NEW',
    "componentProduct" DOUBLE PRECISION NOT NULL,
    "componentReturnHealth" DOUBLE PRECISION NOT NULL,
    "componentAcceptance" DOUBLE PRECISION NOT NULL,
    "componentCancellation" DOUBLE PRECISION NOT NULL,
    "verifiedReviewCount" INTEGER NOT NULL DEFAULT 0,
    "deliveredOrderCount" INTEGER NOT NULL DEFAULT 0,
    "penalizedReturnOrderCount" INTEGER NOT NULL DEFAULT 0,
    "acceptedOrderCount" INTEGER NOT NULL DEFAULT 0,
    "manualCancelCount" INTEGER NOT NULL DEFAULT 0,
    "nonAcceptanceCount" INTEGER NOT NULL DEFAULT 0,
    "publishedProductCount" INTEGER NOT NULL DEFAULT 0,
    "storeAgeDays" INTEGER NOT NULL DEFAULT 0,
    "formulaVersion" INTEGER NOT NULL DEFAULT 1,
    "reviewWindowStartAt" TIMESTAMP(3) NOT NULL,
    "orderWindowStartAt" TIMESTAMP(3) NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreRatingSnapshot_pkey" PRIMARY KEY ("storeId")
);

-- AlterTable Order
ALTER TABLE "Order"
ADD COLUMN "acceptanceDeadline" TIMESTAMP(3),
ADD COLUMN "acceptanceReminderSentAt" TIMESTAMP(3),
ADD COLUMN "acceptanceSlaClaimedAt" TIMESTAMP(3),
ADD COLUMN "acceptanceAutoCancelledEmailSentAt" TIMESTAMP(3),
ADD COLUMN "cancellationSource" "OrderCancellationSource";

-- Backfill historical cancellation source.
UPDATE "Order"
SET "cancellationSource" = CASE
    WHEN "cancelledBy" = 'BUYER' THEN 'BUYER'::"OrderCancellationSource"
    WHEN "cancelledBy" = 'SELLER' THEN 'SELLER'::"OrderCancellationSource"
    ELSE NULL
END
WHERE "status" = 'CANCELLED';

-- AlterTable Refund
ALTER TABLE "Refund"
ADD COLUMN "kind" "RefundKind",
ADD COLUMN "returnReasonCode" "ReturnReasonCode",
ADD COLUMN "returnFault" "ReturnFault";

-- Backfill historical refund kind.
UPDATE "Refund" r
SET "kind" = CASE
    WHEN r."orderItemId" IS NOT NULL OR o."status" = 'RETURNED' THEN 'RETURN'::"RefundKind"
    ELSE 'CANCELLATION'::"RefundKind"
END
FROM "Order" o
WHERE r."orderId" = o.id;

UPDATE "Refund"
SET "kind" = 'CANCELLATION'::"RefundKind"
WHERE "kind" IS NULL;

ALTER TABLE "Refund" ALTER COLUMN "kind" SET NOT NULL;

-- Backfill return reason classifications from the legacy reason prefixes.
UPDATE "Refund"
SET "returnReasonCode" = CASE split_part(COALESCE("reason", ''), ' — ', 1)
    WHEN 'Item is damaged' THEN 'DAMAGED'::"ReturnReasonCode"
    WHEN 'Item arrived damaged' THEN 'DAMAGED'::"ReturnReasonCode"
    WHEN 'Item is defective or not working' THEN 'DEFECTIVE'::"ReturnReasonCode"
    WHEN 'Wrong item received' THEN 'WRONG_ITEM'::"ReturnReasonCode"
    WHEN 'Wrong item or size received' THEN 'WRONG_ITEM'::"ReturnReasonCode"
    WHEN 'Item does not match description' THEN 'NOT_AS_DESCRIBED'::"ReturnReasonCode"
    WHEN 'Parts or accessories are missing' THEN 'MISSING_PARTS'::"ReturnReasonCode"
    WHEN 'Changed my mind' THEN 'CHANGED_MIND'::"ReturnReasonCode"
    WHEN 'Ordered wrong item or size' THEN 'ORDERED_WRONG'::"ReturnReasonCode"
    ELSE 'UNDETERMINED'::"ReturnReasonCode"
END
WHERE "kind" = 'RETURN';

UPDATE "Refund"
SET "returnFault" = CASE
    WHEN "returnReasonCode" IN (
        'DAMAGED'::"ReturnReasonCode",
        'DEFECTIVE'::"ReturnReasonCode",
        'WRONG_ITEM'::"ReturnReasonCode",
        'NOT_AS_DESCRIBED'::"ReturnReasonCode",
        'MISSING_PARTS'::"ReturnReasonCode"
    ) THEN 'SELLER'::"ReturnFault"
    WHEN "returnReasonCode" IN (
        'CHANGED_MIND'::"ReturnReasonCode",
        'ORDERED_WRONG'::"ReturnReasonCode"
    ) THEN 'BUYER'::"ReturnFault"
    ELSE 'UNDETERMINED'::"ReturnFault"
END
WHERE "kind" = 'RETURN';

-- Notification: one notification per order/type instead of one per order.
DROP INDEX "Notification_orderId_key";
CREATE UNIQUE INDEX "Notification_orderId_type_key" ON "Notification"("orderId", "type");

-- CreateIndex
CREATE INDEX "Order_status_paymentStatus_acceptanceDeadline_idx" ON "Order"("status", "paymentStatus", "acceptanceDeadline");

CREATE INDEX "Order_storeId_paymentStatus_paidAt_idx" ON "Order"("storeId", "paymentStatus", "paidAt");

CREATE INDEX "Refund_orderId_kind_status_idx" ON "Refund"("orderId", "kind", "status");

CREATE INDEX "Refund_kind_status_returnFault_idx" ON "Refund"("kind", "status", "returnFault");

CREATE INDEX "StoreRatingSnapshot_displayState_score_idx" ON "StoreRatingSnapshot"("displayState", "score");

-- AddForeignKey
ALTER TABLE "StoreRatingSnapshot" ADD CONSTRAINT "StoreRatingSnapshot_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
