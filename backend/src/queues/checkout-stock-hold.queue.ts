import { Queue } from "bullmq";
import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";

export const checkoutStockHoldQueue = new Queue(QUEUES.CHECKOUT_STOCK_HOLD_SWEEP, {
  connection: redisConnection,
  defaultJobOptions: { removeOnComplete: 30, removeOnFail: 100 },
});

export function scheduleCheckoutHoldExpiry(checkoutId: string, expiresAt: Date) {
  return checkoutStockHoldQueue.add("checkout-hold-expiry", {}, {
    jobId: `checkout-hold-${checkoutId}`,
    delay: Math.max(0, expiresAt.getTime() - Date.now()),
  });
}
