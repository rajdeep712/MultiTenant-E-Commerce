import { Router } from "express";

import { cashfreeWebhookController } from "../controllers/webhook.controller.js";

const webhookRouter = Router();

webhookRouter.post("/cashfree", cashfreeWebhookController);

export default webhookRouter;
