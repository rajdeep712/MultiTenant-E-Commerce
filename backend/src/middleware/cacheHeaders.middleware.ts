import type { RequestHandler } from "express";

const buildCacheHeaders =
  (
    maxAge: number,
    sMaxAge: number,
    staleWhileRevalidate: number,
  ): RequestHandler =>
  (req, res, next) => {
    res.setHeader("Vary", "Cookie, Authorization");

    if (req.user) {
      res.setHeader("Cache-Control", "private, max-age=0, must-revalidate");
    } else {
      res.setHeader(
        "Cache-Control",
        `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`,
      );
    }

    const json = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.statusCode >= 400) {
        res.setHeader("Cache-Control", "no-store");
      }
      return json(body);
    }) as typeof res.json;

    next();
  };

export const listCacheHeaders = buildCacheHeaders(0, 60, 300);
export const detailCacheHeaders = buildCacheHeaders(15, 120, 600);
