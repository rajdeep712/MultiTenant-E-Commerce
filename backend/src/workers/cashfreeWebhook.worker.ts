import { Worker } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import { processWebhookEvent } from "../services/webhook.service.js";
import type { CashfreeWebhookJob } from "../types/cashfreeWebhook.js";

const worker = new Worker<CashfreeWebhookJob>(
  QUEUES.CASHFREE_WEBHOOK,
  async (job) => {
    await processWebhookEvent(job.data.webhookEventId);
    return { processed: true };
  },
  {
    connection: redisConnection,
    concurrency: 5,
  },
);

worker.on("failed", (job, error) => {
  console.error(
    `Cashfree webhook job ${job?.id ?? "unknown"} failed:`,
    error.message,
  );
});

export default worker;
