import { z } from "zod";
import { UAParser } from "ua-parser-js";
import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { refreshStoreDailyStatsForEvents } from "./storeDailyStat.service.js";

const EVENT_TYPES = ["PAGE_VIEW", "PRODUCT_VIEW", "PRODUCT_CLICK"] as const;
const EVENT_CHANNELS = ["MARKETPLACE", "STOREFRONT"] as const;

export const analyticsEventSchema = z.object({
  type: z.enum(EVENT_TYPES),
  channel: z.enum(EVENT_CHANNELS),
  visitorId: z.string().trim().min(8).max(100),
  sessionId: z.string().trim().min(8).max(100),
  path: z.string().trim().min(1).max(512),
  productGroupId: z.string().trim().min(1).max(64).nullish(),
  source: z.string().trim().max(64).nullish(),
  referrer: z.string().trim().max(1000).nullish(),
  utmSource: z.string().trim().max(128).nullish(),
  utmMedium: z.string().trim().max(128).nullish(),
  utmCampaign: z.string().trim().max(128).nullish(),
  occurredAt: z.string().trim().max(64).nullish(),
});

export const analyticsEventsPayloadSchema = z.object({
  storeId: z.string().trim().min(1).max(64),
  events: z.array(analyticsEventSchema).min(1).max(20),
});

export type AnalyticsEventInput = z.infer<typeof analyticsEventSchema>;
export type AnalyticsEventsPayload = z.infer<typeof analyticsEventsPayloadSchema>;

const BOT_PATTERN =
  /bot|crawler|spider|slurp|headless|lighthouse|pagespeed|monitor|uptime|preview/i;

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;
const MAX_EVENT_AGE_MS = 7 * DAY_MS;

const normalizeSource = (event: AnalyticsEventInput): string => {
  const raw = (event.utmSource || event.source || "").trim().toLowerCase();

  if (raw) {
    if (raw === "marketly" || raw === "marketly-store") return "marketly";
    if (raw === "google" || raw === "googleads" || raw === "google-ads") {
      return "google";
    }
    if (raw === "instagram" || raw === "ig") return "instagram";
    if (raw === "facebook" || raw === "fb" || raw === "meta") {
      return "facebook";
    }
    return (
      raw.replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64) ||
      "direct"
    );
  }

  const referrer = event.referrer?.trim();
  if (!referrer) return "direct";

  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (host.includes("google.")) return "google";
    if (host.includes("instagram.")) return "instagram";
    if (host.includes("facebook.") || host.includes("fb.")) return "facebook";
    if (host.includes("bing.")) return "bing";
    if (host.includes("pinterest.")) return "pinterest";
    if (host.includes("t.co") || host.includes("twitter.") || host.includes("x.")) {
      return "twitter";
    }
    return "referral";
  } catch {
    return "referral";
  }
};

const normalizePath = (path: string): string => {
  const trimmed = path.trim().split(/[?#]/, 1)[0] || "/";
  return trimmed.startsWith("/") ? trimmed.slice(0, 512) : `/${trimmed}`.slice(0, 512);
};

const eventTime = (value?: string | null): Date => {
  const now = Date.now();
  if (!value) return new Date(now);

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return new Date(now);

  const time = parsed.getTime();
  if (time > now + MAX_CLOCK_SKEW_MS) return new Date(now);
  if (time < now - MAX_EVENT_AGE_MS) return new Date(now);
  return parsed;
};

const deviceOf = (userAgent: string): string | null => {
  if (!userAgent) return null;
  const parser = new UAParser(userAgent);
  const type = parser.getDevice().type;
  if (type === "mobile" || type === "tablet" || type === "wearable") return type;
  return "desktop";
};

export const isAnalyticsBot = (userAgent: string): boolean =>
  BOT_PATTERN.test(userAgent);

export const recordAnalyticsEvents = async ({
  storeId,
  events,
  userAgent,
}: {
  storeId: string;
  events: AnalyticsEventInput[];
  userAgent: string;
}): Promise<number> => {
  const store = await prisma.store.findFirst({
    where: { id: storeId, isActive: true },
    select: { id: true },
  });

  if (!store) {
    throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
  }

  if (isAnalyticsBot(userAgent)) return 0;

  const device = deviceOf(userAgent);
  const rows = events.map((event) => ({
    storeId,
    type: event.type,
    channel: event.channel,
    visitorId: event.visitorId,
    sessionId: event.sessionId,
    path: normalizePath(event.path),
    productGroupId: event.productGroupId || null,
    source: normalizeSource(event),
    referrer: event.referrer?.trim() || null,
    utmSource: event.utmSource?.trim() || null,
    utmMedium: event.utmMedium?.trim() || null,
    utmCampaign: event.utmCampaign?.trim() || null,
    device,
    createdAt: eventTime(event.occurredAt),
  }));

  const result = await prisma.storeAnalyticsEvent.createMany({ data: rows });
  await refreshStoreDailyStatsForEvents(
    storeId,
    rows.map((row) => row.createdAt),
  );
  return result.count;
};
