import { Queue } from "bullmq";
import { redisConnection } from "../lib/redis.js";
import { QUEUES } from "../constants/queueNames.js";
export const searchSyncQueue = new Queue(QUEUES.SEARCH_SYNC, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 3000,
        },
        removeOnComplete: 200,
        removeOnFail: 500,
    },
});
