-- AlterTable
ALTER TABLE "ProductGroup" ADD COLUMN "searchKeywords" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "ProductSearchState" (
    "productGroupId" TEXT NOT NULL,
    "embeddedContentHash" TEXT,
    "embeddingVersion" TEXT,
    "embeddingBytes" BYTEA,
    "embeddingDimensions" INTEGER,
    "embeddedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductSearchState_pkey" PRIMARY KEY ("productGroupId")
);

-- CreateTable
CREATE TABLE "SearchIndexTask" (
    "productGroupId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SearchIndexTask_pkey" PRIMARY KEY ("productGroupId")
);

-- CreateIndex
CREATE INDEX "SearchIndexTask_availableAt_lockedAt_idx" ON "SearchIndexTask"("availableAt", "lockedAt");

-- AddForeignKey
ALTER TABLE "ProductSearchState" ADD CONSTRAINT "ProductSearchState_productGroupId_fkey" FOREIGN KEY ("productGroupId") REFERENCES "ProductGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
