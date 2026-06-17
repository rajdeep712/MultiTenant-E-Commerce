import prisma from "../db/prisma.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";
import { compressAndUpload } from "../utils/cloudinary.js";
import { extractAadhaarData, extractPanData } from "../utils/ocr.js";
import {
  validateAadhaar,
  validatePAN,
  nameSimilarity,
  calculateRiskScore,
  getRequiredDocuments,
} from "../utils/verification.js";

// ═══════════════════════════════════════════════════════════════════
// Helper: determine which page to render based on onboarding progress
// ═══════════════════════════════════════════════════════════════════

const ONBOARDING_STEPS = [
  { field: "businessInfo", page: "business-info" },
  { field: "documents", page: "documents" },
  { field: "reviewDone", page: "under-review" },
  { field: "storeSetup", page: "store-setup" },
  { field: "customization", page: "customization" },
  { field: "completed", page: "completed" },
] as const;

function getNextOnboardingPage(onboarding: Record<string, any>): string {
  for (const step of ONBOARDING_STEPS) {
    if (!onboarding[step.field]) {
      return step.page;
    }
  }
  return "completed";
}

// ═══════════════════════════════════════════════════════════════════
// GET SELLER STATUS (check if user has application + onboarding state)
// ═══════════════════════════════════════════════════════════════════

export const getSellerStatus = async (userId: string) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        sellerApplication: true,
        sellerOnboarding: true,
      },
    });

    if (!user) {
      return errorResponse("User not found.", "USER_NOT_FOUND", 404);
    }

    if (!user.sellerApplication || !user.sellerOnboarding) {
      return successResponse("Seller status.", {
        hasApplication: false,
        pageToRender: "account-setup",
      });
    }

    let pageToRender = getNextOnboardingPage(user.sellerOnboarding);
    if (pageToRender === "under-review") {
      pageToRender =
        user.sellerApplication.verificationStatus === "UNDER_MANUAL_REVIEW"
          ? "under-manual-review"
          : "under-review";
    }

    return successResponse("Seller status.", {
      hasApplication: true,
      pageToRender,
      businessType: user.sellerApplication.businessType,
    });
  } catch (error) {
    console.error(error);
    return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
  }
};

// ═══════════════════════════════════════════════════════════════════
// SELLER ACCOUNT SETUP (Step 1 — requires logged-in user)
// Creates SellerApplication + SellerOnboarding, updates phone
// ═══════════════════════════════════════════════════════════════════

export const sellerAccountSetup = async (params: {
  userId: string;
  phone: string;
  businessType: string;
}) => {
  try {
    const { userId, phone, businessType } = params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { sellerApplication: true },
    });

    if (!user) {
      return errorResponse("User not found.", "USER_NOT_FOUND", 404);
    }

    if (user.sellerApplication) {
      return errorResponse(
        "Seller application already exists.",
        "APPLICATION_EXISTS",
        409,
      );
    }

    // Update phone number
    await prisma.user.update({
      where: { id: userId },
      data: { phone },
    });

    // Create SellerApplication
    const application = await prisma.sellerApplication.create({
      data: {
        userId,
        businessType: businessType as any,
      },
    });

    // Create SellerOnboarding tracker
    const onboarding = await prisma.sellerOnboarding.create({
      data: {
        userId,
      },
    });

    return successResponse(
      "Account setup complete.",
      {
        applicationId: application.id,
        businessType: application.businessType,
        onboarding: onboarding.id,
      },
      201,
    );
  } catch (error) {
    console.error(error);
    return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
  }
};

// ═══════════════════════════════════════════════════════════════════
// SELLER BUSINESS INFO (Step 2)
// ═══════════════════════════════════════════════════════════════════

export const sellerBusinessInfo = async (
  sellerApplicationId: string,
  sellerOnboardingID: string,
  data: {
    storeName: string;
    storeSlug: string;
    storeDescription: string;

    businessEmail: string;
    businessPhone: string;

    businessAddress: string;

    bankDetails: object;

    extraInfo: object;
  },
) => {
  const existingSlug = await prisma.sellerApplication.findFirst({
    where: {
      storeSlug: data.storeSlug,
      NOT: {
        id: sellerApplicationId,
      },
    },
    select: {
      id: true,
    },
  });

  if (existingSlug) {
    return errorResponse("Store slug already exists.", "SLUG_EXISTS", 409);
  }

  await prisma.sellerOnboarding.update({
    where: {
      id: sellerOnboardingID,
    },

    data: {
      businessInfo: true,
    },
  });

  const updatedApplication = await prisma.sellerApplication.update({
    where: {
      id: sellerApplicationId,
    },

    data: {
      storeName: data.storeName,
      storeSlug: data.storeSlug,
      storeDescription: data.storeDescription,

      businessEmail: data.businessEmail,
      businessPhone: data.businessPhone,

      businessAddress: data.businessAddress,

      bankDetails: data.bankDetails,

      extraInfo: data.extraInfo,
    },

    select: {
      id: true,
      businessType: true,

      storeName: true,
      storeSlug: true,

      verificationStatus: true,
    },
  });

  return successResponse(
    "Business information saved successfully",
    { application: updatedApplication },
    200,
  );
};

