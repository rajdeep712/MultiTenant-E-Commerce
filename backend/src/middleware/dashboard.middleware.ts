import { Request, Response, NextFunction } from "express";
import prisma from "../db/prisma.js";
import {
  cacheGetJson,
  cacheKey,
  cacheSetJson,
} from "../lib/cache.js";
import { errorResponse } from "../utils/apiResponse.js";

declare global {
  namespace Express {
    interface Request {
      store?: { id: string; name: string; slug: string };
    }
  }
}

export const dashboardGuard = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  const requestedStoreId = req.header("x-store-id")?.trim();
  const accessCacheKey = requestedStoreId
    ? cacheKey("dashboard", "store-access", userId, requestedStoreId)
    : null;
  const cachedStore = accessCacheKey
    ? await cacheGetJson<{ id: string; name: string; slug: string }>(
        accessCacheKey,
      )
    : null;

  const store =
    cachedStore ??
    (requestedStoreId
      ? await prisma.store.findFirst({
          where: {
            id: requestedStoreId,
            OR: [
              { ownerId: userId },
              { members: { some: { userId } } },
            ],
          },
          select: { id: true, name: true, slug: true },
        })
      : await prisma.store.findFirst({
          where: {
            OR: [
              { ownerId: userId },
              { members: { some: { userId } } },
            ],
          },
          orderBy: { createdAt: "asc" },
          select: { id: true, name: true, slug: true },
        }));

  if (!store) {
    return res
      .status(403)
      .json(
        errorResponse(
          requestedStoreId
            ? "You do not have access to this store."
            : "No store found. Complete seller onboarding first.",
          requestedStoreId ? "STORE_ACCESS_DENIED" : "STORE_NOT_FOUND",
          403,
        ),
      );
  }

  if (accessCacheKey && !cachedStore) {
    await cacheSetJson(accessCacheKey, store, 30);
  }

  req.store = store;
  next();
};
