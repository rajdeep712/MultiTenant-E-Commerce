import { Request, Response } from "express";

import {
  registerUser,
  loginUser,
  verifyOTP,
  resendEmail,
  refreshSession,
  logoutUser,
  revokeAllSessions,
  forgotPassword,
  resetPassword,
  googleLogin,
  mergeGoogleAccount,
} from "../services/auth.service.js";

import {
  setAccessCookie,
  setRefreshCookie,
  setVerificationCookie,
  clearVerificationCookie,
} from "../services/cookie.service.js";

import {
  signVerificationToken,
  verifyGoogleMergeToken,
  verifyVerificationToken,
} from "../services/jwt.service.js";

import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { googleClient } from "../configs/google.js";
import prisma from "../db/prisma.js";
import { getNextOnboardingPage } from "../utils/helper_funs.js";
import { getCart } from "../services/cart.service.js";
import { getWishlistIds } from "../services/wishlist.service.js";

//=============================================registerController===========================================================
export const registerController = async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  const result = await registerUser(name, email, password);

  if (result.success) {
    // Set verification cookie so verify/resend endpoints know the email server-side
    const token = signVerificationToken({ email });
    setVerificationCookie(res, token);
  }

  return res.status(result.statusCode).json(result);
};

//=============================================loginController================================================================
export const loginController = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res
      .status(400)
      .json(errorResponse("All fields are required.", "ALL_FIELDS_REQ", 400));
  }

  const result = await loginUser(
    email,
    password,
    req.headers["user-agent"],
    req.ip,
  );

  if (!result.success) {
    return res.status(result.statusCode).json(result);
  }

  setAccessCookie(res, result.data!.accessToken);

  setRefreshCookie(res, result.data!.refreshToken);

  return res
    .status(200)
    .json(successResponse(result.message, result.data!.user));
};

//=============================================refreshController==============================================
export const refreshController = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.json(
      errorResponse("Refresh token missing.", "REFRESH_TOKEN_MISSING", 401),
    );
  }

  const result = await refreshSession(
    refreshToken,
    req.headers["user-agent"],
    req.ip,
  );

  if (!result.success) {
    if (result.errorCode === "DUPLICATE_REQUEST") {
      return;
    }

    return res.status(result.statusCode).json(result);
  }

  setAccessCookie(res, result.data!.accessToken);

  setRefreshCookie(res, result.data!.refreshToken);

  return res
    .status(200)
    .json(successResponse("Session refreshed.", result.data!.user, 200));
};

//===================================================logoutController=====================================================
export const logoutController = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;

  if (refreshToken) {
    await logoutUser(refreshToken);
  } else {
    return res
      .status(400)
      .json(errorResponse("No refresh token found.", "NO_REFRESH_TOKEN", 400));
  }

  res.clearCookie("accessToken");

  res.clearCookie("refreshToken", {
    path: "/api/auth",
  });

  return res.status(200).json({
    success: true,
    statusCode: 200,
    message: "Logged out successfully.",
  });
};

//==============================================verifyEmailOTPController==============================================
export const verifyEmailOTPController = async (req: Request, res: Response) => {
  const { otp } = req.body;
  const verificationCookie = req.cookies.verificationToken;

  if (!verificationCookie) {
    return res
      .status(401)
      .json(
        errorResponse(
          "Verification session expired. Please register again.",
          "VERIFICATION_SESSION_EXPIRED",
          401,
        ),
      );
  }

  if (!otp) {
    return res
      .status(400)
      .json(errorResponse("OTP is required.", "OTP_REQUIRED", 400));
  }

  let email: string;
  try {
    const payload = verifyVerificationToken(verificationCookie);
    email = payload.email;
  } catch {
    return res
      .status(401)
      .json(
        errorResponse(
          "Verification session expired or invalid. Please register again.",
          "VERIFICATION_SESSION_INVALID",
          401,
        ),
      );
  }

  const result = await verifyOTP(otp, email);

  if (result.success) {
    clearVerificationCookie(res);
  }

  return res.status(result.statusCode).json(result);
};