// ═══════════════════════════════════════════════════════════════════
// GET DOCUMENT REQUIREMENTS
// ═══════════════════════════════════════════════════════════════════

export const getDocumentRequirements = async (userId: string) => {
  try {
    const application = await prisma.sellerApplication.findUnique({
      where: { userId },
    });

    if (!application) {
      return errorResponse(
        "Seller application not found.",
        "NO_APPLICATION",
        404,
      );
    }

    const requirements = getRequiredDocuments(application.businessType);

    return successResponse("Document requirements.", {
      requirements,
      businessType: application.businessType,
    });
  } catch (error) {
    console.error(error);
    return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
  }
};

// ═══════════════════════════════════════════════════════════════════
// SELLER DOCUMENT UPLOAD & VERIFICATION (Step 3)
// ═══════════════════════════════════════════════════════════════════

export const sellerDocumentUpload = async (
  userId: string,
  files: { [fieldname: string]: Express.Multer.File[] },
  sellerName: string,
) => {
  try {
    const application = await prisma.sellerApplication.findUnique({
      where: { userId },
    });

    if (!application) {
      return errorResponse(
        "Seller application not found.",
        "NO_APPLICATION",
        404,
      );
    }

    const requirements = getRequiredDocuments(application.businessType);
    const requiredDocs = requirements
      .filter((r) => r.required)
      .map((r) => r.type);

    // Check all required documents are provided
    for (const docType of requiredDocs) {
      if (!files[docType] || files[docType].length === 0) {
        return errorResponse(
          `Missing required document: ${docType}`,
          "MISSING_DOCUMENT",
          400,
        );
      }
    }

    // Process each uploaded document
    const uploadedDocs: Record<string, { url: string; publicId: string }> = {};
    let aadhaarNumber: string | null = null;
    let panNumber: string | null = null;
    let ocrNameFromAadhaar: string | null = null;
    let ocrNameFromPan: string | null = null;

    for (const [docType, fileArray] of Object.entries(files)) {
      const file = fileArray[0];

      // Compress and upload to Cloudinary
      const { url, publicId } = await compressAndUpload(
        file.buffer,
        `sellers/${userId}/documents`,
      );
      uploadedDocs[docType] = { url, publicId };

      // OCR extraction for aadhaar and pan
      if (docType === "aadhaar") {
        const ocrResult = await extractAadhaarData(file.buffer);
        aadhaarNumber = ocrResult.extractedNumber;
        ocrNameFromAadhaar = ocrResult.extractedName;
      } else if (docType === "pan") {
        const ocrResult = await extractPanData(file.buffer);
        panNumber = ocrResult.extractedNumber;
        ocrNameFromPan = ocrResult.extractedName;
      }
    }

    // Validate extracted data
    const aadhaarValid = aadhaarNumber ? validateAadhaar(aadhaarNumber) : true;
    const panValid = panNumber ? validatePAN(panNumber) : true;

    // Name similarity check
    const ocrName = ocrNameFromAadhaar || ocrNameFromPan || "";
    const similarityScore = ocrName ? nameSimilarity(sellerName, ocrName) : 1;

    // Calculate risk score
    const verification = calculateRiskScore({
      aadhaarValid: requiredDocs.includes("aadhaar") ? aadhaarValid : true,
      panValid: requiredDocs.includes("pan") ? panValid : true,
      nameSimilarityScore: similarityScore,
    });

    // Determine final status
    const newStatus = verification.requiresManualReview
      ? "UNDER_MANUAL_REVIEW"
      : "APPROVED";

    // Update application
    await prisma.sellerApplication.update({
      where: { userId },
      data: {
        documents: uploadedDocs,
        verificationStatus: newStatus as any,
        riskScore: verification.riskScore,
        approvedAt: newStatus === "APPROVED" ? new Date() : null,
      },
    });

    // Mark documents step as complete
    await prisma.sellerOnboarding.update({
      where: { userId },
      data: { documents: true },
    });

    return successResponse(
      newStatus === "APPROVED"
        ? "Documents verified. Your seller account is now active!"
        : "Documents submitted. Your application is under manual review.",
      {
        status: newStatus,
        riskScore: verification.riskScore,
        aadhaarValid: verification.aadhaarValid,
        panValid: verification.panValid,
        nameSimilarity: verification.nameSimilarityScore,
      },
    );
  } catch (error) {
    console.error(error);
    return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
  }
};
