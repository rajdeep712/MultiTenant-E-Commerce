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
