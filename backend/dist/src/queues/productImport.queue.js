import { Queue } from "bullmq";
import { redisConnection } from "../lib/redis.js";
import { QUEUES } from "../constants/queueNames.js";
export const productImportQueue = new Queue(QUEUES.PRODUCT_IMPORT, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 2,
        backoff: {
            type: "exponential",
            delay: 10000,
        },
        removeOnComplete: 100,
        removeOnFail: 200,
    },
});
