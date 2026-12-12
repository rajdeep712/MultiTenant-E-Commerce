import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../services/jwt.service.js";
import { errorResponse } from "../utils/apiResponse.js";

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const token = req.cookies.accessToken;

  if (!token) {
    return res.status(401).json(
      errorResponse(
        "Access token missing.",
        "ACCESS_TOKEN_MISSING",
        401
      )
    );
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = payload;
    next();
  } catch {
    return res.status(401).json(
      errorResponse(
        "Invalid or expired access token.",
        "ACCESS_TOKEN_INVALID",
        401
      )
    );
  }
};


export const optionalAuthenticate = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const token = req.cookies.accessToken;

  if (token) {
    try {
      req.user = verifyAccessToken(token);
    } catch {
      // Ignore a bad token on public routes.
    }
  }

  next();
};

export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (req.user?.role !== "ADMIN") {
    return res
      .status(403)
      .json(errorResponse("Admin access required.", "ADMIN_REQUIRED", 403));
  }
  next();
};

export const signupFormValidate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+.[a-zA-Z]{2,}$/;
  const passwordRegex = /.{8,}/;

  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json(
      errorResponse(
        "All fields are required.",
        "ALL_FIELDS_REQ",
        400
      )
    );
  }

  if (!emailRegex.test(email)) {
    return res.status(400).json(
      errorResponse(
        "Invalid email format.",
        "INVALID_EMAIL_FORMAT",
        400
      )
    );
  }

  if (!passwordRegex.test(password)) {
    return res.status(400).json(
      errorResponse(
        "Password must be at least 8 characters long.",
        "PASSWORD_TOO_SHORT",
        400
      )
    );
  }

  next();
}

export const loginFormValidate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+.[a-zA-Z]{2,}$/;

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json(
      errorResponse(
        "All fields are required.",
        "ALL_FIELDS_REQ",
        400
      )
    );
  }

  if (!emailRegex.test(email)) {
    return res.status(400).json(
      errorResponse(
        "Invalid email format.",
        "INVALID_EMAIL_FORMAT",
        400
      )
    );
  }

  next();
}

export const resetPassValidate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { email, resetToken, newPassword } = req.body;

  if (!email || !resetToken || !newPassword) {
    return res.status(400).json(
      errorResponse(
        "All fields are required.",
        "ALL_FIELDS_REQ",
        400
      )
    );
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+.[a-zA-Z]{2,}$/;

  if (!emailRegex.test(email)) {
    return res.status(400).json(
      errorResponse(
        "Invalid email format.",
        "INVALID_EMAIL_FORMAT",
        400
      )
    );
  }

  const passwordRegex = /.{8,}/;

  if (!passwordRegex.test(newPassword)) {
    return res.status(400).json(
      errorResponse(
        "Password must be at least 8 characters long.",
        "PASSWORD_TOO_SHORT",
        400
      )
    );
  }

  next();
}