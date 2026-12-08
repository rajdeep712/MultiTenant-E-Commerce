import { Router } from "express";
import {
  sellerStatusController,
  sellerAccountSetupController,
  sellerBusinessInfoController,
  sellerDocumentUploadController,
  sellerPreviousSubmissionDetailsController,
  sellerVendorRetryController,
} from "../controllers/seller.controller.js";
import {
  getCategoriesController,
  proceedToStoreSetupController,
  generateLogosController,
  setupStoreController,
  saveCustomizationController,
} from "../controllers/storeSetup.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireOnboardingStep } from "../middleware/sellerOnboarding.middleware.js";
import {
  sellerAccountSetupValidate,
  sellerBusinessInfoValidate,
  sellerDocumentValidate,
} from "../middleware/sellerForm.middleware.js";
import { upload } from "../configs/multer.js";

const sellerRouter = Router();

// All routes require authentication (user must be logged in)
sellerRouter.use(authenticate);


// Get previous submission detail
sellerRouter.get("/previous-submission-details/:submissionNumber", sellerPreviousSubmissionDetailsController);

// Step 0: Check seller status / onboarding progress
sellerRouter.get("/status", sellerStatusController);

// Retry Cashfree vendor creation
sellerRouter.post("/vendor/retry", sellerVendorRetryController);

// Step 1: Account setup (business type, phone)
sellerRouter.post(
  "/account-setup",
  sellerAccountSetupValidate,
  sellerAccountSetupController,
);

// Step 2: Business info
sellerRouter.post(
  "/business-info",
  requireOnboardingStep("businessInfo"),
  sellerBusinessInfoValidate,
  sellerBusinessInfoController,
);

// Step 3: Documents
sellerRouter.post(
  "/documents",
  requireOnboardingStep("documents"),
  upload.fields([
    { name: "pan", maxCount: 1 },
    { name: "gst", maxCount: 1 },
    { name: "bankProof", maxCount: 1 },
    { name: "tradeLicense", maxCount: 1 },
    { name: "tradeCertificate", maxCount: 1 },
    { name: "COI", maxCount: 1 },
  ]),
  sellerDocumentValidate,
  sellerDocumentUploadController,
);

// Step 4: Review accept — sets reviewAccept = true
sellerRouter.post(
  "/proceed-to-store-setup",
  requireOnboardingStep("reviewAccept"),
  proceedToStoreSetupController,
);

// Categories
sellerRouter.get("/categories", getCategoriesController);

// AI logo generation
sellerRouter.post(
  "/generate-logos",
  requireOnboardingStep("storeSetup"),
  generateLogosController,
);

// Step 5: Store setup — create the store
sellerRouter.post(
  "/store-setup",
  requireOnboardingStep("storeSetup"),
  upload.single("logo"),
  setupStoreController,
);

// Step 6: Save store customization (template, preset, editor state)
sellerRouter.post(
  "/save-customization",
  requireOnboardingStep("customization"),
  saveCustomizationController,
);

export default sellerRouter;
