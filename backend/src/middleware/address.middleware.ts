import { NextFunction, Request, Response } from "express";

import { errorResponse } from "../utils/apiResponse.js";
import {
  createAddressSchema,
  updateAddressSchema,
} from "../utils/addressSchema.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";

export const validateCreateAddress = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const result = createAddressSchema.safeParse(req.body);

  if (!result.success) {
    return res
      .status(400)
      .json(
        errorResponse(
          "Please check the address details.",
          "VALIDATION_ERROR",
          400,
          formatZodErrors(result.error),
        ),
      );
  }

  req.body = result.data;
  next();
};

export const validateUpdateAddress = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const result = updateAddressSchema.safeParse(req.body);

  if (!result.success) {
    return res
      .status(400)
      .json(
        errorResponse(
          "Please check the address details.",
          "VALIDATION_ERROR",
          400,
          formatZodErrors(result.error),
        ),
      );
  }

  req.body = result.data;
  next();
};
