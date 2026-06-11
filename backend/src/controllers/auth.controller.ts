import { Request, Response } from "express";

import {
  registerUser,
  loginUser,
  verifyOTP,
  resendEmail,
  refreshSession,
  logoutUser,
  revokeAllSessions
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
  }

  res.clearCookie("accessToken");

  res.clearCookie("refreshToken", {
    path: "/auth/refresh",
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

  const result = await resendEmail(email);

  if (result.success) {
    // Refresh the verification cookie with a new 2h expiry
    const newToken = signVerificationToken({ email });
    setVerificationCookie(res, newToken);
  }

  return res.status(result.statusCode).json(result);
};