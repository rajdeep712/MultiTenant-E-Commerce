import prisma from "../db/prisma.js";
import {
  cacheDel,
  cacheGetJson,
  cacheKey,
  cacheSetJson,
} from "../lib/cache.js";
import { AppError } from "../utils/appError.js";

export const ANALYTICS_DAY_MS = 24 * 60 * 60 * 1000;
export const ANALYTICS_ROLLING_DAYS = 365;
export const ANALYTICS_TIME_ZONE = "Asia/Kolkata";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const pad = (value: number): string => String(value).padStart(2, "0");

/** Convert an instant to the IST wall-clock value encoded in a UTC Date. */
export const toIstWallClock = (date: Date): Date =>
  new Date(date.getTime() + IST_OFFSET_MS);

/** 00:00 IST of the IST calendar day containing `date`, as a UTC instant. */
export const istDayStart = (date: Date): Date => {
  const wall = toIstWallClock(date);
  return new Date(
    Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()) -
      IST_OFFSET_MS,
  );
};

/** Calendar date key (`YYYY-MM-DD`) in IST. */
export const istDateKey = (date: Date): string => {
  const wall = toIstWallClock(date);
  return `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(
    wall.getUTCDate(),
  )}`;
};

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Parse a real IST calendar date key to 00:00 IST as a UTC instant. */
export const parseIstDateKey = (key: string): Date | null => {
  if (!DATE_KEY_PATTERN.test(key)) return null;
  const parsed = new Date(`${key}T00:00:00.000+05:30`);
  if (Number.isNaN(parsed.getTime())) return null;
  if (istDateKey(parsed) !== key) return null;
  return parsed;
};

const addDays = (date: Date, days: number): Date =>
  new Date(date.getTime() + days * ANALYTICS_DAY_MS);

const calendarDaysBetween = (startDay: Date, endDayExclusive: Date): number =>
  Math.round((endDayExclusive.getTime() - startDay.getTime()) / ANALYTICS_DAY_MS);

export interface AnalyticsRange {
  start: Date;
  endExclusive: Date;
  /** IST 00:00 of the first selected calendar day. */
  startDay: Date;
  /** IST 00:00 after the last selected calendar day. */
  endExclusiveDay: Date;
  days: number;
  isAllTime: boolean;
  prevStart: Date | null;
  prevEnd: Date | null;
  /** Exact verified timestamp that anchors the lower query bound. */
  verifiedAt: Date;
  /** Earliest instant analytics may read, including exact verification time. */
  floor: Date;
}

export interface AnalyticsWindow {
  minDate: string;
  maxDate: string;
  defaultStart: string;
  defaultEnd: string;
  today: string;
  verifiedAt: string;
  historyDays: number;
  rollingDays: number;
  timeZone: typeof ANALYTICS_TIME_ZONE;
  isCappedByVerification: boolean;
  isCappedByRollingWindow: boolean;
  effectiveStartAt: string;
}

interface AnalyticsWindowContext {
  verifiedAt: Date;
  todayStart: Date;
  tomorrowStart: Date;
  rollingFloorStart: Date;
  oldestDayStart: Date;
  floorInstant: Date;
}

const VERIFIED_AT_CACHE_TTL_SECONDS = 300;
const verifiedAtCacheKey = (storeId: string): string =>
  cacheKey("analytics", "store-verified-at", storeId);

export const invalidateAnalyticsVerifiedAt = async (
  storeId: string,
): Promise<void> => {
  await cacheDel(verifiedAtCacheKey(storeId));
};

export const invalidateAnalyticsVerifiedAtForApplication = async (
  applicationId: string,
): Promise<void> => {
  const stores = await prisma.store.findMany({
    where: { sellerApplicationId: applicationId },
    select: { id: true },
  });
  await Promise.all(
    stores.map((store) => invalidateAnalyticsVerifiedAt(store.id)),
  );
};

const resolveVerifiedAtFromDb = async (storeId: string): Promise<Date> => {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      verifiedAt: true,
      createdAt: true,
      sellerApplication: {
        select: {
          verificationStatus: true,
          reviewedAt: true,
          currentSubmission: {
            select: { status: true, processedAt: true },
          },
        },
      },
    },
  });

  if (!store) {
    throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
  }

  if (store.verifiedAt) return store.verifiedAt;

  const application = store.sellerApplication;
  if (application?.verificationStatus === "APPROVED") {
    const inferred =
      application.currentSubmission?.processedAt ?? application.reviewedAt;

    if (!inferred) {
      throw new AppError(
        "Store verification timestamp is unavailable.",
        "VERIFICATION_TIME_UNAVAILABLE",
        409,
      );
    }

    await prisma.store
      .updateMany({
        where: { id: storeId, verifiedAt: null },
        data: { verifiedAt: inferred },
      })
      .catch(() => undefined);

    return inferred;
  }

  // Legacy/seeded stores without an approved application predate the approval
  // timestamp. Their creation instant is the only recoverable boundary.
  return store.createdAt;
};

