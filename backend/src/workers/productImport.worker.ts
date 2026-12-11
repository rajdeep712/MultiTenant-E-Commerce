import { Worker } from "bullmq";

import { redisConnection } from "../lib/redis.js";
import { QUEUES } from "../constants/queueNames.js";
import { processBulkImport } from "../services/bulkImport.service.js";
import type { ProductImportJobData } from "../queues/productImport.queue.js";

const worker = new Worker<ProductImportJobData>(
  QUEUES.PRODUCT_IMPORT,

  async (job) => {
    await processBulkImport(job.data.importId);
  },

  {
    connection: redisConnection,

    concurrency: 1,
  },
);

worker.on("failed", (job, err) => {
  console.error(`Product import job ${job?.id} failed: ${err.message}`);
});

worker.on("error", (err) => {
  console.error("Product import worker error:", err);
});

export default worker;
