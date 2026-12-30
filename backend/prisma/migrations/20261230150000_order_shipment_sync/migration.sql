ALTER TABLE "Order"
  ADD COLUMN "shippingAwb" TEXT,
  ADD COLUMN "shipmentSyncAt" TIMESTAMP(3),
  ADD COLUMN "shipmentSyncVersion" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "shipmentSyncAttempts" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Order_shipmentSyncAt_idx" ON "Order"("shipmentSyncAt");
