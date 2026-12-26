import { Redis } from "ioredis";

const CACHE_PREFIX = "marketly:v1:";
const redisUrl = process.env.UPSTASH_REDIS_URL;

export const cacheRedis = redisUrl
  ? new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      enableReadyCheck: false,
      enableOfflineQueue: false,
      commandTimeout: 900,
    })
  : null;

if (cacheRedis) {
  cacheRedis.on("error", () => undefined);
}

export const cacheKey = (...parts: Array<string | number>): string =>
  `${CACHE_PREFIX}${parts.join(":")}`;

export const SEARCH_CACHE_EPOCH_KEY = cacheKey("search-epoch");

export const cacheGet = async (key: string): Promise<string | null> => {
  if (!cacheRedis) return null;
  try {
    return await cacheRedis.get(key);
  } catch {
    return null;
  }
};

export const cacheSet = async (
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<void> => {
  if (!cacheRedis) return;
  try {
    await cacheRedis.set(key, value, "EX", Math.max(1, ttlSeconds));
  } catch {
    return;
  }
};

export const cacheGetJson = async <T>(key: string): Promise<T | null> => {
  const raw = await cacheGet(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

export const cacheSetJson = async <T>(
  key: string,
  value: T,
  ttlSeconds: number,
): Promise<void> => {
  try {
    await cacheSet(key, JSON.stringify(value), ttlSeconds);
  } catch {
    return;
  }
};

export const cacheMGetJson = async <T>(
  keys: string[],
): Promise<Array<T | null>> => {
  if (!cacheRedis || keys.length === 0) return keys.map(() => null);
  try {
    const values = await cacheRedis.mget(...keys);
    return values.map((raw) => {
      if (!raw) return null;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return null;
      }
    });
  } catch {
    return keys.map(() => null);
  }
};

export const cacheMGet = async (
  keys: string[],
): Promise<Array<string | null>> => {
  if (!cacheRedis || keys.length === 0) return keys.map(() => null);
  try {
    return await cacheRedis.mget(...keys);
  } catch {
    return keys.map(() => null);
  }
};

export const cacheDel = async (...keys: string[]): Promise<void> => {
  if (!cacheRedis || keys.length === 0) return;
  try {
    await cacheRedis.del(...keys);
  } catch {
    return;
  }
};

export const cacheDelPattern = async (pattern: string): Promise<number> => {
  if (!cacheRedis) return 0;
  let deleted = 0;
  let cursor = "0";
  try {
    do {
      const [nextCursor, keys] = await cacheRedis.scan(
        cursor,
        "MATCH",
        pattern,
        "COUNT",
        250,
      );
      cursor = nextCursor;
      if (keys.length > 0) {
        deleted += await cacheRedis.del(...keys);
      }
    } while (cursor !== "0");
  } catch {
    return deleted;
  }
  return deleted;
};

export const cacheIncr = async (key: string): Promise<number | null> => {
  if (!cacheRedis) return null;
  try {
    return await cacheRedis.incr(key);
  } catch {
    return null;
  }
};

export const cacheGetNumber = async (key: string): Promise<number | null> => {
  const raw = await cacheGet(key);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};

export const bumpSearchCacheEpoch = async (): Promise<void> => {
  await cacheIncr(SEARCH_CACHE_EPOCH_KEY);
};

export const cacheSetNumber = async (
  key: string,
  value: number,
): Promise<void> => {
  await cacheSet(key, String(value), 60 * 60 * 24 * 30);
};

export const cacheTtl = (seconds: number): number =>
  Math.max(1, seconds + Math.floor(Math.random() * 30));

export interface CachePipelineSetEntry<T = unknown> {
  key: string;
  value: T;
  ttlSeconds: number;
}

export const cachePipelineSet = async (
  entries: CachePipelineSetEntry[],
): Promise<void> => {
  if (!cacheRedis || entries.length === 0) return;
  try {
    const pipeline = cacheRedis.pipeline();
    for (const entry of entries) {
      pipeline.set(
        entry.key,
        JSON.stringify(entry.value),
        "EX",
        Math.max(1, entry.ttlSeconds),
      );
    }
    await pipeline.exec();
  } catch {
    return;
  }
};

export const cachePipelineDel = async (keys: string[]): Promise<void> => {
  if (!cacheRedis || keys.length === 0) return;
  try {
    await cacheRedis.del(...keys);
  } catch {
    return;
  }
};

interface SoftCacheRecord<T> {
  payload: T;
  freshUntil: number;
}

interface SoftCacheRead<T> {
  payload: T;
  fresh: boolean;
}

const SOFT_LOCK_TTL_SECONDS = 15;
const SOFT_WAIT_TIMEOUT_MS = SOFT_LOCK_TTL_SECONDS * 1000;
const localSoftInFlight = new Map<string, Promise<unknown>>();

const softFreshKey = (key: string): string => `${key}:fresh`;
const softLockKey = (key: string): string => `${key}:lock`;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const softLockToken = (): string =>
  `${process.pid}:${Date.now()}:${Math.random().toString(36).slice(2)}`;

const writeSoftCache = async <T>(
  key: string,
  payload: T,
  freshSeconds: number,
  physicalTtlSeconds: number,
): Promise<void> => {
  if (!cacheRedis) return;

  const record: SoftCacheRecord<T> = {
    payload,
    freshUntil: Date.now() + freshSeconds * 1000,
  };

  try {
    const pipeline = cacheRedis.pipeline();
    pipeline.set(
      key,
      JSON.stringify(record),
      "EX",
      Math.max(1, Math.ceil(physicalTtlSeconds)),
    );
    pipeline.set(
      softFreshKey(key),
      "1",
      "EX",
      Math.max(1, Math.ceil(freshSeconds)),
    );
    await pipeline.exec();
  } catch {
    return;
  }
};

const readSoftCache = async <T>(key: string): Promise<SoftCacheRead<T> | null> => {
  const [raw, freshMarker] = await cacheMGet([key, softFreshKey(key)]);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as SoftCacheRecord<T>;
    if (
      !parsed ||
      typeof parsed.freshUntil !== "number" ||
      !Object.prototype.hasOwnProperty.call(parsed, "payload")
    ) {
      return null;
    }
    return {
      payload: parsed.payload,
      fresh: freshMarker !== null,
    };
  } catch {
    return null;
  }
};

const acquireSoftLock = async (key: string, token: string): Promise<boolean> => {
  if (!cacheRedis) return true;
  try {
    const result = await cacheRedis.set(
      softLockKey(key),
      token,
      "EX",
      SOFT_LOCK_TTL_SECONDS,
      "NX",
    );
    return result === "OK";
  } catch {
    return false;
  }
};

const releaseSoftLock = async (key: string, token: string): Promise<void> => {
  if (!cacheRedis) return;
  try {
    await cacheRedis.eval(
      'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end',
      1,
      softLockKey(key),
      token,
    );
  } catch {
    return;
  }
};

const runLocalSingleflight = <T>(
  key: string,
  fetcher: () => Promise<T>,
): Promise<T> => {
  const existing = localSoftInFlight.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const pending = fetcher().finally(() => {
    localSoftInFlight.delete(key);
  });
  localSoftInFlight.set(key, pending);
  return pending;
};

const refreshSoftCache = async <T>(
  key: string,
  token: string,
  fetcher: () => Promise<T>,
  freshSeconds: number,
  physicalTtlSeconds: number,
): Promise<T> => {
  try {
    const payload = await fetcher();
    await writeSoftCache(key, payload, freshSeconds, physicalTtlSeconds);
    return payload;
  } finally {
    await releaseSoftLock(key, token);
  }
};

export interface SoftCacheOptions {
  freshSeconds?: number;
  physicalTtlSeconds?: number;
  /** Used only for callers that need to cap how long a cold miss waits. */
  waitTimeoutMs?: number;
}

export const cacheSoftGetOrRevalidate = async <T>(
  key: string,
  fetcher: () => Promise<T>,
  options: SoftCacheOptions = {},
): Promise<T> => {
  const freshSeconds = options.freshSeconds ?? 300;
  const physicalTtlSeconds = options.physicalTtlSeconds ?? 60 * 60 * 24;

  if (!cacheRedis) {
    return runLocalSingleflight(key, fetcher);
  }

  const existing = await readSoftCache<T>(key);

  if (existing?.fresh) {
    return existing.payload;
  }

  if (existing) {
    const token = softLockToken();
    const locked = await acquireSoftLock(key, token);
    if (locked) {
      // Refresh in the background and serve stale data immediately.
      void refreshSoftCache(
        key,
        token,
        fetcher,
        freshSeconds,
        physicalTtlSeconds,
      ).catch(() => undefined);
    }
    return existing.payload;
  }

  // Cold miss: one leader computes while every other caller waits for the
  // leader's fresh record (or acquires the lock if the leader fails).
  const waitTimeoutMs = options.waitTimeoutMs ?? SOFT_WAIT_TIMEOUT_MS;
  const deadline = Date.now() + waitTimeoutMs;

  while (true) {
    const token = softLockToken();
    const locked = await acquireSoftLock(key, token);

    if (locked) {
      const latest = await readSoftCache<T>(key);
      if (latest?.fresh) {
        await releaseSoftLock(key, token);
        return latest.payload;
      }
      return refreshSoftCache(
        key,
        token,
        fetcher,
        freshSeconds,
        physicalTtlSeconds,
      );
    }

    while (Date.now() < deadline) {
      await sleep(40 + Math.floor(Math.random() * 60));
      const waited = await readSoftCache<T>(key);
      if (waited) return waited.payload;

      let lockHeld = true;
      try {
        lockHeld = (await cacheRedis.exists(softLockKey(key))) === 1;
      } catch {
        lockHeld = false;
      }
      if (!lockHeld) break;
    }

    if (Date.now() >= deadline) {
      // The lock expired or the leader failed without producing data. This
      // caller becomes the next leader rather than running in parallel.
      const fallbackToken = softLockToken();
      if (await acquireSoftLock(key, fallbackToken)) {
        return refreshSoftCache(
          key,
          fallbackToken,
          fetcher,
          freshSeconds,
          physicalTtlSeconds,
        );
      }
      const waited = await readSoftCache<T>(key);
      if (waited) return waited.payload;
      return runLocalSingleflight(key, fetcher);
    }
  }
};

export const cacheMarkSoftStale = async (key: string): Promise<void> => {
  await cacheDel(softFreshKey(key));
};

export const cacheDeleteSoft = async (key: string): Promise<void> => {
  await cacheDel(key, softFreshKey(key));
};
