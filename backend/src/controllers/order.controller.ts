import { Request, Response } from "express";

import {
  getBuyerOrderDetail,
  getBuyerOrders,
  requestBuyerCancel,
  requestBuyerItemReturn,
  requestBuyerReturn,
} from "../services/buyerOrder.service.js";
import { AppError } from "../utils/appError.js";
import { successResponse } from "../utils/apiResponse.js";

export const getBuyerOrdersController = async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 30);
  const storeId =
    typeof req.query.storeId === "string" && req.query.storeId.trim()
      ? req.query.storeId.trim()
      : undefined;

  const data = await getBuyerOrders(userId, { page, limit, storeId });
  return res.status(200).json(successResponse("Orders fetched.", data));
};

export const getBuyerOrderDetailController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }

  const orderNumber = String(req.params.orderNumber);
  const storeId =
    typeof req.query.storeId === "string" && req.query.storeId.trim()
      ? req.query.storeId.trim()
      : undefined;
  const data = await getBuyerOrderDetail(userId, orderNumber, storeId);
  return res.status(200).json(successResponse("Order fetched.", data));
};

export const requestBuyerCancelController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }

  const orderNumber = String(req.params.orderNumber);
  const reason =
    typeof req.body?.reason === "string"
      ? req.body.reason.trim().slice(0, 500)
      : undefined;

  const data = await requestBuyerCancel(userId, orderNumber, reason);
  return res
    .status(200)
    .json(successResponse("Order cancelled. Refund started.", data));
};

export const requestBuyerReturnController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }

  const orderNumber = String(req.params.orderNumber);

  const data = await requestBuyerReturn(userId, orderNumber, {
    reasonCode: req.body?.reasonCode,
    notes: req.body?.notes,
    reason:
      typeof req.body?.reason === "string" ? req.body.reason : undefined,
  });
  return res
    .status(200)
    .json(successResponse("Return requested. Refund started.", data));
};

export const requestBuyerItemReturnController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }

  const orderNumber = String(req.params.orderNumber);
  const itemId = String(req.params.itemId);

  const data = await requestBuyerItemReturn(userId, orderNumber, itemId, {
    reasonCode: req.body?.reasonCode,
    notes: req.body?.notes,
    reason:
      typeof req.body?.reason === "string" ? req.body.reason : undefined,
  });
  return res
    .status(200)
    .json(successResponse("Return requested. Refund started.", data));
};
