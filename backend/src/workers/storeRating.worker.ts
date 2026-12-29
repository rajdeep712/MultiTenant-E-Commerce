import { Worker } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import { refreshStoreRating } from "../services/storeRating.service.js";
import type { StoreRatingRecomputeJob } from "../types/storeRating.js";

const worker = new Worker<StoreRatingRecomputeJob>(
  QUEUES.STORE_RATING_RECOMPUTE,
  async (job) => refreshStoreRating(job.data.storeId),
  {
    connection: redisConnection,
    concurrency: 4,
  },
);

worker.on("failed", (job, error) => {
  console.error(
    `Store rating recompute job ${job?.id ?? "unknown"} failed:`,
    error.message,
  );
});

export default worker;
