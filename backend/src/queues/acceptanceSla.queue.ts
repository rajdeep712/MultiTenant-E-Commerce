import { Queue } from "bullmq";

import { QUEUES } from "../constants/queueNames.js";
import { redisConnection } from "../lib/redis.js";
import type { OrderAcceptanceSlaJob } from "../types/acceptanceSla.js";

export const ACCEPTANCE_SLA_WINDOW_MS = 48 * 60 * 60 * 1000;
export const ACCEPTANCE_REMINDER_AT_MS = 24 * 60 * 60 * 1000;

export const acceptanceSlaQueue = new Queue<OrderAcceptanceSlaJob>(
  QUEUES.ORDER_ACCEPTANCE_SLA,
  {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 5,
      backoff: { type: "exponential", delay: 30_000 },
      removeOnComplete: 200,
      removeOnFail: 300,
    },
  },
);

export const acceptanceDeadlineFor = (paidAt: Date): Date =>
  new Date(paidAt.getTime() + ACCEPTANCE_SLA_WINDOW_MS);

export const enqueueOrderAcceptanceSla = async (input: {
  orderId: string;
  paidAt: Date;
  deadline?: Date | null;
  now?: Date;
}): Promise<void> => {
  const now = input.now ?? new Date();
  const deadline = input.deadline ?? acceptanceDeadlineFor(input.paidAt);
  const reminderAt = new Date(
    input.paidAt.getTime() + ACCEPTANCE_REMINDER_AT_MS,
  );
  const reminderDelay = Math.max(0, reminderAt.getTime() - now.getTime());
  const autoCancelDelay = Math.max(0, deadline.getTime() - now.getTime());

  await Promise.all([
    acceptanceSlaQueue.add(
      "reminder",
      { orderId: input.orderId, kind: "REMINDER" },
      {
        jobId: `acceptance-reminder-${input.orderId}`,
        delay: reminderDelay,
      },
    ),
    acceptanceSlaQueue.add(
      "auto-cancel",
      { orderId: input.orderId, kind: "AUTO_CANCEL" },
      {
        jobId: `acceptance-auto-cancel-${input.orderId}`,
        delay: autoCancelDelay,
      },
    ),
  ]);
};
