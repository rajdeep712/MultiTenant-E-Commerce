import { Queue } from "bullmq";
import { redisConnection } from "../lib/redis.js";
import { QUEUES } from "../constants/queueNames.js";
export const documentVerificationQueue = new Queue(QUEUES.DOCUMENT_VERIFICATION, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000,
        },
        removeOnComplete: 100,
        removeOnFail: 500,
    },
});
