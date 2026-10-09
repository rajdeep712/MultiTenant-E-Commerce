import { Worker } from "bullmq";
import { redisConnection } from "../lib/redis.js";
import { QUEUES } from "../constants/queueNames.js";
import { verifySubmission } from "../services/verification/verification.service.js";

const worker = new Worker(
  QUEUES.DOCUMENT_VERIFICATION,

  async (job) => {
    await verifySubmission(job.data.submissionId);
  },

  {
    connection: redisConnection,

    concurrency: 5,
  },
);

// Listen for failed jobs
worker.on("failed", (job, err) => {
  console.error(`Job ${job!.id} failed: ${err.message}`);
});

// Listen for worker errors (e.g., connection issues)
worker.on("error", (err) => {
  console.error("Worker error:", err);
});
