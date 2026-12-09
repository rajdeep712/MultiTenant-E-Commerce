import { Router } from "express";

import {
  createCheckoutController,
  getCheckoutController,
  verifyCheckoutController,
} from "../controllers/checkout.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const checkoutRouter = Router();

checkoutRouter.use(authenticate);

checkoutRouter.post("/", createCheckoutController);
checkoutRouter.get("/verify", verifyCheckoutController);
checkoutRouter.get("/:checkoutId", getCheckoutController);

export default checkoutRouter;
