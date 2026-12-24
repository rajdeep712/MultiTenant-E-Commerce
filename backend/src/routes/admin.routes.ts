import { Router } from "express";

import { runSettlementSweepController } from "../controllers/adminSettlement.controller.js";
import {
  adminCreateSizeChartController,
  adminDeleteSizeChartController,
  adminDuplicateSizeChartController,
  adminExportSizeChartController,
  adminGetSizeChartCatalogController,
  adminGetSizeChartController,
  adminImportSizeChartController,
  adminListSizeChartsController,
  adminUpdateSizeChartController,
} from "../controllers/adminSizeChart.controller.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";

const adminRouter = Router();

adminRouter.use(authenticate, requireAdmin);
adminRouter.post("/settlements/run", runSettlementSweepController);

adminRouter.get("/size-charts", adminListSizeChartsController);
adminRouter.get("/size-charts/catalog", adminGetSizeChartCatalogController);
adminRouter.post("/size-charts", adminCreateSizeChartController);
adminRouter.post("/size-charts/import", adminImportSizeChartController);
adminRouter.get("/size-charts/:id/export", adminExportSizeChartController);
adminRouter.post("/size-charts/:id/duplicate", adminDuplicateSizeChartController);
adminRouter.get("/size-charts/:id", adminGetSizeChartController);
adminRouter.patch("/size-charts/:id", adminUpdateSizeChartController);
adminRouter.delete("/size-charts/:id", adminDeleteSizeChartController);

export default adminRouter;
