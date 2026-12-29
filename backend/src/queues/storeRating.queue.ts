import { Queue } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import type { StoreRatingRecomputeJob } from "../types/storeRating.js";

export const storeRatingQueue = new Queue<StoreRatingRecomputeJob>(
  QUEUES.STORE_RATING_RECOMPUTE,
  {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 15_000 },
      removeOnComplete: 200,
      removeOnFail: 300,
    },
  },
);

export const enqueueStoreRatingRecompute = async (
  storeId: string,
  reason?: string,
): Promise<void> => {
  if (!storeId) return;
  await storeRatingQueue.add("recompute", { storeId, reason });
};
