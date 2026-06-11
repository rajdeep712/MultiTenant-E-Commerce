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
    path: "/api/auth",
    maxAge:
      30 * 24 * 60 * 60 * 1000
  });
};

/**
 * httpOnly cookie identifying the user during the OTP verification flow.
 * Expires in 30 days — user must re-register after this window.
 */
export const setVerificationCookie = (
  res: Response,
  token: string
) => {
  res.cookie("verificationToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth",
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });
};

export const clearVerificationCookie = (
  res: Response
) => {
  res.clearCookie("verificationToken", {
    path: "/api/auth",
  });
};