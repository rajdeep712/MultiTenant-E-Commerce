import { Router } from "express";

import {
  registerController,
  loginController,
  refreshController,
  logoutController,
  verifyEmailOTPController,
  resendEmailOTPController,
  revokeAllSessionsController,
  forgotPasswordController,
  resetPasswordController,
} from "../controllers/auth.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

const authRouter = Router();

authRouter.post("/register", registerController);

authRouter.post("/verify-email", verifyEmailOTPController);

authRouter.post("/resend-otp", resendEmailOTPController);

authRouter.post("/login", loginController);

authRouter.post("/refresh", refreshController);

authRouter.post("/logout", logoutController);

authRouter.post("/revoke-all-sessions", authenticate, revokeAllSessionsController);

authRouter.post("/forgot-password", forgotPasswordController);

authRouter.post("/reset-password", resetPasswordController);

export default authRouter;