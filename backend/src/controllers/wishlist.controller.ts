import { Request, Response } from "express";
import {
  addWishlistItem,
  getWishlist,
  getWishlistIds,
  removeWishlistItem,
} from "../services/wishlist.service.js";
import { successResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";

const requireUser = (req: Request): string => {
  if (!req.user?.userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }
  return req.user.userId;
};

const productGroupIdParam = (req: Request): string | undefined => {
  const raw = req.params.productGroupId;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value ? value.trim() : undefined;
};

export const getWishlistIdsController = async (req: Request, res: Response) => {
  const productGroupIds = await getWishlistIds(requireUser(req));
  return res
    .status(200)
    .json(successResponse("Wishlist ids fetched.", { productGroupIds }));
};

export const getWishlistController = async (req: Request, res: Response) => {
  const rawLimit = Array.isArray(req.query.limit)
    ? req.query.limit[0]
    : req.query.limit;
  const limit = rawLimit === undefined ? undefined : Number(rawLimit);
  const data = await getWishlist(requireUser(req), limit);
  return res.status(200).json(successResponse("Wishlist fetched.", data));
};

export const addWishlistItemController = async (req: Request, res: Response) => {
  const productGroupId = req.body?.productGroupId;

  if (typeof productGroupId !== "string" || !productGroupId.trim()) {
    throw new AppError(
      "Product group id is required.",
      "INVALID_PRODUCT_GROUP",
      400,
    );
  }

  const data = await addWishlistItem(
    requireUser(req),
    productGroupId.trim(),
  );
  return res
    .status(200)
    .json(successResponse("Item added to wishlist.", data));
};

export const removeWishlistItemController = async (
  req: Request,
  res: Response,
) => {
  const productGroupId = productGroupIdParam(req);

  if (!productGroupId) {
    throw new AppError(
      "Product group id is required.",
      "INVALID_PRODUCT_GROUP",
      400,
    );
  }

  const data = await removeWishlistItem(requireUser(req), productGroupId);
  return res
    .status(200)
    .json(successResponse("Item removed from wishlist.", data));
};
