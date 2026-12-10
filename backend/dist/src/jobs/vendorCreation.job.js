import { randomUUID } from "crypto";
import { vendorCreationQueue } from "../queues/vendorCreation.queue.js";
const CREATE_JOB_ID = (applicationId) => `vendor-create-${applicationId}`;
const POLL_JOB_ID = (applicationId, attempt) => `vendor-poll-${applicationId}-${attempt}`;
async function removeFinishedJob(jobId) {
    const existingJob = await vendorCreationQueue.getJob(jobId);
    if (!existingJob)
        return;
    const state = await existingJob.getState();
    if (state === "completed" || state === "failed") {
        await existingJob.remove().catch(() => undefined);
    }
}
export async function enqueueVendorCreationJob(applicationId) {
    const jobId = CREATE_JOB_ID(applicationId);
    const existingJob = await vendorCreationQueue.getJob(jobId);
    if (existingJob) {
        const state = await existingJob.getState();
        if (state === "waiting" || state === "active" || state === "delayed") {
            return existingJob;
        }
        await removeFinishedJob(jobId);
    }
    const data = {
        applicationId,
        mode: "create",
        attempt: 0,
        idempotencyKey: randomUUID(),
    };
    return vendorCreationQueue.add("create-vendor", data, { jobId });
}
export async function enqueueVendorPollJob(applicationId, attempt, delayMs) {
    const jobId = POLL_JOB_ID(applicationId, attempt);
    await removeFinishedJob(jobId);
    const data = {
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
