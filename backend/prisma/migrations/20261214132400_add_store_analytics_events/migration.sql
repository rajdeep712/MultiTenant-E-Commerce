-- CreateEnum
CREATE TYPE "AnalyticsEventType" AS ENUM ('PAGE_VIEW', 'PRODUCT_VIEW', 'PRODUCT_CLICK');

-- CreateEnum
CREATE TYPE "AnalyticsChannel" AS ENUM ('MARKETPLACE', 'STOREFRONT');

-- CreateTable
CREATE TABLE "StoreAnalyticsEvent" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "type" "AnalyticsEventType" NOT NULL,
    "channel" "AnalyticsChannel" NOT NULL,
    "visitorId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "productGroupId" TEXT,
    "source" TEXT NOT NULL DEFAULT 'direct',
    "referrer" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "device" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoreAnalyticsEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StoreAnalyticsEvent_storeId_createdAt_idx" ON "StoreAnalyticsEvent"("storeId", "createdAt");

-- CreateIndex
CREATE INDEX "StoreAnalyticsEvent_storeId_type_createdAt_idx" ON "StoreAnalyticsEvent"("storeId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "StoreAnalyticsEvent_storeId_channel_createdAt_idx" ON "StoreAnalyticsEvent"("storeId", "channel", "createdAt");

-- CreateIndex
CREATE INDEX "StoreAnalyticsEvent_storeId_source_createdAt_idx" ON "StoreAnalyticsEvent"("storeId", "source", "createdAt");

-- CreateIndex
CREATE INDEX "StoreAnalyticsEvent_productGroupId_type_createdAt_idx" ON "StoreAnalyticsEvent"("productGroupId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "StoreAnalyticsEvent_sessionId_idx" ON "StoreAnalyticsEvent"("sessionId");

-- CreateIndex
CREATE INDEX "StoreAnalyticsEvent_visitorId_idx" ON "StoreAnalyticsEvent"("visitorId");

-- AddForeignKey
ALTER TABLE "StoreAnalyticsEvent" ADD CONSTRAINT "StoreAnalyticsEvent_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
