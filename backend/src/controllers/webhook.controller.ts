import { Request, Response } from "express";

import prisma from "../db/prisma.js";
import { getCashfreeClientSecret } from "../integrations/cashfree/client.js";
import {
  hashWebhookPayload,
  isFreshCashfreeWebhookTimestamp,
  verifyCashfreeWebhookSignature,
} from "../integrations/cashfree/webhook.js";
import { enqueueCashfreeWebhookJob } from "../jobs/cashfreeWebhook.job.js";
import { processWebhookEvent } from "../services/webhook.service.js";
import { errorResponse } from "../utils/apiResponse.js";

interface CashfreeWebhookBody {
  type?: string;
  event_type?: string;
  [key: string]: unknown;
}

const rawBodyOf = (req: Request): Buffer => {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === "string") return Buffer.from(req.body, "utf8");
  return Buffer.from(JSON.stringify(req.body ?? {}), "utf8");
};

/**
 * Queues the event for the worker. If Redis is unavailable the event is
 * processed inline. Returns false when neither path worked so Cashfree gets a
 * retryable error instead of a false ACK.
 */
const dispatchWebhookEvent = async (eventId: string): Promise<boolean> => {
  try {
    await enqueueCashfreeWebhookJob(eventId);
    return true;
  } catch {
    try {
      await processWebhookEvent(eventId);
      return true;
    } catch (error) {
      console.error("Inline Cashfree webhook processing failed:", error);
      return false;
    }
  }
};

const findExistingEvent = (idempotencyKey: string | null, payloadHash: string) =>
  prisma.webhookEvent.findFirst({
    where: {
      OR: [
        ...(idempotencyKey ? [{ idempotencyKey }] : []),
        { payloadHash },
      ],
    },
    select: { id: true, processedAt: true },
  });

const acknowledgeDuplicate = async (
  existing: { id: string; processedAt: Date | null },
  res: Response,
) => {
  if (!existing.processedAt) {
    // Re-enqueueing with the same job id can return an already-failed job,
    // so process duplicates inline. The handlers are idempotent.
    try {
      await processWebhookEvent(existing.id);
    } catch (error) {
      console.error("Failed to process duplicate Cashfree webhook:", error);
      return res
        .status(503)
        .json(
          errorResponse(
            "Webhook processing is temporarily unavailable.",
            "WEBHOOK_RETRY",
            503,
          ),
        );
    }
  }

  return res.status(200).json({ received: true, duplicate: true });
};

/**
 * Cashfree webhooks are read as raw bytes so the signature matches exactly.
 * The route ACKs quickly and processes through BullMQ; if Redis is unavailable
 * the event is processed inline so fulfilment is not lost.
 */
export const cashfreeWebhookController = async (
  req: Request,
  res: Response,
) => {
  const rawBody = rawBodyOf(req);
  const signature = req.header("x-webhook-signature");
  const timestamp = req.header("x-webhook-timestamp");

  let secret: string;
  try {
    secret = getCashfreeClientSecret();
  } catch {
    return res
      .status(500)
      .json(
        errorResponse(
          "Webhook secret is not configured.",
          "WEBHOOK_NOT_CONFIGURED",
          500,
        ),
      );
  }

  if (!isFreshCashfreeWebhookTimestamp(timestamp)) {
    return res
      .status(401)
      .json(
        errorResponse(
          "Stale or invalid webhook timestamp.",
          "STALE_WEBHOOK",
          401,
        ),
      );
  }

  if (!verifyCashfreeWebhookSignature(rawBody, timestamp, signature, secret)) {
    return res
      .status(401)
      .json(
        errorResponse(
          "Invalid webhook signature.",
          "INVALID_SIGNATURE",
          401,
        ),
      );
  }

  let payload: CashfreeWebhookBody;
  try {
    payload = JSON.parse(rawBody.toString("utf8")) as CashfreeWebhookBody;
  } catch {
    return res
      .status(400)
      .json(errorResponse("Invalid webhook payload.", "INVALID_PAYLOAD", 400));
  }

  const idempotencyKey =
    req.header("x-idempotency-key") ??
    req.header("x-idempotency-header") ??
    null;
  const payloadHash = hashWebhookPayload(rawBody);
  const eventType = String(payload.type ?? payload.event_type ?? "unknown");

  const existing = await findExistingEvent(idempotencyKey, payloadHash);
  if (existing) {
    return acknowledgeDuplicate(existing, res);
  }

  let event: { id: string };
  try {
    event = await prisma.webhookEvent.create({
      data: {
        idempotencyKey,
        eventType,
        payloadHash,
        rawBody: payload as object,
      },
      select: { id: true },
    });
  } catch (error) {
    // Concurrent retries of the same delivery can both pass the lookup above.
    // The unique payload hash makes the loser recover the winner's row.
    if ((error as { code?: string }).code === "P2002") {
      const raced = await findExistingEvent(idempotencyKey, payloadHash);
      if (raced) {
        return acknowledgeDuplicate(raced, res);
      }
    }
    throw error;
  }

  const dispatched = await dispatchWebhookEvent(event.id);
  if (!dispatched) {
    return res
      .status(503)
      .json(
        errorResponse(
          "Webhook processing is temporarily unavailable.",
          "WEBHOOK_RETRY",
          503,
        ),
      );
  }

  return res.status(200).json({ received: true });
};
