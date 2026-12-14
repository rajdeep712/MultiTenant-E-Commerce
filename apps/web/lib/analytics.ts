"use client";

export type AnalyticsEventType =
  | "PAGE_VIEW"
  | "PRODUCT_VIEW"
  | "PRODUCT_CLICK";

export type AnalyticsChannel = "MARKETPLACE" | "STOREFRONT";

interface Attribution {
  source: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

interface QueuedEvent {
  type: AnalyticsEventType;
  channel: AnalyticsChannel;
  visitorId: string;
  sessionId: string;
  path: string;
  productGroupId?: string;
  source: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  occurredAt: string;
}

export interface TrackEventInput {
  storeId: string;
  type: AnalyticsEventType;
  channel: AnalyticsChannel;
  productGroupId?: string | null;
  path?: string;
}

const VISITOR_KEY = "marketly_analytics_visitor";
const SESSION_KEY = "marketly_analytics_session";
const ATTRIBUTION_PREFIX = "marketly_analytics_attribution_";
const SESSION_IDLE_MS = 30 * 60 * 1000;
const DEDUPE_MS = 1500;
const FLUSH_DELAY_MS = 1200;
const MAX_BATCH_SIZE = 20;

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://marketly.local/api"
).replace(/\/$/, "");

const queue: Array<{ storeId: string; event: QueuedEvent }> = [];
const recentEvents = new Map<string, number>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let handlersInstalled = false;

const makeId = (): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

const getVisitorId = (): string => {
  let value = localStorage.getItem(VISITOR_KEY);
  if (!value) {
    value = makeId();
    localStorage.setItem(VISITOR_KEY, value);
  }
  return value;
};

const getSessionId = (): string => {
  const now = Date.now();
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { id: string; lastActivity: number };
      if (
        parsed.id &&
        Number.isFinite(parsed.lastActivity) &&
        now - parsed.lastActivity < SESSION_IDLE_MS
      ) {
        sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ id: parsed.id, lastActivity: now }),
        );
        return parsed.id;
      }
    } catch {
      // Fall through and start a fresh session.
    }
  }

  const id = makeId();
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ id, lastActivity: now }),
  );
  return id;
};

const sourceFromHost = (host: string): string => {
  if (host.includes("google.")) return "google";
  if (host.includes("instagram.")) return "instagram";
  if (host.includes("facebook.") || host.includes("fb.")) return "facebook";
  if (host.includes("bing.")) return "bing";
  if (host.includes("pinterest.")) return "pinterest";
  if (host.includes("t.co") || host.includes("twitter.") || host.includes("x.")) {
    return "twitter";
  }
  return "referral";
};

const captureAttribution = (channel: AnalyticsChannel): Attribution => {
  const key = `${ATTRIBUTION_PREFIX}${channel}`;
  const stored = sessionStorage.getItem(key);
  if (stored) {
    try {
      return JSON.parse(stored) as Attribution;
    } catch {
      // Recompute below.
    }
  }

  const url = new URL(window.location.href);
  const ref = url.searchParams.get("ref")?.trim().toLowerCase();
  const utmSource = url.searchParams.get("utm_source")?.trim() || undefined;
  const utmMedium = url.searchParams.get("utm_medium")?.trim() || undefined;
  const utmCampaign = url.searchParams.get("utm_campaign")?.trim() || undefined;
  const referrer = document.referrer || undefined;

  let source = "direct";
  let usableReferrer: string | undefined;

  if (ref === "marketly") {
    source = "marketly";
  } else if (utmSource) {
    source = utmSource;
  } else if (referrer) {
    try {
      const referrerUrl = new URL(referrer);
      if (referrerUrl.origin !== window.location.origin) {
        usableReferrer = referrer;
        source = sourceFromHost(referrerUrl.hostname.toLowerCase());
      }
    } catch {
      usableReferrer = referrer;
      source = "referral";
    }
  }

  const attribution: Attribution = {
    source,
    referrer: usableReferrer,
    utmSource,
    utmMedium,
    utmCampaign,
  };

  sessionStorage.setItem(key, JSON.stringify(attribution));
  return attribution;
};

const isDuplicate = (key: string): boolean => {
  const now = Date.now();
  const last = recentEvents.get(key);
  if (last && now - last < DEDUPE_MS) return true;
  recentEvents.set(key, now);

  if (recentEvents.size > 200) {
    for (const [entryKey, time] of recentEvents) {
      if (now - time > DEDUPE_MS * 2) recentEvents.delete(entryKey);
    }
  }

  return false;
};

const sendBatch = (storeId: string, events: QueuedEvent[]) => {
  if (events.length === 0) return;

  const url = `${API_BASE}/analytics/events`;
  const body = JSON.stringify({ storeId, events });

  try {
    if (document.visibilityState === "hidden" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon(url, blob)) return;
    }
  } catch {
    // Fall back to keepalive fetch.
  }

  void fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
    credentials: "omit",
  }).catch(() => {
    // Analytics must never block the storefront.
  });
};

const flush = () => {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (queue.length === 0) return;

  const pending = queue.splice(0, queue.length);
  const groups = new Map<string, QueuedEvent[]>();

  for (const item of pending) {
    const events = groups.get(item.storeId) ?? [];
    events.push(item.event);
    groups.set(item.storeId, events);
  }

  for (const [storeId, events] of groups) {
    for (let index = 0; index < events.length; index += MAX_BATCH_SIZE) {
      sendBatch(storeId, events.slice(index, index + MAX_BATCH_SIZE));
    }
  }
};

const scheduleFlush = () => {
  if (flushTimer) return;
  flushTimer = setTimeout(flush, FLUSH_DELAY_MS);
};

const installFlushHandlers = () => {
  if (handlersInstalled) return;
  handlersInstalled = true;

  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
};

export const trackEvent = ({
  storeId,
  type,
  channel,
  productGroupId,
  path,
}: TrackEventInput): void => {
  if (typeof window === "undefined" || !storeId) return;

  const resolvedPath = path || window.location.pathname;
  const visitorId = getVisitorId();
  const sessionId = getSessionId();
  const attribution = captureAttribution(channel);
  const dedupeKey = `${channel}:${type}:${resolvedPath}:${productGroupId ?? ""}:${sessionId}`;

  if (type === "PAGE_VIEW" || type === "PRODUCT_VIEW") {
    if (isDuplicate(dedupeKey)) return;
  }

  installFlushHandlers();

  queue.push({
    storeId,
    event: {
      type,
      channel,
      visitorId,
      sessionId,
      path: resolvedPath,
      productGroupId: productGroupId ?? undefined,
      ...attribution,
      occurredAt: new Date().toISOString(),
    },
  });

  if (queue.length >= MAX_BATCH_SIZE) {
    flush();
  } else {
    scheduleFlush();
  }
};
