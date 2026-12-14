import { Router } from "express";

import {
  addStoreCartItemController,
  clearStoreCartController,
  getStoreCartController,
  removeStoreCartItemController,
  updateStoreCartItemController,
} from "../controllers/storeCart.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const storeCartRouter = Router();

storeCartRouter.use(authenticate);

storeCartRouter.get("/:storeId", getStoreCartController);
storeCartRouter.post("/:storeId/items", addStoreCartItemController);
storeCartRouter.patch(
  "/:storeId/items/:variantId",
  updateStoreCartItemController,
);
storeCartRouter.delete(
  "/:storeId/items/:variantId",
  removeStoreCartItemController,
);
storeCartRouter.delete("/:storeId", clearStoreCartController);

export default storeCartRouter;
