import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
import { productUpload } from "../configs/multerProduct.js";
import { createProductController } from "../controllers/product.controller.js";

const productRouter = Router();

// Create a new product.
// The guard goes on the route only. A router-level `use` would also run for
// every other /api/dashboard/* request that this router does not handle.
productRouter.post(
  "/products",
  authenticate,
  dashboardGuard,
  productUpload.any(),
  createProductController,
);

export default productRouter;