//==============================================resendEmailOTPController==============================================
export const resendEmailOTPController = async (req: Request, res: Response) => {
  const verificationCookie = req.cookies.verificationToken;

  if (!verificationCookie) {
    return res
      .status(401)
      .json(
        errorResponse(
          "Verification session expired. Please register again.",
          "VERIFICATION_SESSION_EXPIRED",
          401,
        ),
      );
  }

  let email: string;
  try {
    const payload = verifyVerificationToken(verificationCookie);
    email = payload.email;
  } catch {
    return res
      .status(401)
      .json(
        errorResponse(
          "Verification session expired or invalid. Please register again.",
          "VERIFICATION_SESSION_INVALID",
          401,
        ),
      );
  }

  const result = await resendEmail(email, req.ip, req.headers["user-agent"]);

  if (result.success) {
    // Refresh the verification cookie with a new 30d expiry
    const newToken = signVerificationToken({ email });
    setVerificationCookie(res, newToken);
  }

  return res.status(result.statusCode).json(result);
};

//======================================revokeAllSessionsController=========================================
export const revokeAllSessionsController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;

  if (!userId) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  const result = await revokeAllSessions(userId);

  // Clear cookies on the current device as well
  res.clearCookie("accessToken");
  res.clearCookie("refreshToken", { path: "/api/auth" });

  return res.status(result.statusCode).json(result);
};

//==============================================forgotPasswordController==============================================
export const forgotPasswordController = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res
        .status(400)
        .json(errorResponse("All fields is required.", "EMAIL_REQUIRED", 400));
    }

    const result = await forgotPassword(
      email,
      req.headers["user-agent"],
      req.ip,
    );

    return res.status(result.statusCode).json(result);
  } catch (error) { }
};

//==============================================resetPasswordController==============================================
export const resetPasswordController = async (req: Request, res: Response) => {
  try {
    const { email, resetToken, newPassword } = req.body;

    if (!email || !resetToken || !newPassword) {
      return res
        .status(400)
        .json(errorResponse("All fields are required.", "ALL_FIELDS_REQ", 400));
    }

    if (newPassword.length < 8) {
      return res
        .status(400)
        .json(
          errorResponse(
            "Password must be at least 8 characters.",
            "PASSWORD_TOO_SHORT",
            400,
          ),
        );
    }

    const result = await resetPassword(email, resetToken, newPassword);
    if (result.success) {
      res.clearCookie("accessToken");
      res.clearCookie("refreshToken", { path: "/api/auth" });
    }

    return res.status(result.statusCode).json(result);
  } catch (error) {
    return res
      .status(500)
      .json(
        errorResponse("Internal server error.", "INTERNAL_SERVER_ERROR", 500),
      );
  }
};

//=============================================GoogleAuthUrl=========================================================
const getSafeRedirectPath = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\r\n]/.test(value)
  ) {
    return null;
  }
  return value;
};

const getRedirectQuery = (value: unknown): string => {
  const redirectPath = getSafeRedirectPath(value);
  return redirectPath
    ? `&redirect_url=${encodeURIComponent(redirectPath)}`
    : "";
};

export const googleAuthUrlController = (req: Request, res: Response) => {
  const redirectPath = getSafeRedirectPath(req.query.redirect_url);
  const url = googleClient.generateAuthUrl({
    access_type: "offline",
    scope: ["openid", "email", "profile"],
    prompt: "consent",
    ...(redirectPath ? { state: redirectPath } : {}),
  });

  res.redirect(url);
};

