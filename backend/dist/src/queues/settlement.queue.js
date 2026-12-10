import { Queue } from "bullmq";
import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
export const settlementQueue = new Queue(QUEUES.SETTLEMENT_SWEEP, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 15_000 },
        removeOnComplete: 50,
        removeOnFail: 100,
    },
});
