import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
import { invalidateDashboardAnalyticsOnWrite } from "../lib/dashboard-response-cache.js";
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
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getSizeChartCatalogController,
);
sizeChartRouter.get(
  "/context",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getSizeChartContextController,
);
sizeChartRouter.get(
  "/",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  listSizeChartsController,
);
sizeChartRouter.post(
  "/",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  createSizeChartController,
);
sizeChartRouter.post(
  "/import",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  importSizeChartController,
);
sizeChartRouter.get(
  "/:id/export",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  exportSizeChartController,
);
sizeChartRouter.post(
  "/:id/duplicate",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  duplicateSizeChartController,
);
sizeChartRouter.get(
  "/:id",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getSizeChartController,
);
sizeChartRouter.patch(
  "/:id",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  updateSizeChartController,
);
sizeChartRouter.delete(
  "/:id",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  deleteSizeChartController,
);

export default sizeChartRouter;
