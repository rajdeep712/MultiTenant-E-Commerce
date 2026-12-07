import { z } from "zod";
import { verifyIndianAddress } from "./verifyPincode.js";
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z1-9]{1}Z[A-Z0-9]{1}$/;
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const STORE_SLUG_REGEX = /^[a-z0-9-]+$/;
export const PIN_REGEX = /^[1-9][0-9]{5}$/;
const tradeLicenseRegex = /^[A-Za-z0-9\/\s.-]{5,35}$/;
//===============================BUSINESS INFO - ADDRESS SCHEMA========================================
const addressSchema = z
    .object({
    state: z
        .string({
        error: "State is required",
    })
        .trim()
        .min(2, {
        error: "State must contain at least 2 characters",
    })
        .max(50, {
        error: "State cannot exceed 50 characters",
    }),
    city: z
        .string({
        error: "City is required",
    })
        .trim()
        .min(2, {
        error: "City must contain at least 2 characters",
    })
        .max(50, {
        error: "City cannot exceed 50 characters",
    }),
    district: z
        .string({
        error: "District is required",
    })
        .trim()
        .min(2, {
        error: "District must contain at least 2 characters",
    })
        .max(70, {
        error: "District cannot exceed 70 characters.",
    }),
    pinCode: z
        .string({
        error: "PIN code is required",
    })
        .regex(/^[1-9][0-9]{5}$/, {
        error: "Please enter a valid Indian PIN code",
    }),
    fullAddress: z
        .string({
        error: "Full address is required",
    })
        .trim()
        .min(10, {
        error: "Address must contain at least 10 characters",
    })
        .max(300, {
        error: "Address cannot exceed 300 characters",
    }),
})
    .superRefine(async (data, ctx) => {
    const valid = await verifyIndianAddress(data.pinCode, data.city, data.state, data.district);
    if (!valid.success) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["pinCode"],
            message: valid.message,
        });
    }
})
    .strict();
//===============================BUSINESS INFO - BANK SCHEMA===========================================
const bankSchema = z
    .object({
    accountHolderName: z
        .string({
        error: "Account holder name is required",
    })
        .trim()
        .min(3, {
        error: "Account holder name must contain at least 3 characters",
    })
        .regex(/^[a-zA-Z\s'-]+$/, {
        message: "Name can only contain letters, spaces, hyphens, and apostrophes",
    })
        .max(100, "Name cannot exceed 100 characters"),
    accountNumber: z
        .string({
        error: "Account number is required",
    })
        .regex(/^\d{9,18}$/, {
        error: "Account number must contain 9 to 18 digits",
    }),
    ifscCode: z
        .string({
        error: "IFSC code is required",
    })
        .trim()
        .toUpperCase()
        .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, {
        error: "Please enter a valid IFSC code",
    }),
})
    .strict();
//===============================BUSINESS INFO - COMMON SCHEMA===========================================
export const commonSchema = z.object({
    storeName: z
        .string({
        error: "Store name is required",
    })
        .trim()
        .min(3, {
        error: "Store name must contain at least 3 characters",
    })
        .max(60, {
        error: "Store name cannot exceed 60 characters",
    }),
    storeSlug: z
        .string({
        error: "Store URL is required",
    })
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, {
        error: "Store URL may only contain lowercase letters, numbers and hyphens",
    }),
    storeDescription: z
        .string()
        .trim()
        .min(10, {
        error: "Store Description must contain at least 10 characters",
    })
        .max(70, {
        error: "Store description cannot exceed 70 characters",
    }),
    businessEmail: z
        .string({
        error: "Business email is required",
    })
        .trim()
        .email({
        error: "Please enter a valid email address",
    }),
    businessPhone: z.string({
        error: "Business phone number is required",
    }),
    businessAddress: addressSchema,
    bankDetails: bankSchema,
});
//===============================BUSINESS INFO - INDIVIDUAL SCHEMA========================================
export const individualSchema = z
    .object({
    fullLegalName: z
        .string({
        error: "Full legal name is required",
    })
        .trim()
        .min(3, {
        error: "Full legal name must contain at least 3 characters",
    })
        .regex(/^[a-zA-Z\s'-]+$/, {
        message: "Name can only contain letters, spaces, hyphens, and apostrophes",
    })
        .max(100, "Name cannot exceed 100 characters"),
    panNumber: z
        .string({
        error: "PAN number is required",
    })
        .trim()
        .toUpperCase()
        .regex(PAN_REGEX, {
        error: "Please enter a valid PAN number",
    }),
    gstNumber: z
        .string()
        .trim()
        .toUpperCase()
        .regex(GST_REGEX, {
        error: "Please enter a valid GST number",
    })
        .optional()
        .or(z.literal("")),
})
    .strict();
