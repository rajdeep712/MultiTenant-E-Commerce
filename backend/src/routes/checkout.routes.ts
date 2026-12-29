import { Router } from "express";

import {
  cancelCheckoutPaymentController,
  createCheckoutController,
  getCheckoutController,
  getCheckoutCouponsController,
  getCheckoutShippingController,
  verifyCheckoutController,
} from "../controllers/checkout.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const checkoutRouter = Router();

checkoutRouter.use(authenticate);

checkoutRouter.post("/", createCheckoutController);
checkoutRouter.post("/shipping", getCheckoutShippingController);
checkoutRouter.get("/coupons", getCheckoutCouponsController);
checkoutRouter.get("/verify", verifyCheckoutController);
checkoutRouter.post("/:checkoutId/cancel", cancelCheckoutPaymentController);
checkoutRouter.get("/:checkoutId", getCheckoutController);

export default checkoutRouter;
