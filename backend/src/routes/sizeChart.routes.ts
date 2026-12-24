import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
import {
  createSizeChartController,
  deleteSizeChartController,
  duplicateSizeChartController,
  exportSizeChartController,
  getSizeChartCatalogController,
  getSizeChartContextController,
  getSizeChartController,
  importSizeChartController,
  listSizeChartsController,
  updateSizeChartController,
} from "../controllers/sizeChart.controller.js";

const sizeChartRouter = Router();

sizeChartRouter.get(
  "/catalog",
  authenticate,
  dashboardGuard,
  getSizeChartCatalogController,
);
sizeChartRouter.get(
  "/context",
  authenticate,
  dashboardGuard,
  getSizeChartContextController,
);
sizeChartRouter.get(
  "/",
  authenticate,
  dashboardGuard,
  listSizeChartsController,
);
sizeChartRouter.post(
  "/",
  authenticate,
  dashboardGuard,
  createSizeChartController,
);
sizeChartRouter.post(
  "/import",
  authenticate,
  dashboardGuard,
  importSizeChartController,
);
sizeChartRouter.get(
  "/:id/export",
  authenticate,
  dashboardGuard,
  exportSizeChartController,
);
sizeChartRouter.post(
  "/:id/duplicate",
  authenticate,
  dashboardGuard,
  duplicateSizeChartController,
);
sizeChartRouter.get(
  "/:id",
  authenticate,
  dashboardGuard,
  getSizeChartController,
);
sizeChartRouter.patch(
  "/:id",
  authenticate,
  dashboardGuard,
  updateSizeChartController,
);
sizeChartRouter.delete(
  "/:id",
  authenticate,
  dashboardGuard,
  deleteSizeChartController,
);

export default sizeChartRouter;
