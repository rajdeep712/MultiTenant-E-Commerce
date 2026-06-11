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
} from "../services/auth.service.js";

import {
  setAccessCookie,
  setRefreshCookie,
  setVerificationCookie,
  clearVerificationCookie,
} from "../services/cookie.service.js";

import {
  signVerificationToken,
  verifyVerificationToken,
} from "../services/jwt.service.js";

import { errorResponse, successResponse } from "../utils/apiResponse.js";


//=============================================registerController===========================================================
export const registerController = async (
  req: Request,
  res: Response
) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json(errorResponse(
      "All fields are required.",
      "ALL_FIELDS_REQ",
      400
    ));
  }

  const result = await registerUser(
    name,
    email,
    password
  );

  if (result.success) {
    // Set verification cookie so verify/resend endpoints know the email server-side
    const token = signVerificationToken({ email });
    setVerificationCookie(res, token);
  }

  return res
    .status(result.statusCode)
    .json(result);
};


//=============================================loginController================================================================
export const loginController = async (
  req: Request,
  res: Response
) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json(errorResponse(
      "All fields are required.",
      "ALL_FIELDS_REQ",
      400
    ));
  }

  const result = await loginUser(
    email,
    password,
    req.headers["user-agent"],
    req.ip
  );

  if (!result.success) {
    return res
      .status(result.statusCode)
      .json(result);
  }

  setAccessCookie(
    res,
    result.data!.accessToken
  );

  setRefreshCookie(
    res,
    result.data!.refreshToken
  );

  return res.status(200).json(successResponse(
    result.message,
    result.data!.user,
  ));
};


//=============================================refreshController==============================================
export const refreshController = async (
  req: Request,
  res: Response
) => {
  const refreshToken =
    req.cookies.refreshToken;

  if (!refreshToken) {
    return res.json(
      errorResponse(   
        "Refresh token missing.",
        "REFRESH_TOKEN_MISSING",
        401
      )
    )
  }

  const result =
    await refreshSession(
      refreshToken,
      req.headers["user-agent"],
      req.ip
    );

  if (!result.success) {
    if (result.errorCode === "DUPLICATE_REQUEST") {
      return;
    }

    return res
      .status(result.statusCode)
      .json(result);
  }

  setAccessCookie(
    res,
    result.data!.accessToken
  );

  setRefreshCookie(
    res,
    result.data!.refreshToken
  );

  return res.status(200).json(successResponse(
    "Session refreshed.",
    result.data!.user,
    200
  ));
};


//===================================================logoutController=====================================================
export const logoutController = async (
  req: Request,
  res: Response
) => {
  const refreshToken =
    req.cookies.refreshToken;

  if (refreshToken) {
    await logoutUser(
      refreshToken
    );
  } else {    
    return res.status(400).json(
      errorResponse(
        "No refresh token found.",
        "NO_REFRESH_TOKEN",
        400
      )
    );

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
export const verifyEmailOTPController = async (
  req: Request,
  res: Response
) => {
  const { otp } = req.body;
  const verificationCookie = req.cookies.verificationToken;

  if (!verificationCookie) {
    return res.status(401).json(errorResponse(
      "Verification session expired. Please register again.",
      "VERIFICATION_SESSION_EXPIRED",
      401
    ));
  }

  if (!otp) {
    return res.status(400).json(errorResponse(
      "OTP is required.",
      "OTP_REQUIRED",
      400
    ));
  }

  let email: string;
  try {
    const payload = verifyVerificationToken(verificationCookie);
    email = payload.email;
  } catch {
    return res.status(401).json(errorResponse(
      "Verification session expired or invalid. Please register again.",
      "VERIFICATION_SESSION_INVALID",
      401
    ));
  }

  const result = await verifyOTP(otp, email);

  if (result.success) {
    clearVerificationCookie(res);
  }

  return res.status(result.statusCode).json(result);
};


//==============================================resendEmailOTPController==============================================
export const resendEmailOTPController = async (
  req: Request,
  res: Response
) => {
  const verificationCookie = req.cookies.verificationToken;

  if (!verificationCookie) {
    return res.status(401).json(errorResponse(
      "Verification session expired. Please register again.",
      "VERIFICATION_SESSION_EXPIRED",
      401
    ));
  }

  let email: string;
  try {
    const payload = verifyVerificationToken(verificationCookie);
    email = payload.email;
  } catch {
    return res.status(401).json(errorResponse(
      "Verification session expired or invalid. Please register again.",
      "VERIFICATION_SESSION_INVALID",
      401
    ));
  }

  const result = await resendEmail(
    email,
    req.ip,
    req.headers["user-agent"]
  );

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
  res: Response
) => {
  const userId = req.user?.userId;

  if (!userId) {
    return res.status(401).json(
      errorResponse(
        "Unauthorized.",
        "UNAUTHORIZED",
        401
      )
    );
  }

  const result = await revokeAllSessions(userId);

  // Clear cookies on the current device as well
  res.clearCookie("accessToken");
  res.clearCookie("refreshToken", { path: "/api/auth/refresh" });

  return res.status(result.statusCode).json(result);
};


//==============================================forgotPasswordController==============================================
export const forgotPasswordController = async (
  req: Request,
  res: Response
) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json(errorResponse(
      "All fields is required.",
      "EMAIL_REQUIRED",
      400
    ));
  }

  const result = await forgotPassword(
    email,
    req.headers["user-agent"],
    req.ip
  );

  return res.status(result.statusCode).json(result);
};


//==============================================resetPasswordController==============================================
export const resetPasswordController = async (
  req: Request,
  res: Response
) => {
  const { email, reset_token, newPassword } = req.body;

  if (!email || !reset_token || !newPassword) {
    return res.status(400).json(errorResponse(
      "All fields are required.",
      "ALL_FIELDS_REQ",
      400
    ));
  }

  if (newPassword.length < 8) {
    return res.status(400).json(errorResponse(
      "Password must be at least 8 characters.",
      "PASSWORD_TOO_SHORT",
      400
    ));
  }

  const result = await resetPassword(email, reset_token, newPassword);
  if (result.success) {
    res.clearCookie("accessToken");
    res.clearCookie("refreshToken", { path: "/api/auth" });
  }

  return res.status(result.statusCode).json(result);
};