//===============================BUSINESS INFO - SMALL BUSINESS SCHEMA========================================
export const smallBusinessSchema = z
    .object({
    businessName: z
        .string({
        error: "Business name is required",
    })
        .trim()
        .min(3, {
        error: "Business name must contain at least 3 characters",
    })
        .max(100, "Business name cannot contain more than 100 characters."),
    ownerName: z
        .string({
        error: "Owner name is required",
    })
        .trim()
        .min(3, {
        error: "Owner name must contain at least 3 characters",
    })
        .regex(/^[a-zA-Z\s'-]+$/, {
        message: "Name can only contain letters, spaces, hyphens, and apostrophes",
    })
        .max(100, "Name cannot exceed 100 characters"),
    panNumber: z
        .string({
        error: "PAN number is required",
    })
        .trim()
        .toUpperCase()
        .regex(PAN_REGEX, {
        error: "Please enter a valid PAN number",
    }),
    gstNumber: z
        .string({
        error: "GST number is required",
    })
        .trim()
        .toUpperCase()
        .regex(GST_REGEX, {
        error: "Please enter a valid GST number",
    }),
    tradeLicenseNumber: z
        .string()
        .trim()
        .regex(tradeLicenseRegex, {
        error: "Please enter a valid Trade License number",
    })
        .optional()
        .or(z.literal("")),
})
    .strict();
//===============================BUSINESS INFO - BRAND SCHEMA========================================
export const brandSchema = z
    .object({
    brandName: z
        .string({
        error: "Brand name is required",
    })
        .trim()
        .min(3, {
        error: "Brand name must contain at least 3 characters",
    })
        .max(100, {
        error: "Brand name cannot exceed 100 characters",
    }),
    legalEntityName: z
        .string({
        error: "Legal entity name is required",
    })
        .trim()
        .min(3, {
        error: "Legal entity name must contain at least 3 characters",
    })
        .max(150, {
        error: "Legal entity name cannot exceed 150 characters",
    }),
    panNumber: z
        .string({
        error: "PAN number is required",
    })
        .trim()
        .toUpperCase()
        .regex(PAN_REGEX, {
        error: "Please enter a valid PAN number",
    }),
    gstNumber: z
        .string({
        error: "GST number is required",
    })
        .trim()
        .toUpperCase()
        .regex(GST_REGEX, {
        error: "Please enter a valid GST number",
    }),
    trademarkNumber: z
        .string()
        .trim()
        .min(3, {
        error: "Trademark number must contain at least 3 characters",
    })
        .max(100, {
        error: "Trademark number cannot exceed 100 characters",
    })
        .optional()
        .or(z.literal("")),
})
    .strict();
//===============================BUSINESS INFO - COMPANY SCHEMA========================================
export const companySchema = z
    .object({
    companyLegalName: z
        .string({
        error: "Company legal name is required",
    })
        .trim()
        .min(3, {
        error: "Company legal name must contain at least 3 characters",
    })
        .max(150, {
        error: "Company legal name cannot exceed 150 characters",
    }),
    panNumber: z
        .string({
        error: "PAN number is required",
    })
        .trim()
        .toUpperCase()
        .regex(PAN_REGEX, {
        error: "Please enter a valid PAN number",
    }),
    gstNumber: z
        .string({
        error: "GST number is required",
    })
        .trim()
        .toUpperCase()
        .regex(GST_REGEX, {
        error: "Please enter a valid GST number",
    }),
    cin: z
        .string({
        error: "CIN is required",
    })
        .trim()
        .regex(/^[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/, {
        error: "Please enter a valid CIN number",
    }),
    tradeLicenseNumber: z
        .string({
        error: "Trade License number is required",
    })
        .trim()
        .regex(tradeLicenseRegex, {
        error: "Please enter a valid Trade License number.",
    }),
    authorizedSignatoryName: z
        .string({
        error: "Authorized signatory name is required",
    })
        .trim()
        .min(3, {
        error: "Authorized signatory name must contain at least 3 characters",
    })
        .regex(/^[a-zA-Z\s'-]+$/, {
        message: "Name can only contain letters, spaces, hyphens, and apostrophes",
    })
        .max(100, "Name cannot exceed 100 characters"),
    designation: z.enum([
        "DIRECTOR",
        "FOUNDER",
        "CEO",
        "COO",
        "PARTNER",
        "OWNER",
        "MANAGER",
        "AUTHORIZED_SIGNATORY",
    ], {
        error: "Please select a valid designation",
    }),
})
    .strict();
