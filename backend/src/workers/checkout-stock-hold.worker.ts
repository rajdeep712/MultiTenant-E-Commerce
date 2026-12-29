import "dotenv/config";
import { Worker } from "bullmq";
import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import { sweepCheckoutHolds } from "../services/checkout.service.js";
import { checkoutStockHoldQueue } from "../queues/checkout-stock-hold.queue.js";

const name = QUEUES.CHECKOUT_STOCK_HOLD_SWEEP;
const worker = new Worker(name, sweepCheckoutHolds, { connection: redisConnection, concurrency: 1 });

worker.on("failed", (job, error) => console.error("Checkout hold sweep failed", job?.id, error.message));
void checkoutStockHoldQueue.upsertJobScheduler(name, { pattern: "* * * * *" }, {
  name,
  data: {},
  opts: { removeOnComplete: 30, removeOnFail: 100 },
}).then(() => console.log("Checkout stock hold sweep scheduled every minute"))
  .catch((error) => console.error("Could not schedule checkout hold sweep", error));
