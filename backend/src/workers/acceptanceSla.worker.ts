import { Worker } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import {
  handleAcceptanceAutoCancel,
  handleAcceptanceReminder,
} from "../services/acceptanceSla.service.js";
import type { OrderAcceptanceSlaJob } from "../types/acceptanceSla.js";

const worker = new Worker<OrderAcceptanceSlaJob>(
  QUEUES.ORDER_ACCEPTANCE_SLA,
  async (job) =>
    job.data.kind === "REMINDER"
      ? handleAcceptanceReminder(job.data.orderId)
      : handleAcceptanceAutoCancel(job.data.orderId),
  {
    connection: redisConnection,
    concurrency: 5,
  },
);

worker.on("failed", (job, error) => {
  console.error(
    `Order acceptance SLA job ${job?.id ?? "unknown"} failed:`,
    error.message,
  );
});

export default worker;
