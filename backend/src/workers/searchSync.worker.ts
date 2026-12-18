import { Worker } from "bullmq";

import { redisConnection } from "../lib/redis.js";
import { QUEUES } from "../constants/queueNames.js";
import {
  deleteProductFromSearch,
  syncProductToSearch,
  syncProductsBatchToSearch,
  syncStoreProductsVerification,
  syncStoreToSearch,
} from "../services/search-sync.service.js";
import { refreshProductStockCaches } from "../services/product-cache.service.js";
import type { SearchSyncJobData } from "../queues/searchSync.queue.js";

const worker = new Worker<SearchSyncJobData>(
  QUEUES.SEARCH_SYNC,
  async (job) => {
    const data = job.data;
    switch (data.type) {
      case "SYNC_PRODUCT":
        await syncProductToSearch(data.groupId);
        break;
      case "SYNC_PRODUCTS_BATCH":
        await syncProductsBatchToSearch(data.groupIds);
        break;
      case "DELETE_PRODUCT":
        await deleteProductFromSearch(data.groupId);
        break;
      case "SYNC_STORE":
        await syncStoreToSearch(data.storeId);
        break;
      case "SYNC_STORE_VERIFICATION":
        await syncStoreProductsVerification(data.storeId);
        break;
      case "INCREMENT_ORDER_COUNT":
        await syncProductToSearch(data.groupId);
        break;
      case "REFRESH_AFTER_ORDER":
        await refreshProductStockCaches(data.groupIds);
        break;
    }
  },
  {
    connection: redisConnection,
    concurrency: 4,
  },
);

worker.on("failed", (job, err) => {
  console.error(`Search sync job ${job?.id} failed: ${err.message}`);
});

worker.on("error", (err) => {
  console.error("Search sync worker error:", err);
});

export default worker;
