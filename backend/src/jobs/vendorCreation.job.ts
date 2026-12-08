import { randomUUID } from "crypto";

import { vendorCreationQueue } from "../queues/vendorCreation.queue.js";
import type { VendorCreationJob } from "../types/vendorCreation.js";

const CREATE_JOB_ID = (applicationId: string) =>
  `vendor-create-${applicationId}`;

const POLL_JOB_ID = (applicationId: string, attempt: number) =>
  `vendor-poll-${applicationId}-${attempt}`;

async function removeFinishedJob(jobId: string) {
  const existingJob = await vendorCreationQueue.getJob(jobId);

  if (!existingJob) return;

  const state = await existingJob.getState();

  if (state === "completed" || state === "failed") {
    await existingJob.remove().catch(() => undefined);
  }
}

export async function enqueueVendorCreationJob(applicationId: string) {
  const jobId = CREATE_JOB_ID(applicationId);
  const existingJob = await vendorCreationQueue.getJob(jobId);

  if (existingJob) {
    const state = await existingJob.getState();

    if (state === "waiting" || state === "active" || state === "delayed") {
      return existingJob;
    }

    await removeFinishedJob(jobId);
  }

  const data: VendorCreationJob = {
    applicationId,
    mode: "create",
    attempt: 0,
    idempotencyKey: randomUUID(),
  };

  return vendorCreationQueue.add("create-vendor", data, { jobId });
}

export async function enqueueVendorPollJob(
  applicationId: string,
  attempt: number,
  delayMs: number,
) {
  const jobId = POLL_JOB_ID(applicationId, attempt);
  await removeFinishedJob(jobId);

  const data: VendorCreationJob = {
    applicationId,
    mode: "poll",
    attempt,
  };

  return vendorCreationQueue.add("poll-vendor", data, {
    jobId,
    delay: delayMs,
    attempts: 1,
  });
}
