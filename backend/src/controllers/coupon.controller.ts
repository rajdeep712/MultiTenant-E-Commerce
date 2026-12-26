import { Request, Response } from "express";
import {
  createCoupon,
  deleteCoupon,
  getCouponStats,
  getCoupons,
  searchCouponCategories,
  searchCouponVariants,
  setCouponStatus,
  updateCoupon,
  type CouponStatusFilter,
} from "../services/coupon.service.js";
import {
  createCouponSchema,
  updateCouponSchema,
  updateCouponStatusSchema,
} from "../utils/couponSchema.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";

const STATUSES: CouponStatusFilter[] = [
  "ALL",
  "ACTIVE",
  "SCHEDULED",
  "EXPIRED",
  "INACTIVE",
];

const noStore = (res: Response) =>
  res
    .status(403)
    .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));

const readText = (value: unknown, max = 120) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const validationError = (
  res: Response,
  errors: ReturnType<typeof formatZodErrors>,
) =>
  res
    .status(400)
    .json(errorResponse("Validation failed.", "VALIDATION_ERROR", 400, { errors }));

export const getCouponsController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const statusValue = readText(req.query.status).toUpperCase() as CouponStatusFilter;
  const status = STATUSES.includes(statusValue) ? statusValue : "ALL";

  const data = await getCoupons(store.id, {
    page,
    limit,
    search: readText(req.query.search) || undefined,
    status,
  });

  return res.status(200).json(successResponse("Coupons fetched.", data));
};

export const createCouponController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = createCouponSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }

  const data = await createCoupon(store.id, parsed.data);
  return res.status(201).json(successResponse("Coupon created.", data));
};

export const updateCouponController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = updateCouponSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }

  const data = await updateCoupon(
    store.id,
    String(req.params.couponId),
    parsed.data,
  );
  return res.status(200).json(successResponse("Coupon updated.", data));
};

export const updateCouponStatusController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = updateCouponStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }

  const data = await setCouponStatus(
    store.id,
    String(req.params.couponId),
    parsed.data.isActive,
  );
  return res.status(200).json(successResponse("Coupon status updated.", data));
};

export const deleteCouponController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await deleteCoupon(store.id, String(req.params.couponId));
  return res.status(200).json(successResponse("Coupon deleted.", data));
};

export const getCouponStatsController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const pageParam = (value: unknown) =>
    Math.max(Math.trunc(Number(value)) || 1, 1);
  const data = await getCouponStats(store.id, String(req.params.couponId), {
    productPage: pageParam(req.query.productPage),
    orderPage: pageParam(req.query.orderPage),
    limit: Math.min(Math.max(Number(req.query.limit) || 5, 1), 20),
  });
  return res.status(200).json(successResponse("Coupon stats fetched.", data));
};

export const getCouponCategoriesController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await searchCouponCategories(
    store.id,
    readText(req.query.search, 80) || undefined,
  );
  return res.status(200).json(successResponse("Categories fetched.", data));
};

export const getCouponVariantsController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await searchCouponVariants(
    store.id,
    readText(req.query.search, 80) || undefined,
  );
  return res.status(200).json(successResponse("Variants fetched.", data));
};
