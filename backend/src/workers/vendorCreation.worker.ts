import { UnrecoverableError, Worker } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import {
  CashfreeApiError,
  CashfreeConfigError,
} from "../integrations/cashfree/client.js";
import { enqueueVendorPollJob } from "../jobs/vendorCreation.job.js";
import { redisConnection } from "../lib/redis.js";
import {
  createVendorForApplication,
  markVendorTimeout,
  syncVendorStatus,
  VendorValidationError,
} from "../services/vendor.service.js";
import type { VendorCreationJob } from "../types/vendorCreation.js";

const MAX_POLL_ATTEMPTS = 288;

function getPollDelay(attempt: number) {
  return attempt <= 15 ? 60_000 : 300_000;
}

function shouldRetry(error: unknown) {
  if (error instanceof VendorValidationError) return false;
  if (error instanceof CashfreeConfigError) return false;
  if (error instanceof CashfreeApiError) return error.retryable;
  return true;
}

const worker = new Worker<VendorCreationJob>(
  QUEUES.VENDOR_CREATION,
  async (job) => {
    const { applicationId } = job.data;

    if (job.data.mode === "create") {
      let result;

      try {
        result = await createVendorForApplication(
          applicationId,
          job.data.idempotencyKey,
        );
      } catch (error) {
        if (!shouldRetry(error)) {
          throw new UnrecoverableError(
            error instanceof Error
              ? error.message
              : "Vendor creation failed permanently.",
          );
        }

        throw error;
      }

      if (!result.terminal) {
        await enqueueVendorPollJob(applicationId, 1, getPollDelay(1));
      }

      return result;
    }

    if (job.data.attempt >= MAX_POLL_ATTEMPTS) {
      await markVendorTimeout(applicationId);
      return { status: "TIMEOUT", terminal: true };
    }

    const result = await syncVendorStatus(applicationId);

    if (!result.terminal) {
      const nextAttempt = job.data.attempt + 1;
      await enqueueVendorPollJob(
        applicationId,
        nextAttempt,
        getPollDelay(nextAttempt),
      );
    }

    return result;
  },
  {
    connection: redisConnection,
    concurrency: 3,
  },
);

worker.on("failed", (job, error) => {
  console.error(
    `Vendor creation job ${job?.id ?? "unknown"} failed:`,
    error.message,
  );
});

worker.on("completed", (job) => {
  console.log(`Vendor creation job ${job.id} completed`);
});

export default worker;
