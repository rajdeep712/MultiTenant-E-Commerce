-- CreateEnum
CREATE TYPE "SizeChartSourceType" AS ENUM ('BRAND_OFFICIAL', 'PLATFORM_STANDARD', 'PUBLIC_REFERENCE', 'ADMIN_IMPORTED', 'DEVELOPMENT_EXAMPLE', 'CUSTOM');

-- CreateEnum
CREATE TYPE "SizeChartVerification" AS ENUM ('UNVERIFIED', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "SizeChartBasis" AS ENUM ('BODY', 'GARMENT', 'PRODUCT_DIMENSIONS');

-- CreateEnum
CREATE TYPE "SizeChartStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "SizeChartFieldType" AS ENUM ('NUMBER', 'TEXT');

-- CreateTable
CREATE TABLE "SizeChart" (
    "id" TEXT NOT NULL,
    "storeId" TEXT,
    "seedKey" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "categorySlug" TEXT,
    "templateKey" TEXT NOT NULL,
    "sizeSystem" TEXT NOT NULL,
    "subtype" TEXT,
    "brand" TEXT,
    "fit" TEXT DEFAULT 'REGULAR',
    "market" TEXT NOT NULL DEFAULT 'IN',
    "sourceType" "SizeChartSourceType" NOT NULL DEFAULT 'CUSTOM',
    "sourceUrl" TEXT,
    "sourceLabel" TEXT,
    "verification" "SizeChartVerification" NOT NULL DEFAULT 'UNVERIFIED',
    "verificationNotes" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "basis" "SizeChartBasis" NOT NULL DEFAULT 'BODY',
    "unit" TEXT NOT NULL DEFAULT 'cm',
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "SizeChartStatus" NOT NULL DEFAULT 'ACTIVE',
    "isPlatform" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "clonedFromId" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SizeChart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SizeChartField" (
    "id" TEXT NOT NULL,
    "chartId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "unit" TEXT,
    "basis" "SizeChartBasis" NOT NULL DEFAULT 'BODY',
    "fieldType" "SizeChartFieldType" NOT NULL DEFAULT 'NUMBER',
    "required" BOOLEAN NOT NULL DEFAULT false,
    "helpText" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SizeChartField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SizeChartRow" (
    "id" TEXT NOT NULL,
    "chartId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "values" JSONB NOT NULL,
    "isFreeSize" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SizeChartRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductSizeConfig" (
    "id" TEXT NOT NULL,
    "productGroupId" TEXT NOT NULL,
    "chartId" TEXT,
    "chartVersion" INTEGER,
    "useSizeChart" BOOLEAN NOT NULL DEFAULT false,
    "templateKey" TEXT,
    "sizeSystem" TEXT,
    "subtype" TEXT,
    "selectedSizes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "nestedSizeEnabled" BOOLEAN NOT NULL DEFAULT false,
    "chartSnapshot" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductSizeConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VariantSizeInventory" (
    "id" TEXT NOT NULL,
    "productVariantId" TEXT NOT NULL,
    "chartId" TEXT,
    "sizeLabel" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "lowStockThreshold" INTEGER NOT NULL DEFAULT 5,
    "variantStatus" "VariantStatus" NOT NULL DEFAULT 'OUT_OF_STOCK',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VariantSizeInventory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SizeChart_seedKey_key" ON "SizeChart"("seedKey");

-- CreateIndex
CREATE INDEX "SizeChart_storeId_idx" ON "SizeChart"("storeId");

-- CreateIndex
CREATE INDEX "SizeChart_categorySlug_idx" ON "SizeChart"("categorySlug");

-- CreateIndex
CREATE INDEX "SizeChart_brand_idx" ON "SizeChart"("brand");

-- CreateIndex
CREATE INDEX "SizeChart_isPlatform_status_idx" ON "SizeChart"("isPlatform", "status");

-- CreateIndex
CREATE INDEX "SizeChartField_chartId_idx" ON "SizeChartField"("chartId");

-- CreateIndex
CREATE UNIQUE INDEX "SizeChartField_chartId_key_key" ON "SizeChartField"("chartId", "key");

-- CreateIndex
CREATE INDEX "SizeChartRow_chartId_idx" ON "SizeChartRow"("chartId");

-- CreateIndex
CREATE UNIQUE INDEX "SizeChartRow_chartId_label_key" ON "SizeChartRow"("chartId", "label");

-- CreateIndex
CREATE UNIQUE INDEX "ProductSizeConfig_productGroupId_key" ON "ProductSizeConfig"("productGroupId");

-- CreateIndex
CREATE INDEX "ProductSizeConfig_chartId_idx" ON "ProductSizeConfig"("chartId");

-- CreateIndex
CREATE INDEX "VariantSizeInventory_productVariantId_idx" ON "VariantSizeInventory"("productVariantId");

-- CreateIndex
CREATE INDEX "VariantSizeInventory_chartId_idx" ON "VariantSizeInventory"("chartId");

-- CreateIndex
CREATE UNIQUE INDEX "VariantSizeInventory_productVariantId_sizeLabel_key" ON "VariantSizeInventory"("productVariantId", "sizeLabel");

-- AddForeignKey
ALTER TABLE "SizeChart" ADD CONSTRAINT "SizeChart_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SizeChartField" ADD CONSTRAINT "SizeChartField_chartId_fkey" FOREIGN KEY ("chartId") REFERENCES "SizeChart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SizeChartRow" ADD CONSTRAINT "SizeChartRow_chartId_fkey" FOREIGN KEY ("chartId") REFERENCES "SizeChart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductSizeConfig" ADD CONSTRAINT "ProductSizeConfig_productGroupId_fkey" FOREIGN KEY ("productGroupId") REFERENCES "ProductGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductSizeConfig" ADD CONSTRAINT "ProductSizeConfig_chartId_fkey" FOREIGN KEY ("chartId") REFERENCES "SizeChart"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VariantSizeInventory" ADD CONSTRAINT "VariantSizeInventory_productVariantId_fkey" FOREIGN KEY ("productVariantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VariantSizeInventory" ADD CONSTRAINT "VariantSizeInventory_chartId_fkey" FOREIGN KEY ("chartId") REFERENCES "SizeChart"("id") ON DELETE SET NULL ON UPDATE CASCADE;
