import { Router } from "express";
import {
  getMarketplaceGroupsBatchController,
  getMarketplaceHomeController,
  getMarketplaceProductController,
  getMarketplaceProductsController,
  getMarketplaceSearchResultsController,
  getMarketplaceSearchSuggestController,
  getMarketplaceSellerStatesController,
  getMarketplaceStoreByIdController,
  getMarketplaceTopProductsController,
  getMarketplaceStoreController,
  getStorefrontProductController,
  getStorefrontProductsBatchController,
  getStorefrontProductsController,
} from "../controllers/marketplace.controller.js";
import {
  detailCacheHeaders,
  listCacheHeaders,
} from "../middleware/cacheHeaders.middleware.js";

const marketplaceRouter = Router();

marketplaceRouter.get(
  "/products",
  listCacheHeaders,
  getMarketplaceProductsController,
);
marketplaceRouter.get(
  "/product-groups/batch",
  detailCacheHeaders,
  getMarketplaceGroupsBatchController,
);
marketplaceRouter.get(
  "/products/:slug",
  detailCacheHeaders,
  getMarketplaceProductController,
);
marketplaceRouter.get(
  "/search/suggest",
  listCacheHeaders,
  getMarketplaceSearchSuggestController,
);
marketplaceRouter.get(
  "/search-results",
  listCacheHeaders,
  getMarketplaceSearchResultsController,
);
marketplaceRouter.get("/home", listCacheHeaders, getMarketplaceHomeController);
marketplaceRouter.get(
  "/home/top-products",
  listCacheHeaders,
  getMarketplaceTopProductsController,
);
marketplaceRouter.get(
  "/home/seller-states",
  listCacheHeaders,
  getMarketplaceSellerStatesController,
);
marketplaceRouter.get(
  "/stores/by-id/:storeId",
  detailCacheHeaders,
  getMarketplaceStoreByIdController,
);
marketplaceRouter.get(
  "/stores/:slug",
  detailCacheHeaders,
  getMarketplaceStoreController,
);
marketplaceRouter.get(
  "/stores/:slug/products",
  listCacheHeaders,
  getStorefrontProductsController,
);
marketplaceRouter.get(
  "/stores/:slug/products/batch",
  detailCacheHeaders,
  getStorefrontProductsBatchController,
);
marketplaceRouter.get(
  "/stores/:slug/products/:productSlug",
  detailCacheHeaders,
  getStorefrontProductController,
);

export default marketplaceRouter;
