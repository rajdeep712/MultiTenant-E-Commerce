import { Request, Response } from "express";

import {
  createCheckout,
  getCheckoutSummary,
  verifyCheckout,
} from "../services/checkout.service.js";
import { AppError } from "../utils/appError.js";
import { successResponse } from "../utils/apiResponse.js";

const requireUser = (req: Request): string => {
  if (!req.user?.userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }
  return req.user.userId;
};

const firstString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

export const createCheckoutController = async (
  req: Request,
  res: Response,
) => {
  const userId = requireUser(req);
  const addressId = firstString(req.body?.addressId);
  const storeSlug = firstString(req.body?.storeSlug);
  const idempotencyKey = firstString(req.header("idempotency-key"));

  if (!addressId) {
    throw new AppError(
      "Select a delivery address.",
      "ADDRESS_REQUIRED",
      400,
    );
  }

  if (
    idempotencyKey &&
    !/^[A-Za-z0-9_-]{8,100}$/.test(idempotencyKey)
  ) {
    throw new AppError(
      "Invalid idempotency key.",
      "INVALID_IDEMPOTENCY_KEY",
      400,
    );
  }

  const data = await createCheckout({
    userId,
    addressId,
    idempotencyKey,
    storeSlug,
  });
  return res
    .status(201)
    .json(successResponse("Checkout created.", data));
};

export const verifyCheckoutController = async (
  req: Request,
  res: Response,
) => {
  const userId = requireUser(req);
  const key =
    firstString(req.query.checkoutId) ||
    firstString(req.query.checkout_id) ||
    firstString(req.query.orderId) ||
    firstString(req.query.order_id) ||
    firstString(req.params.checkoutId);

  if (!key) {
    throw new AppError(
      "Checkout reference is required.",
      "CHECKOUT_REFERENCE_REQUIRED",
      400,
    );
  }

  const data = await verifyCheckout(userId, key);
  return res.status(200).json(successResponse("Checkout verified.", data));
};

export const getCheckoutController = async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const key = firstString(req.params.checkoutId);

  if (!key) {
    throw new AppError(
      "Checkout reference is required.",
      "CHECKOUT_REFERENCE_REQUIRED",
      400,
    );
  }

  const data = await getCheckoutSummary(userId, key);
  return res.status(200).json(successResponse("Checkout fetched.", data));
};
