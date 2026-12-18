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
export const cacheKey = (...parts) => `${CACHE_PREFIX}${parts.join(":")}`;
export const cacheGet = async (key) => {
    if (!cacheRedis)
        return null;
    try {
        return await cacheRedis.get(key);
    }
    catch {
        return null;
    }
};
export const cacheSet = async (key, value, ttlSeconds) => {
    if (!cacheRedis)
        return;
    try {
        await cacheRedis.set(key, value, "EX", Math.max(1, ttlSeconds));
    }
    catch {
        return;
    }
};
export const cacheGetJson = async (key) => {
    const raw = await cacheGet(key);
    if (!raw)
        return null;
    try {
        return JSON.parse(raw);
    }
    catch {
        return null;
    }
};
export const cacheSetJson = async (key, value, ttlSeconds) => {
    try {
        await cacheSet(key, JSON.stringify(value), ttlSeconds);
    }
    catch {
        return;
    }
};
export const cacheMGetJson = async (keys) => {
    if (!cacheRedis || keys.length === 0)
        return keys.map(() => null);
    try {
        const values = await cacheRedis.mget(...keys);
        return values.map((raw) => {
            if (!raw)
                return null;
            try {
                return JSON.parse(raw);
            }
            catch {
                return null;
            }
        });
    }
    catch {
        return keys.map(() => null);
    }
};
export const cacheMGet = async (keys) => {
    if (!cacheRedis || keys.length === 0)
        return keys.map(() => null);
    try {
        return await cacheRedis.mget(...keys);
    }
    catch {
        return keys.map(() => null);
    }
};
export const cacheDel = async (...keys) => {
    if (!cacheRedis || keys.length === 0)
        return;
    try {
        await cacheRedis.del(...keys);
    }
    catch {
        return;
    }
};
export const cacheIncr = async (key) => {
    if (!cacheRedis)
        return null;
    try {
        return await cacheRedis.incr(key);
    }
    catch {
        return null;
    }
};
export const cacheGetNumber = async (key) => {
    const raw = await cacheGet(key);
    if (!raw)
        return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
};
export const cacheSetNumber = async (key, value) => {
    await cacheSet(key, String(value), 60 * 60 * 24 * 30);
};
export const cacheTtl = (seconds) => Math.max(1, seconds + Math.floor(Math.random() * 30));
export const cachePipelineSet = async (entries) => {
    if (!cacheRedis || entries.length === 0)
        return;
    try {
        const pipeline = cacheRedis.pipeline();
        for (const entry of entries) {
            pipeline.set(entry.key, JSON.stringify(entry.value), "EX", Math.max(1, entry.ttlSeconds));
        }
        await pipeline.exec();
    }
    catch {
        return;
    }
};
export const cachePipelineDel = async (keys) => {
    if (!cacheRedis || keys.length === 0)
        return;
    try {
        await cacheRedis.del(...keys);
    }
    catch {
        return;
    }
};
const softFreshKey = (key) => `${key}:fresh`;
const writeSoftCache = async (key, payload, freshSeconds, physicalTtlSeconds) => {
    if (!cacheRedis)
        return;
    const record = {
        payload,
        freshUntil: Date.now() + freshSeconds * 1000,
    };
    try {
        const pipeline = cacheRedis.pipeline();
        pipeline.set(key, JSON.stringify(record), "EX", Math.max(1, Math.ceil(physicalTtlSeconds)));
        pipeline.set(softFreshKey(key), "1", "EX", Math.max(1, Math.ceil(freshSeconds)));
        await pipeline.exec();
    }
    catch {
        return;
    }
};
export const cacheSoftGetOrRevalidate = async (key, fetcher, options = {}) => {
    const freshSeconds = options.freshSeconds ?? 300;
    const physicalTtlSeconds = options.physicalTtlSeconds ?? 60 * 60 * 24;
    const [raw, freshMarker] = await cacheMGet([key, softFreshKey(key)]);
    let cached = null;
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            if (parsed &&
                typeof parsed.freshUntil === "number" &&
                Object.prototype.hasOwnProperty.call(parsed, "payload")) {
                cached = parsed;
            }
        }
        catch {
            cached = null;
        }
    }
    if (cached) {
        if (freshMarker !== null)
            return cached.payload;
        if (cacheRedis) {
            try {
                const lock = await cacheRedis.set(`${key}:lock`, "1", "EX", 15, "NX");
                if (lock === "OK") {
                    void fetcher()
                        .then(async (payload) => {
                        await writeSoftCache(key, payload, freshSeconds, physicalTtlSeconds);
                    })
                        .catch(() => undefined)
                        .finally(() => {
                        void cacheRedis?.del(`${key}:lock`).catch(() => undefined);
                    });
                }
            }
            catch {
                return cached.payload;
            }
        }
        return cached.payload;
    }
    if (cacheRedis) {
        let lock = null;
        try {
            lock = await cacheRedis.set(`${key}:lock`, "1", "EX", 15, "NX");
        }
        catch {
            const payload = await fetcher();
            await writeSoftCache(key, payload, freshSeconds, physicalTtlSeconds);
            return payload;
        }
        if (lock === "OK") {
            try {
                const payload = await fetcher();
                await writeSoftCache(key, payload, freshSeconds, physicalTtlSeconds);
                return payload;
            }
            finally {
                await cacheRedis.del(`${key}:lock`).catch(() => undefined);
            }
        }
    }
    const payload = await fetcher();
    await writeSoftCache(key, payload, freshSeconds, physicalTtlSeconds);
    return payload;
};
export const cacheMarkSoftStale = async (key) => {
    await cacheDel(softFreshKey(key));
};
