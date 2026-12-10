import { Queue } from "bullmq";
import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
export const cashfreeWebhookQueue = new Queue(QUEUES.CASHFREE_WEBHOOK, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 5,
        backoff: { type: "exponential", delay: 5_000 },
        removeOnComplete: 200,
        removeOnFail: 500,
    },
});
