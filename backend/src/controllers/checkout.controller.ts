import { Request, Response } from "express";

import {
  cancelCheckoutPayment,
  createCheckout,
  getCheckoutCoupons,
  getCheckoutShipping,
  getCheckoutSummary,
  verifyCheckout,
  type CheckoutCouponSelection,
  type CheckoutShippingSelection,
} from "../services/checkout.service.js";
import { z } from "zod";
import { AppError } from "../utils/appError.js";
import { successResponse } from "../utils/apiResponse.js";

const requireUser = (req: Request): string => {
  if (!req.user?.userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }
  return req.user.userId;
};

export const cancelCheckoutPaymentController = async (req: Request, res: Response) => {
  const checkoutId = firstString(req.params.checkoutId);
  if (!checkoutId) throw new AppError("Checkout reference is required.", "CHECKOUT_NOT_FOUND", 404);
  const data = await cancelCheckoutPayment(requireUser(req), checkoutId);
  return res.status(200).json(successResponse("Checkout payment status updated.", data));
};

const firstString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const shippingSelectionsSchema = z.array(z.object({
  storeId: z.string().trim().min(1),
  service: z.enum(["standard", "express"]),
  expectedAmountPaise: z.number().int().nonnegative(),
})).refine((items) => new Set(items.map(({ storeId }) => storeId)).size === items.length);

function parseShippingSelections(value: unknown): CheckoutShippingSelection[] | undefined {
  if (value === undefined) return undefined;
  const result = shippingSelectionsSchema.safeParse(value);
  if (!result.success) throw new AppError("Choose one valid delivery option per store.", "INVALID_SHIPPING_SELECTION", 400);
  return result.data;
}

const parseCoupons = (value: unknown): CheckoutCouponSelection[] => {
  if (value == null) return [];
  if (!Array.isArray(value)) {
    throw new AppError("Coupons must be a list.", "INVALID_COUPONS", 400);
  }

  const selections: CheckoutCouponSelection[] = [];
  const seenStores = new Set<string>();

  for (const entry of value) {
    if (!entry || typeof entry !== "object") {
      throw new AppError(
        "Each coupon must include a store and code.",
        "INVALID_COUPONS",
        400,
      );
    }

    const storeId = firstString((entry as { storeId?: unknown }).storeId);
    const rawCode = firstString((entry as { code?: unknown }).code);
    const code = rawCode?.toUpperCase();

    if (!storeId || !code || !/^[A-Z0-9][A-Z0-9_-]{1,29}$/.test(code)) {
      throw new AppError(
        "Each coupon must include a valid store and code.",
        "INVALID_COUPONS",
        400,
      );
    }

    if (seenStores.has(storeId)) {
      throw new AppError(
        "Only one coupon can be applied per store.",
        "DUPLICATE_STORE_COUPON",
        400,
      );
    }

    seenStores.add(storeId);
    selections.push({ storeId, code });
  }

  return selections;
};

export const createCheckoutController = async (
  req: Request,
  res: Response,
) => {
  const userId = requireUser(req);
  const addressId = firstString(req.body?.addressId);
  const storeId = firstString(req.body?.storeId);
  const idempotencyKey = firstString(req.header("idempotency-key"));
  const coupons = parseCoupons(req.body?.coupons);
  const shippingSelections = parseShippingSelections(req.body?.shippingSelections);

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
    storeId,
    coupons,
    shippingSelections,
  });
  return res
    .status(201)
    .json(successResponse("Checkout created.", data));
};

export const getCheckoutShippingController = async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const addressId = firstString(req.body?.addressId);
  if (!addressId) throw new AppError("Select a delivery address.", "ADDRESS_REQUIRED", 400);
  const stores = await getCheckoutShipping(userId, addressId, firstString(req.body?.storeId));
  return res.status(200).json(successResponse("Delivery options fetched.", { stores }));
};

export const getCheckoutCouponsController = async (
  req: Request,
  res: Response,
) => {
  const userId = requireUser(req);
  const storeId = firstString(req.query.storeId);
  const coupons = await getCheckoutCoupons(userId, storeId);
  return res
    .status(200)
    .json(successResponse("Checkout coupons fetched.", { coupons }));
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