export const googleCallbackController = async (req: Request, res: Response) => {
  const code = req.query.code as string;
  const redirectPath = getSafeRedirectPath(req.query.state);
  const redirectQuery = getRedirectQuery(req.query.state);
  let frontendUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:3000";

  if (!frontendUrl || frontendUrl === "undefined" || !frontendUrl.startsWith("http")) {
    frontendUrl = "http://localhost:3000";
  }

  if (!code) {
    return res.redirect(
      `${frontendUrl}/login?error=true&errorCode=GOOGLE_ERROR&message=${encodeURIComponent("Missing authorization code.")}${redirectQuery}`
    );
  }

  const result = await googleLogin(code, req.headers["user-agent"], req.ip);

  if (!result.success) {
    const errorData = result.data as any;
    const mergeToken = errorData?.mergeToken || "";
    const email = errorData?.email || "";
    const name = errorData?.name || "";
    const avatar = errorData?.avatar || "";

    return res.redirect(
      `${frontendUrl}/login?error=true&errorCode=${result.errorCode || "GOOGLE_ERROR"}&message=${encodeURIComponent(
        result.message || ""
      )}&mergeToken=${encodeURIComponent(mergeToken)}&email=${encodeURIComponent(
        email
      )}&name=${encodeURIComponent(name)}&avatar=${encodeURIComponent(avatar)}${redirectQuery}`
    );
  }

  const data = result.data as { accessToken: string; refreshToken: string };

  setAccessCookie(res, data.accessToken);

  setRefreshCookie(res, data.refreshToken);

  return res.redirect(redirectPath ? `${frontendUrl}${redirectPath}` : frontendUrl);
};

//======================================mergeGoogleAccountController========================================

export const mergeGoogleAccountController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { email, password, mergeToken } = req.body;

    if (!mergeToken) {
      return res
        .status(400)
        .json(
          errorResponse("Merge token is missing.", "MERGE_TOKEN_REQUIRED", 400),
        );
    }

    if (!email || !password) {
      return res
        .status(400)
        .json(errorResponse("All fields are required.", "ALL_FIELDS_REQ", 400));
    }

    const payload = verifyGoogleMergeToken(mergeToken);
    if (!payload) {
      return res
        .status(400)
        .json(
          errorResponse(
            "Invalid or expired merge token.",
            "INVALID_MERGE_TOKEN",
            400,
          ),
        );
    }

    if (email !== payload.email) {
      return res
        .status(400)
        .json(errorResponse("Invalid email.", "INVALID_EMAIL", 400));
    }

    const result = await mergeGoogleAccount(
      email,
      password,
      payload.avatar,
      payload.googleSub,
      req.headers["user-agent"],
      req.ip,
    );

    if (!result.success) {
      return res.status(result.statusCode).json(result);
    }

    setAccessCookie(res, result.data!.accessToken);

    setRefreshCookie(res, result.data!.refreshToken);

    return res
      .status(200)
      .json(
        successResponse(
          "Google account linked successfully.",
          result.data!.user,
        ),
      );
  } catch (error) {
    console.error(error);

    return res
      .status(500)
      .json(
        errorResponse("Internal server error.", "INTERNAL_SERVER_ERROR", 500),
      );
  }
};

//=========================================meController========================================================
export const meController = async (req: Request, res: Response) => {
  const userId = req.user?.userId;

  if (!userId) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatar: true,
      platformRole: true,
      isActive: true,
      isVerified: true,
      createdAt: true,

      ownedStores: true,
      memberships: true,
      sellerApplication: {
        select: {
          verificationStatus: true,
        },
      },
      sellerOnboarding: true
    },
  });

  if (!user) {
    return res
      .status(404)
      .json(errorResponse("User not found.", "USER_NOT_FOUND", 404));
  }

  if (!user.isActive || !user.isVerified) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  const ownDashboard =
    user.ownedStores.length >= 1 || user.memberships.length >= 1;

  const [cart, wishlistIds] = await Promise.all([
    getCart(userId),
    getWishlistIds(userId),
  ]);

  return res.status(200).json(
    successResponse("User found successfully.", {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || null,
      avatar: user.avatar || null,
      platformRole: user.platformRole,
      createdAt: user.createdAt,
      own_dashboard: ownDashboard,
      onboardingStatus: user.sellerOnboarding
        ? getNextOnboardingPage(user.sellerOnboarding)
        : null,
      cart,
      wishlistIds,
    }),
  );
};
