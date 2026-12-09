import { Worker } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import { settleEligibleSettlements } from "../services/settlement.service.js";
import type { SettlementSweepJob } from "../types/settlement.js";

const worker = new Worker<SettlementSweepJob>(
  QUEUES.SETTLEMENT_SWEEP,
  async () => {
    return settleEligibleSettlements();
  },
  {
    connection: redisConnection,
    concurrency: 1,
  },
);

worker.on("failed", (job, error) => {
  console.error(
    `Settlement sweep job ${job?.id ?? "unknown"} failed:`,
    error.message,
  );
});

export default worker;
