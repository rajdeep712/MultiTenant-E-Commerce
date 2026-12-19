-- Applied Redis cart versions per cart scope ("market:{userId}" or
-- "store:{storeId}:user:{userId}") so stale snapshot jobs cannot overwrite
-- newer cart state.
CREATE TABLE "CartSyncState" (
    "scope" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CartSyncState_pkey" PRIMARY KEY ("scope")
);
