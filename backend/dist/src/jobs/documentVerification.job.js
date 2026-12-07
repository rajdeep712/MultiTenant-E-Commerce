import { documentVerificationQueue } from "../queues/documentVerification.queue.js";
export async function enqueueDocumentVerificationJob(submissionId, sellerApplicationId, userId, sellerName) {
    await documentVerificationQueue.add("verify-documents", {
        submissionId,
        sellerApplicationId,
        userId,
        sellerName,
    }, {
        jobId: `verify-${sellerApplicationId}-${submissionId}`,
    });
    console.log("Job enque done");
}