const resolveVerifiedAt = async (storeId: string): Promise<Date> => {
  const key = verifiedAtCacheKey(storeId);
  const cached = await cacheGetJson<{ verifiedAt?: string }>(key);
  if (cached?.verifiedAt) {
    const parsed = new Date(cached.verifiedAt);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  const verifiedAt = await resolveVerifiedAtFromDb(storeId);
  await cacheSetJson(
    key,
    { verifiedAt: verifiedAt.toISOString() },
    VERIFIED_AT_CACHE_TTL_SECONDS,
  );
  return verifiedAt;
};

const buildWindowContext = async (
  storeId: string,
): Promise<AnalyticsWindowContext> => {
  const verifiedAt = await resolveVerifiedAt(storeId);
  const todayStart = istDayStart(new Date());
  const tomorrowStart = addDays(todayStart, 1);
  const rollingFloorStart = addDays(
    todayStart,
    -(ANALYTICS_ROLLING_DAYS - 1),
  );
  const verifiedDayStart = istDayStart(verifiedAt);

  const oldestDayStart =
    verifiedDayStart.getTime() > rollingFloorStart.getTime()
      ? verifiedDayStart
      : rollingFloorStart;
  const floorInstant = new Date(
    Math.max(verifiedAt.getTime(), rollingFloorStart.getTime()),
  );

  return {
    verifiedAt,
    todayStart,
    tomorrowStart,
    rollingFloorStart,
    oldestDayStart,
    floorInstant,
  };
};

export const getAnalyticsWindow = async (
  storeId: string,
): Promise<AnalyticsWindow> => {
  const ctx = await buildWindowContext(storeId);
  const minDate = istDateKey(ctx.oldestDayStart);
  const maxDate = istDateKey(ctx.todayStart);
  const historyDays = Math.max(
    1,
    calendarDaysBetween(ctx.oldestDayStart, ctx.tomorrowStart),
  );
  const isCappedByVerification =
    istDayStart(ctx.verifiedAt).getTime() > ctx.rollingFloorStart.getTime();

  return {
    minDate,
    maxDate,
    defaultStart: minDate,
    defaultEnd: maxDate,
    today: maxDate,
    verifiedAt: ctx.verifiedAt.toISOString(),
    historyDays,
    rollingDays: ANALYTICS_ROLLING_DAYS,
    timeZone: ANALYTICS_TIME_ZONE,
    isCappedByVerification,
    isCappedByRollingWindow: !isCappedByVerification,
    effectiveStartAt: ctx.floorInstant.toISOString(),
  };
};

/**
 * Resolve an analytics query window against the store's verification instant
 * and the rolling one-year cap.
 *
 * Missing bounds select all available history (capped). Explicit bounds may
 * not start before the earliest allowed IST calendar day; the exact verified
 * timestamp still clips the first day's query start.
 */
export const resolveStoreAnalyticsRange = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<AnalyticsRange> => {
  if ((start && !endExclusive) || (!start && endExclusive)) {
    throw new AppError(
      "Both start and end dates are required.",
      "INVALID_DATE_RANGE",
      400,
    );
  }

  const ctx = await buildWindowContext(storeId);

  if (!start && !endExclusive) {
    const days = Math.max(
      1,
      calendarDaysBetween(ctx.oldestDayStart, ctx.tomorrowStart),
    );
    const effectiveStart = new Date(
      Math.max(ctx.oldestDayStart.getTime(), ctx.verifiedAt.getTime()),
    );

    return {
      start: effectiveStart,
      endExclusive: ctx.tomorrowStart,
      startDay: ctx.oldestDayStart,
      endExclusiveDay: ctx.tomorrowStart,
      days,
      isAllTime: true,
      prevStart: null,
      prevEnd: null,
      verifiedAt: ctx.verifiedAt,
      floor: ctx.floorInstant,
    };
  }

  if (
    !start ||
    !endExclusive ||
    Number.isNaN(start.getTime()) ||
    Number.isNaN(endExclusive.getTime()) ||
    endExclusive.getTime() <= start.getTime()
  ) {
    throw new AppError(
      "Start date must be on or before the end date.",
      "INVALID_DATE_RANGE",
      400,
    );
  }

  const startDay = istDayStart(start);
  const requestedLastDay = istDayStart(
    new Date(endExclusive.getTime() - 1),
  );
  let endExclusiveDay = addDays(requestedLastDay, 1);

  if (startDay.getTime() > ctx.todayStart.getTime()) {
    throw new AppError(
      "Future dates are not allowed.",
      "INVALID_DATE_RANGE",
      400,
    );
  }

  if (endExclusiveDay.getTime() > ctx.tomorrowStart.getTime()) {
    endExclusiveDay = ctx.tomorrowStart;
  }

  if (endExclusiveDay.getTime() <= startDay.getTime()) {
    throw new AppError(
      "Start date must be on or before the end date.",
      "INVALID_DATE_RANGE",
      400,
    );
  }

  if (startDay.getTime() < ctx.oldestDayStart.getTime()) {
    throw new AppError(
      `Analytics are only available from ${istDateKey(ctx.oldestDayStart)}.`,
      "ANALYTICS_RANGE_OUT_OF_BOUNDS",
      400,
    );
  }

  const effectiveStart = new Date(
    Math.max(startDay.getTime(), ctx.verifiedAt.getTime()),
  );
  const days = calendarDaysBetween(startDay, endExclusiveDay);
  const prevStart = addDays(startDay, -days);
  const prevEnd = startDay;
  const canCompare = prevStart.getTime() >= ctx.floorInstant.getTime();

  return {
    start: effectiveStart,
    endExclusive: endExclusiveDay,
    startDay,
    endExclusiveDay,
    days,
    isAllTime: false,
    prevStart: canCompare ? prevStart : null,
    prevEnd: canCompare ? prevEnd : null,
    verifiedAt: ctx.verifiedAt,
    floor: ctx.floorInstant,
  };
};
