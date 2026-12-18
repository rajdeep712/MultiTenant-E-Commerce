import { Queue } from "bullmq";

import { redisConnection } from "../lib/redis.js";
import { QUEUES } from "../constants/queueNames.js";

export type SearchSyncJobData =
  | { type: "SYNC_PRODUCT"; groupId: string }
  | { type: "SYNC_PRODUCTS_BATCH"; groupIds: string[] }
  | { type: "DELETE_PRODUCT"; groupId: string }
  | { type: "SYNC_STORE"; storeId: string }
  | { type: "SYNC_STORE_VERIFICATION"; storeId: string }
  | { type: "INCREMENT_ORDER_COUNT"; groupId: string }
  | { type: "REFRESH_AFTER_ORDER"; groupIds: string[] };

export const searchSyncQueue = new Queue<SearchSyncJobData>(QUEUES.SEARCH_SYNC, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 3000,
    },
    removeOnComplete: 200,
    removeOnFail: 500,
  },
});
