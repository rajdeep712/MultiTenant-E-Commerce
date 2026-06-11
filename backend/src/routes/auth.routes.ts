import { Router } from "express";

import {
  registerController,
  loginController,
  refreshController,
  logoutController,
  verifyEmailOTPController,
  resendEmailOTPController,
} from "../controllers/auth.controller.js";

const router = Router();

router.post(
  "/register",
  registerController
);

router.post(
  "/verify-email",
  verifyEmailOTPController
);

router.post(
  "/resend-otp",
  resendEmailOTPController
);

router.post(
  "/login",
  loginController
);

router.post(
  "/refresh",
  refreshController
);

router.post(
  "/logout",
  logoutController
);

export default router;