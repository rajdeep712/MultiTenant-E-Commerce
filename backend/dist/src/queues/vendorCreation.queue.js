import { Queue } from "bullmq";
import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
export const vendorCreationQueue = new Queue(QUEUES.VENDOR_CREATION, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 10_000,
        },
        removeOnComplete: 100,
        removeOnFail: 500,
    },
});
