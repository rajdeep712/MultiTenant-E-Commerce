import { documentVerificationQueue } from "../queues/documentVerification.queue.js";

export async function enqueueDocumentVerificationJob(
  submissionId: string,
  sellerApplicationId: string,
  userId: string,
  sellerName: string,
) {
  await documentVerificationQueue.add(
    "verify-documents",
    {
      submissionId,
      sellerApplicationId,
      userId,
      sellerName,
    },
    {
      jobId: `verify-${sellerApplicationId}-${submissionId}`,
    },
  );

  console.log("Job enque done")
}
