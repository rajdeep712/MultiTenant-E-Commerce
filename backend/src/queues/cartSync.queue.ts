import { createHash } from "node:crypto";

import { Queue } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import {
  cartScopeDbKey,
  type CartScope,
} from "../services/cart-cache.service.js";

export interface CartSyncJobData {
  scope: CartScope;
}

const CART_SYNC_DELAY_MS = 50;

const cartSyncDeduplicationId = (scope: CartScope): string =>
  `cart-sync-${createHash("sha1")
    .update(cartScopeDbKey(scope))
    .digest("hex")}`;

export const cartSyncQueue = new Queue<CartSyncJobData>(QUEUES.CART_SYNC, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: 200,
    removeOnFail: 500,
  },
});

export const enqueueCartSync = async (scope: CartScope): Promise<void> => {
  await cartSyncQueue.add(
    "SYNC_CART",
    { scope },
    {
      delay: CART_SYNC_DELAY_MS,
      deduplication: {
        id: cartSyncDeduplicationId(scope),
        keepLastIfActive: true,
      },
    },
  );
};
