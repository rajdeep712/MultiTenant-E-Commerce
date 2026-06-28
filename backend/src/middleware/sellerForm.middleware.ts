import { Request, Response, NextFunction } from "express";
import { errorResponse } from "../utils/apiResponse.js";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { formatZodErrors } from "../utils/formatZodErrors.js";
import prisma from "../db/prisma.js";
import { getRequiredDocuments } from "../utils/documentRequirements.js";

import {
  commonSchema,
  individualSchema,
  smallBusinessSchema,
  brandSchema,
  companySchema,
} from "../utils/schema.js";

export const sellerAccountSetupValidate = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { phone, businessType } = req.body;

  if (!phone || !businessType) {
    return res
      .status(400)
      .json(errorResponse("All fields are required.", "ALL_FIELDS_REQ", 400));
  }

  const validTypes = ["INDIVIDUAL", "SMALL_BUSINESS", "BRAND", "COMPANY"];
  if (!validTypes.includes(businessType.toUpperCase())) {
    return res
      .status(400)
      .json(
        errorResponse(
          "Invalid business type. Please select a valid business type.",
          "INVALID_INPUT",
          400,
        ),
      );
  }

  const phoneNumber = parsePhoneNumberFromString(phone, "IN");
  if (!phoneNumber?.isValid()) {
    return res
      .status(400)
      .json(
        errorResponse(
          "Invalid phone number. Please give a valid phone number.",
          "INVALID_PHONE_NUMBER",
          400,
        ),
      );
  }

  req.body.phone = phoneNumber.number;

  next();
};

//////===============================BUSINESS INFO FORM VALIDATE============================================
export const sellerBusinessInfoValidate = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user_businessType) {
      return res.json(
        errorResponse("Missing business type.", "VALIDATION_ERROR", 400),
      );
    }

    if (!req.sellerApplicationID || !req.sellerOnboardingID) {
      return res.json(
        errorResponse(
          "Missing seller application or onboarding ID.",
          "MISSING_IDS",
          400,
        ),
      );
    }

    const commonResult = await commonSchema.safeParseAsync(req.body);

    if (!commonResult.success) {
      return res
        .status(400)
        .json(
          errorResponse(
            "Validation failed",
            "VALIDATION_FAILED",
            400,
            formatZodErrors(commonResult.error),
          ),
        );
    }

    const phone = parsePhoneNumberFromString(req.body.businessPhone, "IN");

    if (!phone || !phone.isValid()) {
      return res.status(400).json(
        errorResponse("Invalid phone number.", "INVALID_PHONE_NUMBER", 400, {
          businessPhone: "Please enter a valid phone number.",
        }),
      );
    }

    let schema;

    switch (req.user_businessType) {
      case "INDIVIDUAL":
        schema = individualSchema;
        break;

      case "SMALL_BUSINESS":
        schema = smallBusinessSchema;
        break;

      case "BRAND":
        schema = brandSchema;
        break;

      case "COMPANY":
        schema = companySchema;
        break;

      default:
        return res
          .status(400)
          .json(
            errorResponse("Invalid business type.", "VALIDATION_FAILED", 400),
          );
    }

    const extraInfoResult = schema.safeParse(req.body.extraInfo);

    if (!extraInfoResult.success) {
      return res
        .status(400)
        .json(
          errorResponse(
            "Validation failed",
            "VALIDATION_FAILED",
            400,
            formatZodErrors(extraInfoResult.error),
          ),
        );
    }

    req.body = {
      ...commonResult.data,

      businessPhone: phone.number,

      extraInfo: extraInfoResult.data,
    };

    next();
  } catch (error) {
    next(error);
  }
};

//================ This is how the frontend should send the data====================================
/*
{
  "storeName": "Rajdeep Store",
  "storeSlug": "rajdeep-store",
  "storeDescription": "Quality products",

  "businessEmail": "rajdeep@example.com",

  "businessPhone": "+919876543210",

  "businessAddress": {
    "state": "Maharashtra",
    "city": "Mumbai",
    "pinCode": "400001",
    "fullAddress": "123 MG Road, Mumbai"
  },

  "bankDetails": {
    "accountHolderName": "Rajdeep Paul",
    "accountNumber": "123456789012",
    "ifscCode": "SBIN0001234"
  },

  "extraInfo": {
    "fullLegalName": "Rajdeep Paul",
    "panNumber": "ABCDE1234F"
  }
}
  */

export const sellerDocumentValidate = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user_businessType) {
      return res.json(
        errorResponse("Missing business type.", "VALIDATION_ERROR", 400),
      );
    }

    if (!req.sellerApplicationID || !req.sellerOnboardingID) {
      return res.json(
        errorResponse(
          "Missing seller application or onboarding ID.",
          "MISSING_IDS",
          400,
        ),
      );
    }

    const files = req.files as
      | Record<string, Express.Multer.File[]>
      | undefined;

    if (!files || Object.keys(files).length === 0) {
      return res
        .status(400)
        .json(errorResponse("No documents uploaded.", "NO_DOCUMENTS", 400));
    }

    const requirements = getRequiredDocuments(req.user_businessType);

    const allowedDocs = requirements.map((d) => d.type);

    const uploadedDocs = Object.keys(files);

    const invalidDocs = uploadedDocs.filter(
      (doc) => !allowedDocs.includes(doc as any),
    );

    if (invalidDocs.length > 0) {
      return res
        .status(400)
        .json(
          errorResponse(
            `Invalid documents uploaded: ${invalidDocs.join(", ")}`,
            "INVALID_DOCUMENTS",
            400,
          ),
        );
    }

    const missingRequired = requirements
      .filter((d) => d.required)
      .filter((d) => !files[d.type] || files[d.type].length === 0);

    if (missingRequired.length > 0) {
      return res
        .status(400)
        .json(
          errorResponse(
            `Missing required documents: ${missingRequired
              .map((d) => d.label)
              .join(", ")}`,
            "MISSING_DOCUMENTS",
            400,
          ),
        );
    }

    next();
  } catch (error) {
    console.error(error);

    return res
      .status(500)
      .json(
        errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500),
      );
  }
};
