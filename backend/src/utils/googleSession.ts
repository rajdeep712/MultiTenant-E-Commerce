import prisma from "../db/prisma.js";
import { generateRefreshToken, hashToken } from "../services/hash.service.js";
import { signAccessToken } from "../services/jwt.service.js";

import { errorResponse, successResponse } from "./apiResponse.js";
import { getNextOnboardingPage, sanitizeUser } from "./helper_funs.js";
import type { ServiceResponse } from "../types/api.js";

const REFRESH_DAYS = Number(process.env.REFRESH_TOKEN_DAYS || 30);

interface SessionData {
  user: ReturnType<typeof sanitizeUser>;
  accessToken: string;
  refreshToken: string;
}

export const createSession = async (
  userId: string,
  userAgent?: string,
  ipAddress?: string,
): Promise<ServiceResponse<SessionData>> => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        sellerApplication: true,
        sellerOnboarding: true,
        ownedStores: true,
        memberships: true
      }
    });

    if (!user) {
      return errorResponse("User not found", "USER_NOT_FOUND", 404);
    }

    const accessToken = signAccessToken({
      userId: user.id,
      role: user.platformRole,
    });

    const refreshToken = generateRefreshToken();

    const tokenHash = hashToken(refreshToken);

    const expiresAt = new Date();

    expiresAt.setDate(expiresAt.getDate() + REFRESH_DAYS);

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        userAgent,
        ipAddress,
        expiresAt,
      },
    });

    return successResponse("Login successful", {
      user: {
        ...sanitizeUser(user),
        own_dashboard: user.ownedStores.length >= 1 || user.memberships.length >= 1 ? true : false,
        onboardingStatus: user.sellerOnboarding ? getNextOnboardingPage(user.sellerOnboarding) : null,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.log(error);

    return errorResponse(
      "Internal server error.",
      "INTERNAL_SERVER_ERROR",
      500,
    );
  }
};
