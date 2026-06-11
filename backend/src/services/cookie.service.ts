import { Response } from "express";

export const setAccessCookie = (
  res: Response,
  token: string
) => {
  res.cookie("accessToken", token, {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 15 * 60 * 1000
  });
};

export const setRefreshCookie = (
  res: Response,
  token: string
) => {
  res.cookie("refreshToken", token, {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/auth/refresh",
    maxAge:
      30 * 24 * 60 * 60 * 1000
  });
};

/**
 * Set a short-lived httpOnly cookie containing a signed token
 * that identifies the user during the OTP verification flow.
 * Expires in 2 hours (matches OTP expiry).
 */
export const setVerificationCookie = (
  res: Response,
  token: string
) => {
  res.cookie("verificationToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/auth",
    maxAge: 2 * 60 * 60 * 1000, // 2 hours
  });
};

export const clearVerificationCookie = (
  res: Response
) => {
  res.clearCookie("verificationToken", {
    path: "/auth",
  });
};