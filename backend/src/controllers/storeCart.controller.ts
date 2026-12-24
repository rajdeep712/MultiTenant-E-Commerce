import { Request, Response } from "express";

import {
  addStoreCartItem,
  clearStoreCart,
  getStoreCart,
  removeStoreCartItem,
  updateStoreCartItem,
} from "../services/storeCart.service.js";
import { AppError } from "../utils/appError.js";
import { successResponse } from "../utils/apiResponse.js";

const requireUser = (req: Request): string => {
  if (!req.user?.userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }
  return req.user.userId;
};

const requireParam = (req: Request, key: string): string => {
  const raw = req.params[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value?.trim()) {
    throw new AppError(`${key} is required.`, "INVALID_PARAM", 400);
  }
  return value.trim();
};

const requireVariantId = (req: Request): string => {
  const raw = req.body?.variantId;
  if (typeof raw !== "string" || !raw.trim()) {
    throw new AppError("Variant id is required.", "INVALID_VARIANT", 400);
  }
  return raw.trim();
};

const sizeLabelInput = (value: unknown): string | undefined =>
  typeof value === "string" ? value.trim() : undefined;

const sizeLabelQuery = (req: Request): string | undefined =>
  sizeLabelInput(req.query.sizeLabel);

export const getStoreCartController = async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const storeId = requireParam(req, "storeId");
  const data = await getStoreCart(userId, storeId);
  return res.status(200).json(successResponse("Store cart fetched.", data));
};

export const addStoreCartItemController = async (
  req: Request,
  res: Response,
) => {
  const userId = requireUser(req);
  const storeId = requireParam(req, "storeId");
  const variantId = requireVariantId(req);
  const data = await addStoreCartItem(
    userId,
    storeId,
    variantId,
    req.body?.quantity,
    sizeLabelInput(req.body?.sizeLabel),
  );
  return res
    .status(200)
    .json(successResponse("Item added to store cart.", data));
};

export const updateStoreCartItemController = async (
  req: Request,
  res: Response,
) => {
  const userId = requireUser(req);
  const storeId = requireParam(req, "storeId");
  const variantId = requireParam(req, "variantId");
  const data = await updateStoreCartItem(
    userId,
    storeId,
    variantId,
    req.body?.quantity,
    sizeLabelQuery(req),
  );
  return res.status(200).json(successResponse("Store cart updated.", data));
};

export const removeStoreCartItemController = async (
  req: Request,
  res: Response,
) => {
  const userId = requireUser(req);
  const storeId = requireParam(req, "storeId");
  const variantId = requireParam(req, "variantId");
  const data = await removeStoreCartItem(
    userId,
    storeId,
    variantId,
    sizeLabelQuery(req),
  );
  return res
    .status(200)
    .json(successResponse("Item removed from store cart.", data));
};

export const clearStoreCartController = async (
  req: Request,
  res: Response,
) => {
  const userId = requireUser(req);
  const storeId = requireParam(req, "storeId");
  const data = await clearStoreCart(userId, storeId);
  return res.status(200).json(successResponse("Store cart cleared.", data));
};
