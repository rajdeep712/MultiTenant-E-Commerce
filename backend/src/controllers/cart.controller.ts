import { Request, Response } from "express";
import {
  addItem,
  clearCart,
  getCart,
  mergeCart,
  removeItem,
  updateQuantity,
  type MergeCartItem,
} from "../services/cart.service.js";
import { successResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";

const requireUser = (req: Request): string => {
  if (!req.user?.userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }
  return req.user.userId;
};

const variantParam = (req: Request): string | undefined => {
  const raw = req.params.variantId;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value ? value : undefined;
};

const sizeLabelInput = (value: unknown): string | undefined =>
  typeof value === "string" ? value.trim() : undefined;

const sizeLabelQuery = (req: Request): string | undefined =>
  sizeLabelInput(req.query.sizeLabel);

export const getCartController = async (req: Request, res: Response) => {
  const data = await getCart(requireUser(req));
  return res.status(200).json(successResponse("Cart fetched.", data));
};

export const addItemController = async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const variantId = req.body?.variantId;

  if (typeof variantId !== "string" || !variantId.trim()) {
    throw new AppError("Variant id is required.", "INVALID_VARIANT", 400);
  }

  const data = await addItem(
    userId,
    variantId.trim(),
    req.body?.quantity,
    sizeLabelInput(req.body?.sizeLabel),
  );
  return res.status(200).json(successResponse("Item added to cart.", data));
};

export const updateQuantityController = async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const variantId = variantParam(req);

  if (!variantId) {
    throw new AppError("Variant id is required.", "INVALID_VARIANT", 400);
  }

  const data = await updateQuantity(
    userId,
    variantId,
    req.body?.quantity,
    sizeLabelQuery(req),
  );
  return res.status(200).json(successResponse("Cart updated.", data));
};

export const removeItemController = async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const variantId = variantParam(req);

  if (!variantId) {
    throw new AppError("Variant id is required.", "INVALID_VARIANT", 400);
  }

  const data = await removeItem(userId, variantId, sizeLabelQuery(req));
  return res.status(200).json(successResponse("Item removed from cart.", data));
};

export const clearCartController = async (req: Request, res: Response) => {
  const data = await clearCart(requireUser(req));
  return res.status(200).json(successResponse("Cart cleared.", data));
};

export const mergeCartController = async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const raw = req.body?.items;

  if (!Array.isArray(raw)) {
    throw new AppError("Items array is required.", "INVALID_ITEMS", 400);
  }

  const items: MergeCartItem[] = raw
    .filter(
      (entry): entry is MergeCartItem =>
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.variantId === "string" &&
        entry.variantId.trim() !== "",
    )
    .map((entry) => ({
      variantId: entry.variantId.trim(),
      sizeLabel: sizeLabelInput(entry.sizeLabel),
      quantity: entry.quantity,
    }));

  const data = await mergeCart(userId, items);
  return res.status(200).json(successResponse("Cart merged.", data));
};