import prisma from "../db/prisma.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";
import { enqueueDocumentVerificationJob } from "../jobs/documentVerification.job.js";
import { deleteImages } from "../utils/cloudinary/deleteImages.js";
import { documentTypeMap } from "../utils/documentTypeMapper.js";
import { uploadImage } from "../utils/cloudinary/uploadImage.js";

// ═══════════════════════════════════════════════════════════════════
// Helper: determine which page to render based on onboarding progress
// ═══════════════════════════════════════════════════════════════════

const ONBOARDING_STEPS = [
  { field: "businessInfo", page: "business-info" },
  { field: "documents", page: "documents" },
  { field: "reviewDone", page: "under-review" },
  { field: "reviewAccept", page: "review" },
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
        sellerOnboarding: true,
        sellerApplication: {
          include: {
            currentSubmission: {
              select: {
                id: true,
                submissionNumber: true,
                status: true,
                riskScore: true,
                extractedData: true,
                documentIssues: true,
                rejectionReasons: true,
                submittedAt: true,
                processedAt: true,

                documents: {
                  select: {
                    id: true,
                    documentType: true,
                    cloudinaryUrl: true,
                  },
                },
              },
            },
          },
        },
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

      return successResponse("Seller status.", {
        hasApplication: true,
        pageToRender,
        businessType: user.sellerApplication.businessType,
        noOfSubmissions: user.sellerApplication.submissionCount,
        info: user.sellerApplication.currentSubmission,
      });
    }

    if (pageToRender === "documents") {
      pageToRender =
        user.sellerApplication.verificationStatus ===
        "DOCUMENTS_REUPLOAD_REQUIRED"
          ? "documents-reupload"
          : "documents";

      return successResponse("Seller status.", {
        hasApplication: true,
        pageToRender,
        businessType: user.sellerApplication.businessType,
        noOfSubmissions: user.sellerApplication.submissionCount,
        info: user.sellerApplication.currentSubmission,
      });
    }

    if (pageToRender === "review") {
      pageToRender =
        user.sellerApplication.verificationStatus === "APPROVED"
          ? "review-approved"
          : user.sellerApplication.verificationStatus === "REJECTED"
            ? "review-rejected"
            : "review";

      return successResponse("Seller status.", {
        hasApplication: true,
        pageToRender,
        businessType: user.sellerApplication.businessType,
        noOfSubmissions: user.sellerApplication.submissionCount,
        info: user.sellerApplication.currentSubmission,
      });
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
        sellerApplicationId: application.id,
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
// SELLER DOCUMENT UPLOAD & VERIFICATION (Step 3)
// ═══════════════════════════════════════════════════════════════════

export const sellerDocumentUpload = async (
  userId: string,
  files: {
    [fieldname: string]: Express.Multer.File[];
  },
  sellerName: string,
) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },

      include: {
        sellerOnboarding: true,
        sellerApplication: {
          include: {
            currentSubmission: {
              include: {
                documents: true,
              },
            },
          },
        },
      },
    });

    /**
     * Reupload case
     */

    if (
      user!.sellerApplication!.verificationStatus ===
      "DOCUMENTS_REUPLOAD_REQUIRED"
    ) {
      const oldPublicIds =
        user!.sellerApplication!.currentSubmission?.documents.map(
          (doc) => doc.cloudinaryPublicId,
        );

      await deleteImages(oldPublicIds!);

      // Delete Image Rows
      await prisma.sellerDocument.deleteMany({
        where: {
          submissionId: user!.sellerApplication!.currentSubmissionId!,
        },
      });

      // Make the documents empty for this submission
      await prisma.sellerVerificationSubmission.update({
        where: {
          id: user!.sellerApplication!.currentSubmissionId!,
        },

        data: {
          documents: {
            create: [],
          },
        },
      });
    }

    // Create New Verification Submission
    const submission = await prisma.sellerVerificationSubmission.create({
      data: {
        sellerApplicationId: user!.sellerApplication!.id,

        submissionNumber: user!.sellerApplication!.submissionCount + 1,

        status: "DOCUMENTS_PROCESSING",
      },
    });

    /**
     * Upload all files
     */

    const documentRows = [];

    for (const [docType, fileArray] of Object.entries(files)) {
      const file = fileArray[0];

      const uploadResult = await uploadImage(
        file.buffer,
        `seller-documents/${userId}`,
      );

      documentRows.push({
        submissionId: submission.id,

        documentType: documentTypeMap[docType],

        cloudinaryUrl: uploadResult.url,

        cloudinaryPublicId: uploadResult.publicId,

        mimeType: file.mimetype,
      });
    }

    /**
     * Save docs
     */

    await prisma.sellerDocument.createMany({
      data: documentRows,
    });

    /**
     * Reset previous results
     */

    await prisma.sellerApplication.update({
      where: {
        id: user!.sellerApplication!.id,
      },

      data: {
        currentSubmissionId: submission.id,
        verificationStatus: "DOCUMENTS_PROCESSING",
        submissionCount: {
          increment: 1,
        },
        lastSubmissionAt: new Date(),
      },
    });

    //// Update sellerOnboarding too
    await prisma.sellerOnboarding.update({
      where: {
        id: user!.sellerOnboarding!.id,
      },

      data: {
        documents: true,
      },
    });

    /**
     * Queue verification
     */

    await enqueueDocumentVerificationJob(
      submission.id,
      user!.sellerApplication!.id,
      userId,
      sellerName,
    );

    return successResponse(
      "Documents uploaded successfully. Verification started.",
      {
        status: "DOCUMENTS_PROCESSING",
      },
    );
  } catch (error) {
    console.error(error);

    return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
  }
};
