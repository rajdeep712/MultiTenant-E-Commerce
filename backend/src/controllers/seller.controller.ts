import { Request, Response } from "express";
import prisma from "../db/prisma.js";
import {
  sellerAccountSetup,
  getSellerStatus,
  sellerBusinessInfo,
  sellerDocumentUpload,
  getSellerPreviousSubmissionDetail,
} from "../services/seller.service.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { retryVendorCreation } from "../services/vendor.service.js";

// ═══════════════════════════════════════════════════════════════
// GET /api/seller/status — get current user's seller status
// ═══════════════════════════════════════════════════════════════
export const sellerStatusController = async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  const result = await getSellerStatus(userId);
  return res.status(result.statusCode).json(result);
};


// ═══════════════════════════════════════════════════════════════
// POST /api/seller/vendor/retry — retry Cashfree vendor creation
// ═══════════════════════════════════════════════════════════════
export const sellerVendorRetryController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;

  if (!userId) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  const result = await retryVendorCreation(userId);

  if (!result.success) {
    return res
      .status(result.statusCode)
      .json(
        errorResponse(result.message, result.errorCode, result.statusCode),
      );
  }

  return res.status(200).json(successResponse(result.message, result.data));
};

// ═══════════════════════════════════════════════════════════════
// GET /api/seller/previous-submission-details — get previous submission details
// ═══════════════════════════════════════════════════════════════
export const sellerPreviousSubmissionDetailsController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;


  if (!userId) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  const submissionNumber = req.params.submissionNumber;
  if (!submissionNumber) {
    return res
      .status(400)
      .json(errorResponse("Submission number is required.", "BAD_REQUEST", 400));
  }
  const result = await getSellerPreviousSubmissionDetail(userId, Number(submissionNumber));
  
  
  if (!result.success) {
    return res.status(400).json(result);
  }
  return res.status(result.statusCode).json(result);
};


// ═══════════════════════════════════════════════════════════════
// POST /api/seller/account-setup — step 1 (business type + phone)
// ═══════════════════════════════════════════════════════════════
export const sellerAccountSetupController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId!;
  const { phone, businessType } = req.body;

  const result = await sellerAccountSetup({
    userId,
    phone,
    businessType: businessType.toUpperCase(),
  });

  return res.status(result.statusCode).json(result);
};

// ═══════════════════════════════════════════════════════════════
// POST /api/seller/business-info — step 2
// ═══════════════════════════════════════════════════════════════
export const sellerBusinessInfoController = async (
  req: Request,
  res: Response,
) => {
  try {
    if (!req.sellerApplicationID || !req.sellerOnboardingID) {
      return res
        .status(400)
        .json(errorResponse("Requied ID is missing.", "BAD_REQUEST", 400));
    }

    const application = await sellerBusinessInfo(
      req.sellerApplicationID!,
      req.sellerOnboardingID!,
      req.body,
    );

    if (!application.success) {
      return res.status(400).json(application);
    }

    return res.status(200).json(application);
  } catch (error) {
    return res
      .status(500)
      .json(errorResponse("Internal server error.", "INTERNAL_SERVER_ERROR"));
  }
};

// ═══════════════════════════════════════════════════════════════
// POST /api/seller/documents — step 3 (upload + verification)
// ═══════════════════════════════════════════════════════════════
export const sellerDocumentUploadController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;

  const files = req.files as
    | {
        [fieldname: string]: Express.Multer.File[];
      }
    | undefined;

  if (!files || Object.keys(files).length === 0) {
    return res
      .status(400)
      .json(errorResponse("No documents uploaded.", "NO_DOCUMENTS", 400));
  }

  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!user) {
    return res
      .status(404)
      .json(errorResponse("User not found.", "USER_NOT_FOUND", 404));
  }

  const result = await sellerDocumentUpload(userId!, files, user.name);

  return res.status(result.statusCode).json(result);
};
