import { Router } from "express";
import multer from "multer";
import {
  sellerStatusController,
  sellerAccountSetupController,
  sellerBusinessInfoController,
  getDocumentRequirementsController,
  sellerDocumentUploadController,
} from "../controllers/seller.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireOnboardingStep } from "../middleware/sellerOnboarding.middleware.js";
import {
  sellerAccountSetupValidate,
  sellerBusinessInfoValidate,
} from "../middleware/sellerForm.middleware.js";

const sellerRouter = Router();

// Multer config for in-memory file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WebP, and PDF files are allowed."));
    }
  },
});

// All routes require authentication (user must be logged in)
sellerRouter.use(authenticate);

// Step 0: Check seller status / onboarding progress
sellerRouter.get("/status", sellerStatusController);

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
sellerRouter.get("/document-requirements", getDocumentRequirementsController);

sellerRouter.post(
  "/documents",
  requireOnboardingStep("documents"),
  upload.fields([
    { name: "aadhaar", maxCount: 1 },
    { name: "pan", maxCount: 1 },
    { name: "gst", maxCount: 1 },
    { name: "tradeLicense", maxCount: 1 },
  ]),
  sellerDocumentUploadController,
);

export default sellerRouter;
