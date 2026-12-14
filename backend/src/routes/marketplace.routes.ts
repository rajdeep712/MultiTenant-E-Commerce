import { Router } from "express";
import {
  getMarketplaceHomeController,
  getMarketplaceProductController,
  getMarketplaceProductsController,
  getMarketplaceSearchController,
  getMarketplaceStoreByIdController,
  getMarketplaceStoreController,
  getStorefrontProductController,
  getStorefrontProductsController,
} from "../controllers/marketplace.controller.js";

const marketplaceRouter = Router();

// Public routes — no authentication required.
marketplaceRouter.get("/products", getMarketplaceProductsController);
marketplaceRouter.get("/products/:slug", getMarketplaceProductController);
marketplaceRouter.get("/search", getMarketplaceSearchController);
marketplaceRouter.get("/home", getMarketplaceHomeController);
marketplaceRouter.get(
  "/stores/by-id/:storeId",
  getMarketplaceStoreByIdController,
);
marketplaceRouter.get("/stores/:slug", getMarketplaceStoreController);
marketplaceRouter.get("/stores/:slug/products", getStorefrontProductsController);
marketplaceRouter.get(
  "/stores/:slug/products/:productSlug",
  getStorefrontProductController,
);

export default marketplaceRouter;
