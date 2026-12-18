import { Worker } from "bullmq";

import prisma from "../db/prisma.js";
import { redisConnection } from "../lib/redis.js";
import { QUEUES } from "../constants/queueNames.js";
import { syncStoreToSearch } from "../services/search-sync.service.js";
import { refreshProductStockCaches } from "../services/product-cache.service.js";
import {
  enqueuePendingSearchTasks,
  markSearchIndexDirty,
  processSearchIndexTask,
  scheduleSearchSyncForStore,
} from "../services/search/searchTask.service.js";
import type { SearchSyncJobData } from "../queues/searchSync.queue.js";

const runProductTask = async (groupId: string): Promise<void> => {
  const existing = await prisma.searchIndexTask.findUnique({
    where: { productGroupId: groupId },
    select: { productGroupId: true },
  });
  if (!existing) {
    await markSearchIndexDirty(prisma, groupId);
  }
  await processSearchIndexTask(groupId);
};

const worker = new Worker<SearchSyncJobData>(
  QUEUES.SEARCH_SYNC,
  async (job) => {
    const data = job.data;
    switch (data.type) {
      case "SYNC_PRODUCT":
        await runProductTask(data.groupId);
        break;
      case "SYNC_PRODUCTS_BATCH":
        for (const groupId of data.groupIds) {
          await runProductTask(groupId);
        }
        break;
      case "DELETE_PRODUCT":
        await runProductTask(data.groupId);
        break;
      case "SYNC_STORE":
        await syncStoreToSearch(data.storeId);
        break;
      case "SYNC_STORE_VERIFICATION":
        await scheduleSearchSyncForStore(data.storeId);
        break;
      case "INCREMENT_ORDER_COUNT":
        await runProductTask(data.groupId);
        break;
      case "REFRESH_AFTER_ORDER":
        await refreshProductStockCaches(data.groupIds);
        break;
    }
  },
  {
    connection: redisConnection,
    concurrency: 4,
    lockDuration: 120_000,
    stalledInterval: 60_000,
    maxStalledCount: 2,
  },
);

worker.on("failed", (job, err) => {
  console.error(`Search sync job ${job?.id} failed: ${err.message}`);
});

worker.on("error", (err) => {
  console.error("Search sync worker error:", err);
});

let sweepInProgress = false;
const sweepPendingSearchTasks = async (): Promise<void> => {
  if (sweepInProgress) return;
  sweepInProgress = true;
  try {
    await enqueuePendingSearchTasks(100);
  } catch (error) {
    console.error(
      "Search task sweep failed:",
      error instanceof Error ? error.message : error,
    );
  } finally {
    sweepInProgress = false;
  }
};

void sweepPendingSearchTasks();
const sweepTimer = setInterval(() => {
  void sweepPendingSearchTasks();
}, 30_000);
sweepTimer.unref?.();

export default worker;
