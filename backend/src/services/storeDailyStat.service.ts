import prisma from "../db/prisma.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export interface StoreDayStat {
  date: string;
  label: string;
  visitors: number;
  pageViews: number;
  storefrontVisitors: number;
  storefrontPageViews: number;
  orders: number;
  revenue: number;
}

interface DayAccumulator {
  visitors: Set<string>;
  pageViews: number;
  storefrontVisitors: Set<string>;
  storefrontPageViews: number;
  orders: number;
  revenue: number;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

const toIstWallClock = (date: Date): Date =>
  new Date(date.getTime() + IST_OFFSET_MS);

const dayKeyOf = (date: Date): string => {
  const wall = toIstWallClock(date);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(
    wall.getUTCDate(),
  )}`;
};

const dayStartOfKey = (key: string): Date =>
  new Date(`${key}T00:00:00.000+05:30`);

const dateValueOfKey = (key: string): Date =>
  new Date(`${key}T00:00:00.000Z`);

const addDaysToKey = (key: string, days: number): string => {
  const date = new Date(`${key}T00:00:00.000Z`);
  return new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
};

const labelOfKey = (key: string): string => {
  const day = Number(key.slice(8, 10));
  const month = Number(key.slice(5, 7)) - 1;
  return `${day} ${MONTHS_SHORT[month]}`;
};

const listDayKeys = (startKey: string, endKey: string): string[] => {
  const keys: string[] = [];
  let cursor = startKey;
  while (cursor <= endKey) {
    keys.push(cursor);
    cursor = addDaysToKey(cursor, 1);
  }
  return keys;
};

const createAccumulator = (): DayAccumulator => ({
  visitors: new Set<string>(),
  pageViews: 0,
  storefrontVisitors: new Set<string>(),
  storefrontPageViews: 0,
  orders: 0,
  revenue: 0,
});

const toStatRow = (
  key: string,
  acc: DayAccumulator | undefined,
): StoreDayStat => ({
  date: key,
  label: labelOfKey(key),
  visitors: acc?.visitors.size ?? 0,
  pageViews: acc?.pageViews ?? 0,
  storefrontVisitors: acc?.storefrontVisitors.size ?? 0,
  storefrontPageViews: acc?.storefrontPageViews ?? 0,
  orders: acc?.orders ?? 0,
  revenue: round2(acc?.revenue ?? 0),
});

const computeDayWindow = async (
  storeId: string,
  start: Date,
  endExclusive: Date,
): Promise<Map<string, DayAccumulator>> => {
  const [events, orders] = await Promise.all([
    prisma.storeAnalyticsEvent.findMany({
      where: {
        storeId,
        createdAt: { gte: start, lt: endExclusive },
      },
      select: {
        createdAt: true,
        type: true,
        channel: true,
        visitorId: true,
      },
    }),
    prisma.order.findMany({
      where: {
        storeId,
        createdAt: { gte: start, lt: endExclusive },
      },
      select: {
        createdAt: true,
        status: true,
        totalAmount: true,
        refunds: {
          where: { status: "SUCCESS", orderItemId: { not: null } },
          select: { amount: true },
        },
      },
    }),
  ]);

  const map = new Map<string, DayAccumulator>();

  for (const event of events) {
    const key = dayKeyOf(event.createdAt);
    const acc = map.get(key) ?? createAccumulator();
    acc.visitors.add(event.visitorId);

    if (event.type === "PAGE_VIEW") {
      acc.pageViews += 1;
      if (event.channel === "STOREFRONT") acc.storefrontPageViews += 1;
    }

    if (event.channel === "STOREFRONT") {
      acc.storefrontVisitors.add(event.visitorId);
    }

    map.set(key, acc);
  }

  for (const order of orders) {
    const key = dayKeyOf(order.createdAt);
    const acc = map.get(key) ?? createAccumulator();
    acc.orders += 1;

    if (order.status !== "CANCELLED" && order.status !== "RETURNED") {
      const itemRefunds = order.refunds.reduce(
        (sum, refund) => sum + Number(refund.amount),
        0,
      );
      acc.revenue += Number(order.totalAmount) - itemRefunds;
    }

    map.set(key, acc);
  }

  return map;
};

const computeDayMap = async (
  storeId: string,
  startKey: string,
  endKeyExclusive: string,
): Promise<Map<string, DayAccumulator>> =>
  computeDayWindow(
    storeId,
    dayStartOfKey(startKey),
    dayStartOfKey(endKeyExclusive),
  );

const upsertDayStats = async (
  storeId: string,
  keys: string[],
  map: Map<string, DayAccumulator>,
): Promise<void> => {
  if (keys.length === 0) return;

  const CHUNK_SIZE = 25;

  for (let offset = 0; offset < keys.length; offset += CHUNK_SIZE) {
    const chunk = keys.slice(offset, offset + CHUNK_SIZE);

    await prisma.$transaction(
      chunk.map((key) => {
        const row = toStatRow(key, map.get(key));
        const data = {
          visitors: row.visitors,
          pageViews: row.pageViews,
          storefrontVisitors: row.storefrontVisitors,
          storefrontPageViews: row.storefrontPageViews,
          orders: row.orders,
          revenue: row.revenue,
        };
        const date = dateValueOfKey(key);

        return prisma.storeDailyStat.upsert({
          where: { storeId_date: { storeId, date } },
          create: { storeId, date, ...data },
          update: data,
        });
      }),
    );
  }
};

interface OrderDayRef {
  storeId: string;
  createdAt: Date;
}

export const refreshStoreDailyStatsForOrdersSafely = async (
  orders: OrderDayRef[],
): Promise<void> => {
  try {
    const seen = new Set<string>();
    const entries: { storeId: string; key: string }[] = [];

    for (const order of orders) {
      const key = dayKeyOf(order.createdAt);
      const signature = `${order.storeId}:${key}`;
      if (seen.has(signature)) continue;
      seen.add(signature);
      entries.push({ storeId: order.storeId, key });
    }

    for (const { storeId, key } of entries) {
      const map = await computeDayMap(storeId, key, addDaysToKey(key, 1));
      await upsertDayStats(storeId, [key], map);
    }
  } catch (error) {
    console.error("Could not refresh store daily stats for orders:", error);
  }
};

export const refreshStoreDailyStatSafely = async (
  storeId: string,
  day: Date,
): Promise<void> => {
  await refreshStoreDailyStatsForOrdersSafely([{ storeId, createdAt: day }]);
};

export const refreshStoreDailyStatsForEvents = async (
  storeId: string,
  dates: Date[],
): Promise<void> => {
  try {
    const keys = [...new Set(dates.map(dayKeyOf))];
    if (keys.length === 0) return;

    for (const key of keys) {
      const map = await computeDayMap(storeId, key, addDaysToKey(key, 1));
      await upsertDayStats(storeId, [key], map);
    }
  } catch (error) {
    console.error("Could not refresh store daily stats for events:", error);
  }
};

const startKeyOfRange = (
  start: Date,
  endExclusive: Date,
): { startKey: string; endKey: string } => {
  const startKey = dayKeyOf(start);
  const endKey = dayKeyOf(new Date(endExclusive.getTime() - 1));
  return { startKey, endKey };
};

/**
 * Materializes daily rows for every day in the requested range. Existing rows
 * are read as-is; missing rows are rebuilt from events and orders so old days
 * closed before a row was written are still filled accurately.
 */
export const loadStoreDailyStats = async (
  storeId: string,
  start: Date,
  endExclusive: Date,
): Promise<StoreDayStat[]> => {
  const { startKey, endKey } = startKeyOfRange(start, endExclusive);
  const keys = listDayKeys(startKey, endKey);
  if (keys.length === 0) return [];

  const existing = await prisma.storeDailyStat.findMany({
    where: {
      storeId,
      date: {
        gte: dateValueOfKey(startKey),
        lte: dateValueOfKey(endKey),
      },
    },
    select: {
      date: true,
      visitors: true,
      pageViews: true,
      storefrontVisitors: true,
      storefrontPageViews: true,
      orders: true,
      revenue: true,
    },
  });

  const byKey = new Map<
    string,
    {
      date: Date;
      visitors: number;
      pageViews: number;
      storefrontVisitors: number;
      storefrontPageViews: number;
      orders: number;
      revenue: number;
    }
  >(
    existing.map((row) => [
      row.date.toISOString().slice(0, 10),
      { ...row, revenue: Number(row.revenue) },
    ]),
  );
  const missing = keys.filter((key) => !byKey.has(key));

  if (missing.length > 0) {
    const firstMissing = missing[0];
    const lastMissing = missing[missing.length - 1];
    const map = await computeDayMap(
      storeId,
      firstMissing,
      addDaysToKey(lastMissing, 1),
    );
    await upsertDayStats(storeId, missing, map);

    for (const key of missing) {
      const row = toStatRow(key, map.get(key));
      byKey.set(key, {
        date: dateValueOfKey(key),
        visitors: row.visitors,
        pageViews: row.pageViews,
        storefrontVisitors: row.storefrontVisitors,
        storefrontPageViews: row.storefrontPageViews,
        orders: row.orders,
        revenue: row.revenue,
      });
    }
  }

  const setAccumulatorRow = (
    key: string,
    acc: DayAccumulator | undefined,
  ): void => {
    const row = toStatRow(key, acc);
    byKey.set(key, {
      date: dateValueOfKey(key),
      visitors: row.visitors,
      pageViews: row.pageViews,
      storefrontVisitors: row.storefrontVisitors,
      storefrontPageViews: row.storefrontPageViews,
      orders: row.orders,
      revenue: row.revenue,
    });
  };

  const startDayStart = dayStartOfKey(startKey);
  const startDayNext = dayStartOfKey(addDaysToKey(startKey, 1));
  const endDayStart = dayStartOfKey(endKey);
  const endDayNext = dayStartOfKey(addDaysToKey(endKey, 1));
  const startsPartial = start.getTime() > startDayStart.getTime();
  const endsPartial = endExclusive.getTime() < endDayNext.getTime();

  if (startsPartial || endsPartial) {
    if (startKey === endKey) {
      const partialStart = startsPartial ? start : startDayStart;
      const partialEnd = endsPartial ? endExclusive : endDayNext;
      const partialMap = await computeDayWindow(
        storeId,
        partialStart,
        partialEnd,
      );
      setAccumulatorRow(startKey, partialMap.get(startKey));
    } else {
      if (startsPartial) {
        const partialStartMap = await computeDayWindow(
          storeId,
          start,
          startDayNext,
        );
        setAccumulatorRow(startKey, partialStartMap.get(startKey));
      }
      if (endsPartial) {
        const partialEndMap = await computeDayWindow(
          storeId,
          endDayStart,
          endExclusive,
        );
        setAccumulatorRow(endKey, partialEndMap.get(endKey));
      }
    }
  }

  return keys.map((key) => {
    const row = byKey.get(key);
    if (!row) return toStatRow(key, undefined);
    return {
      date: key,
      label: labelOfKey(key),
      visitors: row.visitors,
      pageViews: row.pageViews,
      storefrontVisitors: row.storefrontVisitors,
      storefrontPageViews: row.storefrontPageViews,
      orders: row.orders,
      revenue: row.revenue,
    };
  });
};

/**
 * Rebuilds every daily row for a store between the supplied bounds (inclusive
 * IST days). Used by backfills after deploying the daily stats pipeline.
 */
export const backfillStoreDailyStats = async (
  storeId: string,
  start?: Date | null,
  endExclusive?: Date | null,
): Promise<number> => {
  const [orderAgg, eventAgg] = await Promise.all([
    prisma.order.aggregate({ where: { storeId }, _min: { createdAt: true } }),
    prisma.storeAnalyticsEvent.aggregate({
      where: { storeId },
      _min: { createdAt: true },
    }),
  ]);

  const earliest =
    orderAgg._min.createdAt ?? eventAgg._min.createdAt ?? new Date();
  const rangeStart = start ?? dayStartOfKey(dayKeyOf(earliest));
  const rangeEnd =
    endExclusive ?? new Date(dayStartOfKey(dayKeyOf(new Date())).getTime() + DAY_MS);

  const { startKey, endKey } = startKeyOfRange(rangeStart, rangeEnd);
  const keys = listDayKeys(startKey, endKey);
  const endKeyExclusive = addDaysToKey(endKey, 1);
  const map = await computeDayMap(storeId, startKey, endKeyExclusive);
  await upsertDayStats(storeId, keys, map);
  return keys.length;
};
