import { Worker } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import { reconcileOrderAcceptanceSla } from "../services/acceptanceSla.service.js";
import { settleEligibleSettlements } from "../services/settlement.service.js";
import { refreshAllStoreRatings } from "../services/storeRating.service.js";
import type { SettlementSweepJob } from "../types/settlement.js";

const worker = new Worker<SettlementSweepJob>(
  QUEUES.SETTLEMENT_SWEEP,
  async () => {
    const failures: string[] = [];

    try {
      const sla = await reconcileOrderAcceptanceSla();
      if (sla.failed > 0) {
        failures.push(
          `acceptance SLA reconciliation had ${sla.failed} failed action(s)`,
        );
      }
    } catch (error) {
      failures.push(
        `acceptance SLA reconciliation failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    try {
      const ratings = await refreshAllStoreRatings();
      if (ratings.failed > 0) {
        failures.push(
          `store rating refresh had ${ratings.failed} failed store(s)`,
        );
      }
    } catch (error) {
      failures.push(
        `store rating refresh failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    let settled: Awaited<ReturnType<typeof settleEligibleSettlements>> | null =
      null;
    try {
      settled = await settleEligibleSettlements();
    } catch (error) {
      failures.push(
        `settlement sweep failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    if (failures.length > 0) {
      throw new Error(`Daily maintenance completed with errors: ${failures.join("; ")}`);
    }

    return settled;
  },
  {
    connection: redisConnection,
    concurrency: 1,
  },
);

worker.on("failed", (job, error) => {
  console.error(
    `Daily maintenance job ${job?.id ?? "unknown"} failed:`,
    error.message,
  );
});

export default worker;
