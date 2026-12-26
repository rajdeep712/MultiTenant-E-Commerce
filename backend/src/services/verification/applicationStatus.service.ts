import prisma from "../../db/prisma.js";
import { enqueueVendorCreationJob } from "../../jobs/vendorCreation.job.js";
import { invalidateAnalyticsVerifiedAtForApplication } from "../analytics-window.service.js";

export async function markForReupload(
  submissionId: string,
  applicationId: string,
  issues: any,
) {
  try {
    // Update the submission row
    await prisma.sellerVerificationSubmission.update({
      where: {
        id: submissionId,
      },

      data: {
        status: "DOCUMENTS_REUPLOAD_REQUIRED",

        documentIssues: issues,

        processedAt: new Date(),
      },
    });
    /// update the seller application
    await prisma.sellerApplication.update({
      where: {
        id: applicationId,
      },

      data: {
        verificationStatus: "DOCUMENTS_REUPLOAD_REQUIRED",
        currentSubmissionId: submissionId,
      },
    });

    //Update the seller onboarding
    await prisma.sellerOnboarding.update({
      where: {
        sellerApplicationId: applicationId,
      },
      data: {
        documents: false,
      },
    });
  } catch (error) {
    console.log(error);

    throw new Error("Problem in markForUpload");
  }
}

export async function rejectApplication(
  submissionId: string,
  applicationId: string,
  riskScore: number,
  reasons: string[],
  extractedData: any,
) {
  try {
    // Update the submission row
    await prisma.sellerVerificationSubmission.update({
      where: {
        id: submissionId,
      },

      data: {
        status: "REJECTED",

        riskScore,

        rejectionReasons: reasons,

        processedAt: new Date(),

        extractedData: extractedData,
      },
    });

    // update the sellerApplication
    await prisma.sellerApplication.update({
      where: {
        id: applicationId,
      },

      data: {
        verificationStatus: "REJECTED",
        currentSubmissionId: submissionId,
      },
    });

    // Update the sellerOnboardig
    await prisma.sellerOnboarding.update({
      where: {
        sellerApplicationId: applicationId,
      },
      data: {
        reviewDone: true,
      },
    });
  } catch (error) {
    console.log(error);

    throw new Error("Problem in rejectApplication function");
  }
}

export async function approveApplication(
  submissionId: string,
  applicationId: string,
  riskScore: number,
  extractedData: any,
) {
  try {
    const processedAt = new Date();

    await prisma.sellerVerificationSubmission.update({
      where: {
        id: submissionId,
      },

      data: {
        status: "APPROVED",

        riskScore,

        extractedData,

        processedAt,
      },
    });

    // Update the seller Application
    await prisma.sellerApplication.update({
      where: {
        id: applicationId,
      },

      data: {
        verificationStatus: "APPROVED",
        currentSubmissionId: submissionId,
        reviewedAt: processedAt,
      },
    });

    // Keep an existing store aligned with the approval timestamp. New stores
    // are created later by vendor setup using the same submission timestamp.
    await prisma.store.updateMany({
      where: { sellerApplicationId: applicationId },
      data: { verifiedAt: processedAt },
    });
    await invalidateAnalyticsVerifiedAtForApplication(applicationId);

    // Update the sellerOnboardig
    await prisma.sellerOnboarding.update({
      where: {
        sellerApplicationId: applicationId,
      },
      data: {
        reviewDone: true,
      },
    });

    // Vendor creation is asynchronous and must not block approval.
    try {
      await enqueueVendorCreationJob(applicationId);
    } catch (error) {
      console.error("Failed to enqueue vendor creation:", error);

      await prisma.sellerApplication
        .update({
          where: { id: applicationId },
          data: {
            cashfreeVendorStatus: "FAILED",
            cashfreeVendorError:
              "Payment account setup could not be queued. Please retry.",
          },
        })
        .catch(() => undefined);
    }
  } catch (error) {
    console.log(error);

    throw new Error("Problem in approveApplication");
  }
}

export async function markManualReview(
  submissionId: string,
  applicationId: string,
  riskScore: number,
  reasons: string[],
  extractedData: any,
) {
  try {
    await prisma.sellerVerificationSubmission.update({
      where: {
        id: submissionId,
      },

      data: {
        status: "UNDER_MANUAL_REVIEW",

        riskScore,

        rejectionReasons: reasons,

        extractedData,

        processedAt: new Date(),
      },
    });

    // Update the seller application
    await prisma.sellerApplication.update({
      where: {
        id: applicationId,
      },
      data: {
        verificationStatus: "UNDER_MANUAL_REVIEW",
        currentSubmissionId: submissionId,
      },
    });
  } catch (error) {
    console.log(error);

    throw new Error("Problem in markManualReview function");
  }
}
