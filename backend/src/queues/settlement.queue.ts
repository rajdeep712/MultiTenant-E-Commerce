import { Queue } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import type { SettlementSweepJob } from "../types/settlement.js";

export const settlementQueue = new Queue<SettlementSweepJob>(
  QUEUES.SETTLEMENT_SWEEP,
  {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 15_000 },
      removeOnComplete: 50,
      removeOnFail: 100,
    },
  },
);
