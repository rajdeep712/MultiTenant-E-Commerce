import { Router } from "express";
import { createAnalyticsEventsController } from "../controllers/analytics.controller.js";

const analyticsRouter = Router();

analyticsRouter.post("/events", createAnalyticsEventsController);

export default analyticsRouter;
