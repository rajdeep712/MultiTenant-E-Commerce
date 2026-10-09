import { Request, Response, NextFunction } from "express";
import prisma from "../db/prisma.js";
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

  const store = await prisma.store.findFirst({
    where: { ownerId: userId },
    select: { id: true, name: true, slug: true },
  });

  if (!store) {
    return res
      .status(403)
      .json(
        errorResponse(
          "No store found. Complete seller onboarding first.",
          "STORE_NOT_FOUND",
          403,
        ),
      );
  }

  req.store = store;
  next();
};
