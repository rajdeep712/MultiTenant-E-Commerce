import { Router } from "express";

import {
  getBuyerOrderDetailController,
  getBuyerOrdersController,
  requestBuyerReturnController,
} from "../controllers/order.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const orderRouter = Router();

orderRouter.use(authenticate);
orderRouter.get("/", getBuyerOrdersController);
orderRouter.get("/:orderNumber", getBuyerOrderDetailController);
orderRouter.post("/:orderNumber/return", requestBuyerReturnController);

export default orderRouter;
