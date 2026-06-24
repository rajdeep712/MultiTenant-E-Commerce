import { Request, Response, NextFunction } from "express";
import multer from "multer";

import { AppError } from "../utils/appError.js";
import { errorResponse } from "../utils/apiResponse.js";

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  console.error(err);

  /**
   * Custom App Error
   */
  if (err instanceof AppError) {
    return res
      .status(err.statusCode)
      .json(errorResponse(err.message, err.errorCode, err.statusCode));
  }

  /**
   * Multer file size error
   */
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res
      .status(400)
      .json(errorResponse("Maximum file size is 1 MB.", "FILE_TOO_LARGE", 400));
  }

  /**
   * Multer field count error
   */
  if (
    err instanceof multer.MulterError &&
    err.code === "LIMIT_UNEXPECTED_FILE"
  ) {
    return res
      .status(400)
      .json(
        errorResponse("Unexpected file uploaded.", "INVALID_DOCUMENT", 400),
      );
  }

  /**
   * Fallback
   */
  return res
    .status(500)
    .json(errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500));
};
