import prisma from "../db/prisma.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";
import { enqueueDocumentVerificationJob } from "../jobs/documentVerification.job.js";
import { deleteImages } from "../utils/cloudinary/deleteImages.js";
import { documentTypeMap } from "../utils/documentTypeMapper.js";
import { uploadImage } from "../utils/cloudinary/uploadImage.js";
import { getNextOnboardingPage } from "../utils/helper_funs.js";
import { getVendorStatusPayload } from "./vendor.service.js";
import { invalidateSellerStates } from "./catalog-cache.service.js";
// ═══════════════════════════════════════════════════════════════════
// GET SELLER STATUS (check if user has application + onboarding state)
// ═══════════════════════════════════════════════════════════════════
export const getSellerStatus = async (userId) => {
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
            return errorResponse("User not found.", "USER_NOT_FOUND", 401);
        }
        if (!user.sellerApplication || !user.sellerOnboarding) {
            return successResponse("Seller status.", {
                hasApplication: false,
                pageToRender: "account-setup",
                name: user.name,
                email: user.email,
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
                name: user.name,
                email: user.email,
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
                name: user.name,
                email: user.email,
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
                vendor: getVendorStatusPayload(user.sellerApplication),
                name: user.name,
                email: user.email,
            });
        }
        let store = null;
        if (user.sellerOnboarding.storeSetup) {
            const storeRecord = await prisma.store.findFirst({
                where: { ownerId: userId },
                select: { logo: true, name: true, slug: true, template: true, preset: true, editorState: true },
            });
            if (storeRecord) {
                store = {
                    logo: storeRecord.logo,
                    name: storeRecord.name,
                    slug: storeRecord.slug,
                    template: storeRecord.template,
                    preset: storeRecord.preset,
                    editorState: storeRecord.editorState,
                };
            }
        }
        return successResponse("Seller status.", {
            hasApplication: true,
            pageToRender,
            businessType: user.sellerApplication.businessType,
            sellerApplication: {
                storeName: user.sellerApplication.storeName,
                storeSlug: user.sellerApplication.storeSlug,
                storeDescription: user.sellerApplication.storeDescription,
                vendor: getVendorStatusPayload(user.sellerApplication),
            },
            vendor: getVendorStatusPayload(user.sellerApplication),
            store,
            name: user.name,
            email: user.email,
        });
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
// ═══════════════════════════════════════════════════════════════════
// GET SELLER PREVIOUS SUBMISSION DETAILS
// ═══════════════════════════════════════════════════════════════════
export const getSellerPreviousSubmissionDetail = async (userId, submissionNumber) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                sellerApplication: {
                    select: {
                        id: true,
                        submissionCount: true
                    }
                },
            },
        });
        if (!user) {
            return errorResponse("User not found.", "USER_NOT_FOUND", 401);
        }
        if (!user.sellerApplication) {
            return errorResponse("Seller application not found.", "APPLICATION_NOT_FOUND", 401);
        }
        if (user.sellerApplication.submissionCount == 0 || submissionNumber > user.sellerApplication.submissionCount) {
            return errorResponse("Submission number is invalid.", "INVALID_SUBMISSION_NUMBER", 400);
        }
        const submission = await prisma.sellerVerificationSubmission.findUnique({
            where: {
                sellerApplicationId_submissionNumber: {
                    sellerApplicationId: user.sellerApplication.id,
                    submissionNumber: submissionNumber
                }
            },
            select: {
                documentIssues: true,
                submittedAt: true,
                processedAt: true
            }
        });
        if (!submission) {
            return errorResponse("Submission not found.", "SUBMISSION_NOT_FOUND", 404);
        }
        return successResponse("Submission details fetched successfully.", {
            documentIssues: submission.documentIssues,
            submittedAt: submission.submittedAt,
            processedAt: submission.processedAt
        });
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
// ═══════════════════════════════════════════════════════════════════
// SELLER ACCOUNT SETUP (Step 1 — requires logged-in user)
// Creates SellerApplication + SellerOnboarding, updates phone
// ═══════════════════════════════════════════════════════════════════
export const sellerAccountSetup = async (params) => {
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
            return errorResponse("Seller application already exists.", "APPLICATION_EXISTS", 409);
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
                businessType: businessType,
            },
        });
        // Create SellerOnboarding tracker
        const onboarding = await prisma.sellerOnboarding.create({
            data: {
                userId,
                sellerApplicationId: application.id,
            },
        });
        return successResponse("Account setup complete.", {
            nextStep: "BUSINESS_INFO",
            businessType: application.businessType,
        }, 201);
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
// ═══════════════════════════════════════════════════════════════════
// SELLER BUSINESS INFO (Step 2)
// ═══════════════════════════════════════════════════════════════════
export const sellerBusinessInfo = async (sellerApplicationId, sellerOnboardingID, data) => {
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
    await invalidateSellerStates();
    return successResponse("Business information saved successfully", { nextStep: "DOCUMENT_UPLOAD", businessType: updatedApplication.businessType }, 200);
};
// ═══════════════════════════════════════════════════════════════════
// SELLER DOCUMENT UPLOAD & VERIFICATION (Step 3)
// ═══════════════════════════════════════════════════════════════════
export const sellerDocumentUpload = async (userId, files, sellerName) => {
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
        if (user.sellerApplication.verificationStatus ===
            "DOCUMENTS_REUPLOAD_REQUIRED") {
            const oldPublicIds = user.sellerApplication.currentSubmission?.documents.map((doc) => doc.cloudinaryPublicId);
            await deleteImages(oldPublicIds);
            // Delete Image Rows
            await prisma.sellerDocument.deleteMany({
                where: {
                    submissionId: user.sellerApplication.currentSubmissionId,
                },
            });
            // Make the documents empty for this submission
            await prisma.sellerVerificationSubmission.update({
                where: {
                    id: user.sellerApplication.currentSubmissionId,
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
                sellerApplicationId: user.sellerApplication.id,
                submissionNumber: user.sellerApplication.submissionCount + 1,
                status: "DOCUMENTS_PROCESSING",
            },
        });
        /**
         * Upload all files
         */
        const documentRows = [];
        for (const [docType, fileArray] of Object.entries(files)) {
            const file = fileArray[0];
            const uploadResult = await uploadImage(file.buffer, `seller-documents/${userId}`);
            documentRows.push({
                submissionId: submission.id,
                documentType: documentTypeMap[docType],
                cloudinaryUrl: uploadResult.url,
                cloudinaryPublicId: uploadResult.publicId,
                mimetype: file.mimetype,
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
                id: user.sellerApplication.id,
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
                id: user.sellerOnboarding.id,
            },
            data: {
                documents: true,
            },
        });
        /**
         * Queue verification
         */
        await enqueueDocumentVerificationJob(submission.id, user.sellerApplication.id, userId, sellerName);
        return successResponse("Documents uploaded successfully. Verification started.", {
            status: "DOCUMENTS_PROCESSING",
        });
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
