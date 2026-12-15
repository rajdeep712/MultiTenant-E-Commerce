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
