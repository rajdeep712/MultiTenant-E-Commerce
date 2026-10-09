import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
import { productUpload } from "../configs/multerProduct.js";
import { createProductController } from "../controllers/product.controller.js";

const productRouter = Router();

// All dashboard routes require authentication + store ownership
productRouter.use(authenticate, dashboardGuard);

// Create a new product
productRouter.post(
  "/products",
  productUpload.any(),
  createProductController,
);

export default productRouter;
