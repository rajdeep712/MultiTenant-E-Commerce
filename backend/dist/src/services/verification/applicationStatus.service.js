import prisma from "../../db/prisma.js";
import { enqueueVendorCreationJob } from "../../jobs/vendorCreation.job.js";
export async function markForReupload(submissionId, applicationId, issues) {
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
    }
    catch (error) {
        console.log(error);
        throw new Error("Problem in markForUpload");
    }
}
export async function rejectApplication(submissionId, applicationId, riskScore, reasons, extractedData) {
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
    }
    catch (error) {
        console.log(error);
        throw new Error("Problem in rejectApplication function");
    }
}
export async function approveApplication(submissionId, applicationId, riskScore, extractedData) {
    try {
        await prisma.sellerVerificationSubmission.update({
            where: {
                id: submissionId,
            },
            data: {
                status: "APPROVED",
                riskScore,
                extractedData,
                processedAt: new Date(),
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
        // Vendor creation is asynchronous and must not block approval.
        try {
            await enqueueVendorCreationJob(applicationId);
        }
        catch (error) {
            console.error("Failed to enqueue vendor creation:", error);
            await prisma.sellerApplication
                .update({
                where: { id: applicationId },
                data: {
                    cashfreeVendorStatus: "FAILED",
                    cashfreeVendorError: "Payment account setup could not be queued. Please retry.",
                },
            })
                .catch(() => undefined);
        }
    }
    catch (error) {
        console.log(error);
        throw new Error("Problem in approveApplication");
    }
}
export async function markManualReview(submissionId, applicationId, riskScore, reasons, extractedData) {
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
    }
    catch (error) {
        console.log(error);
        throw new Error("Problem in markManualReview function");
    }
}
