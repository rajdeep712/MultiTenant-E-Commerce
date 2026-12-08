import { Router } from "express";

import {
  locationAutocompleteController,
  locationReverseController,
} from "../controllers/location.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const locationRouter = Router();

locationRouter.use(authenticate);

locationRouter.get("/autocomplete", locationAutocompleteController);
locationRouter.get("/reverse", locationReverseController);

export default locationRouter;
