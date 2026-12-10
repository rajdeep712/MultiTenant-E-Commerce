import { cashfreeWebhookQueue } from "../queues/cashfreeWebhook.queue.js";
export async function enqueueCashfreeWebhookJob(webhookEventId) {
    const data = { webhookEventId };
    return cashfreeWebhookQueue.add("process-cashfree-webhook", data, {
        jobId: `cashfree-webhook-${webhookEventId}`,
    });
}
