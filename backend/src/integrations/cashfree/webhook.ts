import { createHash, createHmac, timingSafeEqual } from "crypto";

/**
 * Cashfree signs every webhook with:
 *   Base64Encode(HMAC-SHA256(timestamp + rawBody, clientSecret))
 * The signature must be computed from the exact raw request bytes.
 */
export function computeCashfreeWebhookSignature(
  rawBody: string | Buffer,
  timestamp: string,
  secret: string,
): string {
  return createHmac("sha256", secret)
    .update(timestamp)
    .update(rawBody)
    .digest("base64");
}

// Cashfree retries deliveries for up to ~30 minutes and may resend the
// original timestamp, so the freshness window matches that retry window.
// Persistent payload-hash deduplication is the primary replay defence.
const MAX_WEBHOOK_AGE_SECONDS = 30 * 60;
const MAX_WEBHOOK_FUTURE_SKEW_SECONDS = 5 * 60;

/**
 * Cashfree sends `x-webhook-timestamp` as Unix seconds. Rejecting stale
 * timestamps prevents an old, correctly signed delivery from being replayed.
 */
export function isFreshCashfreeWebhookTimestamp(
  timestamp: string | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!timestamp || !/^\d{1,16}$/.test(timestamp)) return false;

  // Cashfree's timestamp unit is not documented consistently. Current
  // deliveries use Unix seconds; some partner examples use milliseconds.
  const rawTimestamp = Number(timestamp);
  if (!Number.isFinite(rawTimestamp)) return false;
  const timestampMs =
    rawTimestamp > 100_000_000_000 ? rawTimestamp : rawTimestamp * 1000;

  return (
    timestampMs >= nowMs - MAX_WEBHOOK_AGE_SECONDS * 1000 &&
    timestampMs <= nowMs + MAX_WEBHOOK_FUTURE_SKEW_SECONDS * 1000
  );
}

export function verifyCashfreeWebhookSignature(
  rawBody: string | Buffer,
  timestamp: string | undefined,
  signature: string | undefined,
  secret: string,
): boolean {
  if (!timestamp || !signature) return false;

  const expected = computeCashfreeWebhookSignature(rawBody, timestamp, secret);
  const expectedBuffer = Buffer.from(expected, "utf8");
  const providedBuffer = Buffer.from(signature, "utf8");

  if (expectedBuffer.length !== providedBuffer.length) return false;
  return timingSafeEqual(expectedBuffer, providedBuffer);
}

export function hashWebhookPayload(rawBody: string | Buffer): string {
  return createHash("sha256").update(rawBody).digest("hex");
}
