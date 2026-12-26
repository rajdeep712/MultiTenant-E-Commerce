import type { NextFunction, Request, RequestHandler, Response } from "express";
import {
  cacheGetNumber,
  cacheIncr,
  cacheKey,
  cacheSoftGetOrRevalidate,
  type SoftCacheOptions,
} from "./cache.js";

const ANALYTICS_FLAG = cacheKey("dashboard", "generation");
const DEFAULT_CACHE_OPTIONS: SoftCacheOptions = {
  freshSeconds: 60,
  physicalTtlSeconds: 60 * 60 * 6,
};

export const invalidateDashboardAnalytics = async (
  storeId: string,
): Promise<void> => {
  if (!storeId) return;
  await cacheIncr(`${ANALYTICS_FLAG}:${storeId}`);
};

const currentGeneration = async (storeId: string): Promise<number> =>
  (await cacheGetNumber(`${ANALYTICS_FLAG}:${storeId}`)) ?? 0;

const normalizedQuery = (originalUrl: string): string => {
  const url = new URL(originalUrl, "http://dashboard.local");
  const entries = [...url.searchParams.entries()].sort(([aKey, aValue], [bKey, bValue]) =>
    aKey === bKey ? aValue.localeCompare(bValue) : aKey.localeCompare(bKey),
  );
  const query = new URLSearchParams(entries).toString();
  return query ? `?${query}` : "";
};

const responseCacheKey = (
  storeId: string,
  generation: number,
  req: Request,
): string => {
  const url = new URL(req.originalUrl, "http://dashboard.local");
  return cacheKey(
    "dashboard",
    "response",
    storeId,
    generation,
    url.pathname,
    normalizedQuery(req.originalUrl),
  );
};

interface CapturedResponse {
  status: number;
  body: unknown;
}

class CapturedHttpError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super("Cached route returned an error response.");
    this.name = "CapturedHttpError";
    this.status = status;
    this.body = body;
  }
}

const executeHandler = (
  handler: RequestHandler,
  req: Request,
): Promise<CapturedResponse> =>
  new Promise<CapturedResponse>((resolve, reject) => {
    let settled = false;
    let statusCode = 200;

    const finishWithError = (error: unknown) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    const capture = {
      status(code: number) {
        statusCode = code;
        return capture;
      },
      json(body: unknown) {
        if (settled) return capture;
        settled = true;
        if (statusCode >= 200 && statusCode < 300) {
          resolve({ status: statusCode, body });
        } else {
          reject(new CapturedHttpError(statusCode, body));
        }
        return capture;
      },
      send(body: unknown) {
        return capture.json(body);
      },
      end() {
        if (settled) return capture;
        settled = true;
        resolve({ status: statusCode, body: null });
        return capture;
      },
      setHeader() {
        return capture;
      },
      header() {
        return capture;
      },
      type() {
        return capture;
      },
    };

    const next: NextFunction = (error?: unknown) => {
      if (error) finishWithError(error);
    };

    try {
      const result = handler(req, capture as unknown as Response, next) as
        | void
        | Promise<void>;
      if (result && typeof result.then === "function") {
        result.catch(finishWithError);
      }
    } catch (error) {
      finishWithError(error);
    }
  });

export const invalidateDashboardAnalyticsOnWrite: RequestHandler = (
  req,
  res,
  next,
): void => {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    next();
    return;
  }

  const storeId = req.store?.id;
  if (!storeId) {
    next();
    return;
  }

  const originalJson = res.json.bind(res);
  let handled = false;
  res.json = ((body?: unknown) => {
    if (handled) return res;
    handled = true;
    if (res.statusCode >= 400) {
      originalJson(body);
      return res;
    }
    void invalidateDashboardAnalytics(storeId).finally(() => {
      originalJson(body);
    });
    return res;
  }) as Response["json"];

  next();
};

/**
 * Caches successful analytics GET responses with stale-while-revalidate and a
 * store-scoped generation key so writes can invalidate at O(1).
 */
export const cachedAnalyticsHandler = (
  handler: RequestHandler,
  options: SoftCacheOptions = DEFAULT_CACHE_OPTIONS,
): RequestHandler => {
  return async (req, res, next) => {
    const storeId = req.store?.id;
    if (req.method !== "GET" || !storeId) {
      return handler(req, res, next);
    }

    try {
      const generation = await currentGeneration(storeId);
      const key = responseCacheKey(storeId, generation, req);
      const response = await cacheSoftGetOrRevalidate<CapturedResponse>(
        key,
        () => executeHandler(handler, req),
        options,
      );
      res.status(response.status).json(response.body);
    } catch (error) {
      if (error instanceof CapturedHttpError) {
        res.status(error.status).json(error.body);
        return;
      }
      next(error);
    }
  };
};
