import { Router } from "express";

import { runSettlementSweepController } from "../controllers/adminSettlement.controller.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";

const adminRouter = Router();

adminRouter.use(authenticate, requireAdmin);
adminRouter.post("/settlements/run", runSettlementSweepController);

export default adminRouter;
