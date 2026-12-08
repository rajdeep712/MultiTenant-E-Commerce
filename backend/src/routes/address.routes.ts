import { Router } from "express";

import {
  createAddressController,
  deleteAddressController,
  getAddressesController,
  setDefaultAddressController,
  updateAddressController,
} from "../controllers/address.controller.js";
import {
  validateCreateAddress,
  validateUpdateAddress,
} from "../middleware/address.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";

const addressRouter = Router();

addressRouter.use(authenticate);

addressRouter.get("/", getAddressesController);
addressRouter.post("/", validateCreateAddress, createAddressController);
addressRouter.patch(
  "/:addressId/default",
  setDefaultAddressController,
);
addressRouter.patch(
  "/:addressId",
  validateUpdateAddress,
  updateAddressController,
);
addressRouter.delete("/:addressId", deleteAddressController);

export default addressRouter;
