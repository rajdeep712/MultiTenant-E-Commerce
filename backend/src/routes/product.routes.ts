import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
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
  dashboardGuard,
  getDiscountsController,
);
productRouter.patch(
  "/discounts/variants/:variantId",
  authenticate,
  dashboardGuard,
  updateVariantDiscountController,
);

productRouter.get("/products", authenticate, dashboardGuard, getProductsController);
productRouter.get(
  "/products/options",
  authenticate,
  dashboardGuard,
  getProductOptionsController,
);

productRouter.get(
  "/products/groups/:id",
  authenticate,
  dashboardGuard,
  getGroupDetailController,
);

productRouter.get(
  "/products/variants/:id",
  authenticate,
  dashboardGuard,
  getVariantDetailController,
);

productRouter.patch(
  "/products/variants/:id",
  authenticate,
  dashboardGuard,
  productUpload.any(),
  updateVariantController,
);

productRouter.get("/categories", authenticate, dashboardGuard, getCategoriesController);
productRouter.get("/brands", authenticate, dashboardGuard, getBrandsController);
productRouter.get("/inventory", authenticate, dashboardGuard, getInventoryController);
productRouter.patch(
  "/inventory/:id",
  authenticate,
  dashboardGuard,
  updateInventoryController,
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
