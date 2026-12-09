import { cashfreeWebhookQueue } from "../queues/cashfreeWebhook.queue.js";
import type { CashfreeWebhookJob } from "../types/cashfreeWebhook.js";

export async function enqueueCashfreeWebhookJob(webhookEventId: string) {
  const data: CashfreeWebhookJob = { webhookEventId };

  return cashfreeWebhookQueue.add("process-cashfree-webhook", data, {
    jobId: `cashfree-webhook-${webhookEventId}`,
  });
}
