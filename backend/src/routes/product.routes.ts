import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
import { productUpload } from "../configs/multerProduct.js";
import { bulkImportUpload } from "../configs/multerBulkImport.js";
import {
  archiveProductsController,
  createProductController,
  deleteProductsController,
  exportProductsController,
  getProductOptionsController,
  getProductsController,
  updateProductsCategoryController,
  updateProductsStatusController,
} from "../controllers/product.controller.js";
import {
  getBulkImportController,
  listBulkImportsController,
  uploadBulkImportController,
} from "../controllers/productImport.controller.js";

const productRouter = Router();

// The guard goes on each route only. A router-level `use` would also run for
// every other /api/dashboard/* request that this router does not handle.
productRouter.get("/products", authenticate, dashboardGuard, getProductsController);
productRouter.get(
  "/products/options",
  authenticate,
  dashboardGuard,
  getProductOptionsController,
);

// Export runs before the bulk-import routes so "export" is never read as an id.
productRouter.get(
  "/products/export",
  authenticate,
  dashboardGuard,
  exportProductsController,
);

productRouter.get(
  "/products/bulk-import",
  authenticate,
  dashboardGuard,
  listBulkImportsController,
);

productRouter.get(
  "/products/bulk-import/:id",
  authenticate,
  dashboardGuard,
  getBulkImportController,
);

productRouter.post(
  "/products/bulk-import",
  authenticate,
  dashboardGuard,
  bulkImportUpload.fields([
    { name: "csv", maxCount: 1 },
    { name: "imagesZip", maxCount: 1 },
  ]),
  uploadBulkImportController,
);
productRouter.patch(
  "/products/bulk/archive",
  authenticate,
  dashboardGuard,
  archiveProductsController,
);
productRouter.patch(
  "/products/bulk/status",
  authenticate,
  dashboardGuard,
  updateProductsStatusController,
);
productRouter.patch(
  "/products/bulk/category",
  authenticate,
  dashboardGuard,
  updateProductsCategoryController,
);
productRouter.delete(
  "/products/bulk",
  authenticate,
  dashboardGuard,
  deleteProductsController,
);

// Create a new product.
productRouter.post(
  "/products",
  authenticate,
  dashboardGuard,
  productUpload.any(),
  createProductController,
);

export default productRouter;
