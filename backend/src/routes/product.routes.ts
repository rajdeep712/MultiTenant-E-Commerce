import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
import { invalidateDashboardAnalyticsOnWrite } from "../lib/dashboard-response-cache.js";
import { productUpload } from "../configs/multerProduct.js";
import { bulkImportUpload } from "../configs/multerBulkImport.js";
import {
  getDiscountsController,
  updateVariantDiscountController,
} from "../controllers/discount.controller.js";
import {
  archiveProductsController,
  createProductController,
  deleteProductsController,
  exportProductsController,
  getGroupDetailController,
  getProductOptionsController,
  getProductsController,
  getVariantDetailController,
  updateProductsCategoryController,
  updateProductsStatusController,
  updateVariantController,
} from "../controllers/product.controller.js";
import {
  getBrandsController,
  getCategoriesController,
  getInventoryController,
  updateInventoryController,
} from "../controllers/catalog.controller.js";
import {
  getBulkImportController,
  listBulkImportsController,
  uploadBulkImportController,
} from "../controllers/productImport.controller.js";

const productRouter = Router();

// The guard goes on each route only. A router-level `use` would also run for
// every other /api/dashboard/* request that this router does not handle.
productRouter.get(
  "/discounts",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getDiscountsController,
);
productRouter.patch(
  "/discounts/variants/:variantId",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  updateVariantDiscountController,
);

productRouter.get("/products", authenticate, dashboardGuard, invalidateDashboardAnalyticsOnWrite, getProductsController);
productRouter.get(
  "/products/options",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getProductOptionsController,
);

productRouter.get(
  "/products/groups/:id",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getGroupDetailController,
);

productRouter.get(
  "/products/variants/:id",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getVariantDetailController,
);

productRouter.patch(
  "/products/variants/:id",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  productUpload.any(),
  updateVariantController,
);

productRouter.get("/categories", authenticate, dashboardGuard, invalidateDashboardAnalyticsOnWrite, getCategoriesController);
productRouter.get("/brands", authenticate, dashboardGuard, invalidateDashboardAnalyticsOnWrite, getBrandsController);
productRouter.get("/inventory", authenticate, dashboardGuard, invalidateDashboardAnalyticsOnWrite, getInventoryController);
productRouter.patch(
  "/inventory/:id",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  updateInventoryController,
);

// Export runs before the bulk-import routes so "export" is never read as an id.
productRouter.get(
  "/products/export",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  exportProductsController,
);

productRouter.get(
  "/products/bulk-import",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  listBulkImportsController,
);

productRouter.get(
  "/products/bulk-import/:id",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getBulkImportController,
);

productRouter.post(
  "/products/bulk-import",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  bulkImportUpload.fields([
    { name: "csv", maxCount: 1 },
    { name: "imagesZip", maxCount: 1 },
  ]),
  uploadBulkImportController,
);
productRouter.patch(
  "/products/bulk/archive",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  archiveProductsController,
);
productRouter.patch(
  "/products/bulk/status",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  updateProductsStatusController,
);
productRouter.patch(
  "/products/bulk/category",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  updateProductsCategoryController,
);
productRouter.delete(
  "/products/bulk",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  deleteProductsController,
);

// Create a new product.
productRouter.post(
  "/products",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  productUpload.any(),
  createProductController,
);

export default productRouter;
