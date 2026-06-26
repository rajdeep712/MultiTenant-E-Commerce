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
  googleAuthUrlController,
  googleCallbackController,
  mergeGoogleAccountController,
  meController,
} from "../controllers/auth.controller.js";

import { authenticate, loginFormValidate, resetPassValidate, signupFormValidate } from "../middleware/auth.middleware.js";

const authRouter = Router();

authRouter.post("/register", signupFormValidate, registerController);

authRouter.post("/verify-email", verifyEmailOTPController);

authRouter.post("/resend-otp", resendEmailOTPController);

authRouter.post("/login", loginFormValidate, loginController);

authRouter.post("/refresh", refreshController);

authRouter.post("/logout", logoutController);

authRouter.post(
  "/revoke-all-sessions",
  authenticate,
  revokeAllSessionsController,
);

authRouter.get("/me", authenticate, meController);

authRouter.post("/forgot-password", forgotPasswordController);

authRouter.post("/reset-password", resetPassValidate, resetPasswordController);

authRouter.get("/google", googleAuthUrlController);

authRouter.get("/google/callback", googleCallbackController);

authRouter.post("/google/merge", mergeGoogleAccountController);

export default authRouter;
