import { Request, Response } from "express";
import {
  analyticsEventsPayloadSchema,
  recordAnalyticsEvents,
} from "../services/storeAnalytics.service.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";

const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 120;

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

const rateLimitKey = (req: Request): string =>
  req.ip || req.socket.remoteAddress || "unknown";

const isRateLimited = (key: string): boolean => {
  const now = Date.now();
  const bucket = rateBuckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });

    if (rateBuckets.size > 10_000) {
      for (const [entryKey, entry] of rateBuckets) {
        if (entry.resetAt <= now) rateBuckets.delete(entryKey);
      }
    }

    return false;
  }

  bucket.count += 1;
  return bucket.count > RATE_LIMIT;
};

export const createAnalyticsEventsController = async (
  req: Request,
  res: Response,
) => {
  if (isRateLimited(rateLimitKey(req))) {
    return res
      .status(429)
      .json(
        errorResponse("Too many analytics events.", "ANALYTICS_RATE_LIMITED", 429),
      );
  }

  const parsed = analyticsEventsPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json(
        errorResponse(
          "Invalid analytics event payload.",
          "INVALID_ANALYTICS_EVENT",
          400,
        ),
      );
  }

  const accepted = await recordAnalyticsEvents({
    storeId: parsed.data.storeId,
    events: parsed.data.events,
    userAgent: req.get("user-agent") ?? "",
  });

  return res
    .status(202)
    .json(successResponse("Analytics events accepted.", { accepted }, 202));
};
