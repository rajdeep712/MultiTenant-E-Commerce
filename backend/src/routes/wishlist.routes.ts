import { Router } from "express";
import {
  addWishlistItemController,
  getWishlistController,
  getWishlistIdsController,
  removeWishlistItemController,
} from "../controllers/wishlist.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const wishlistRouter = Router();

wishlistRouter.use(authenticate);

wishlistRouter.get("/ids", getWishlistIdsController);
wishlistRouter.get("/", getWishlistController);
wishlistRouter.post("/items", addWishlistItemController);
wishlistRouter.delete("/items/:productGroupId", removeWishlistItemController);

export default wishlistRouter;
