import { Queue } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import type { VendorCreationJob } from "../types/vendorCreation.js";

export const vendorCreationQueue = new Queue<VendorCreationJob>(
  QUEUES.VENDOR_CREATION,
  {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 10_000,
      },
      removeOnComplete: 100,
      removeOnFail: 500,
    },
  },
);
