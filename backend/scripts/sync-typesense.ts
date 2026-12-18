import "dotenv/config";
import prisma from "../src/db/prisma.js";
import {
  PRODUCTS_V2_COLLECTION,
  deleteLegacyProductsCollectionIfPresent,
  ensureProductsV2Collection,
  ensureTypesenseCollections,
  upsertProductsAlias,
} from "../src/lib/typesense.js";
import {
  syncProductsBatchToSearch,
  syncStoreToSearch,
} from "../src/services/search-sync.service.js";
import { getEmbeddingVersion } from "../src/services/search/searchContent.js";
import { scheduleSearchSync } from "../src/services/search/searchTask.service.js";

const BACKFILL_BATCH_SIZE = 100;

const main = async () => {
  const args = new Set(process.argv.slice(2));
  const cutover = args.has("--cutover");

  if (cutover) {
    await ensureProductsV2Collection();
    process.env.TYPESENSE_PRODUCTS_WRITE_COLLECTION = PRODUCTS_V2_COLLECTION;
    process.env.TYPESENSE_SKIP_PRODUCTS_ALIAS_INIT = "true";
  }

  await ensureTypesenseCollections();

  let synced = 0;
  let deleted = 0;
  let embedded = 0;
  const pendingEmbeddingIds = new Set<string>();
  let cursor: string | undefined;
  let batches = 0;

  while (true) {
    const groups = await prisma.productGroup.findMany({
      select: { id: true },
      orderBy: { id: "asc" },
      take: BACKFILL_BATCH_SIZE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    if (groups.length === 0) break;

    const result = await syncProductsBatchToSearch(
      groups.map((group) => group.id),
    );
    synced += result.synced;
    deleted += result.deleted;
    embedded += result.embedded;
    for (const groupId of result.pendingEmbeddingIds) {
      pendingEmbeddingIds.add(groupId);
    }
    batches += 1;
    cursor = groups[groups.length - 1]?.id;
    if (groups.length < BACKFILL_BATCH_SIZE) break;
  }

  let legacyRemoved = false;
  if (cutover) {
    legacyRemoved = await deleteLegacyProductsCollectionIfPresent();
    await upsertProductsAlias();
    delete process.env.TYPESENSE_SKIP_PRODUCTS_ALIAS_INIT;
    delete process.env.TYPESENSE_PRODUCTS_WRITE_COLLECTION;
  }

  const stores = await prisma.store.findMany({
    where: { isActive: true },
    select: { id: true },
  });
  for (const store of stores) {
    await syncStoreToSearch(store.id);
  }

  if (pendingEmbeddingIds.size > 0) {
    await scheduleSearchSync([...pendingEmbeddingIds]);
  }

  console.log(
    [
      `Typesense backfill complete: ${synced} products synced, ${deleted} removed, ${embedded} embedded, ${stores.length} stores synced.`,
      `Embedding version: ${getEmbeddingVersion()}`,
      `Batches: ${batches}${cutover ? `, cutover alias products -> ${PRODUCTS_V2_COLLECTION}${legacyRemoved ? " (legacy concrete collection removed)" : ""}` : ""}`,
      pendingEmbeddingIds.size > 0
        ? `${pendingEmbeddingIds.size} products still need embeddings; queued search tasks for retry.`
        : "All indexed products have embeddings.",
    ].join("\n"),
  );
};

void main()
  .catch((error) => {
    console.error("Typesense backfill failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    const [{ searchSyncQueue }, { cacheRedis }, { redisConnection }] =
      await Promise.all([
        import("../src/queues/searchSync.queue.js"),
        import("../src/lib/cache.js"),
        import("../src/lib/redis.js"),
      ]);
    await Promise.allSettled([
      prisma.$disconnect(),
      searchSyncQueue.close(),
      cacheRedis ? cacheRedis.quit() : Promise.resolve(),
      redisConnection.quit(),
    ]);
  });
