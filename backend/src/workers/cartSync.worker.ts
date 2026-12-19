import { Worker } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import type { CartSyncJobData } from "../queues/cartSync.queue.js";
import { isCartScope } from "../services/cart-cache.service.js";
import { applyLatestCartSnapshot } from "../services/cartSync.service.js";

const worker = new Worker<CartSyncJobData>(
  QUEUES.CART_SYNC,
  async (job) => {
    const scope = job.data?.scope;
    if (!isCartScope(scope)) {
      throw new Error("Invalid cart sync job payload.");
    }
    return applyLatestCartSnapshot(scope);
  },
  {
    connection: redisConnection,
    concurrency: 8,
    lockDuration: 60_000,
    stalledInterval: 30_000,
    maxStalledCount: 2,
  },
);

worker.on("failed", (job, err) => {
  console.error(`Cart sync job ${job?.id} failed: ${err.message}`);
});

worker.on("error", (err) => {
  console.error("Cart sync worker error:", err);
});

export default worker;
