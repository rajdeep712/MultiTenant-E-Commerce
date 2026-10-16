import { Router } from "express";
import {
  addItemController,
  clearCartController,
  getCartController,
  mergeCartController,
  removeItemController,
  updateQuantityController,
} from "../controllers/cart.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const cartRouter = Router();

// All cart routes require a signed-in user.
cartRouter.use(authenticate);

cartRouter.get("/", getCartController);
cartRouter.post("/items", addItemController);
cartRouter.patch("/items/:variantId", updateQuantityController);
cartRouter.delete("/items/:variantId", removeItemController);
cartRouter.delete("/", clearCartController);
cartRouter.post("/merge", mergeCartController);

export default cartRouter;