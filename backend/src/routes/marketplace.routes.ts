import { Router } from "express";
import {
  getMarketplaceHomeController,
  getMarketplaceProductController,
  getMarketplaceProductsController,
  getMarketplaceSearchController,
} from "../controllers/marketplace.controller.js";

const marketplaceRouter = Router();

// Public routes — no authentication required.
marketplaceRouter.get("/products", getMarketplaceProductsController);
marketplaceRouter.get("/products/:slug", getMarketplaceProductController);
marketplaceRouter.get("/search", getMarketplaceSearchController);
marketplaceRouter.get("/home", getMarketplaceHomeController);

export default marketplaceRouter;
