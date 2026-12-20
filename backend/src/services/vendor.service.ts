import prisma from "../db/prisma.js";
import {
  CashfreeApiError,
  CashfreeConfigError,
  createCashfreeVendor,
  getCashfreeVendor,
} from "../integrations/cashfree/client.js";
import type {
  CashfreeCreateVendorRequest,
  CashfreeVendorResponse,
} from "../integrations/cashfree/types.js";
import { resolveVendorProfile } from "../integrations/cashfree/vendorProfile.js";

const PENDING_VENDOR_STATUSES = new Set([
  "PENDING",
  "IN_BANK_VALIDATION",
  "IN_BENE_CREATION",
]);

const TERMINAL_FAILURE_STATUSES = new Set([
  "BANK_VALIDATION_FAILED",
  "BENE_CREATION_FAILED",
  "IN_KYC_REVIEW",
  "ACTION_REQUIRED",
  "ON_HOLD",
  "BLOCKED",
  "DELETED",
  "FAILED",
  "CONFIG_ERROR",
  "TIMEOUT",
]);

export class VendorValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VendorValidationError";
  }
}

export interface VendorJobResult {
  status: string | null;
  terminal: boolean;
}

export interface VendorStatusPayload {
  id: string | null;
  status: string | null;
  error: string | null;
  syncedAt: Date | null;
}

function getErrorMessage(error: unknown) {
  if (error instanceof CashfreeConfigError) return error.message;
  if (error instanceof CashfreeApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Vendor setup failed. Please try again.";
}

function sanitizeCashfreeName(value: string, fallback: string) {
  const cleaned = value
    .replace(/[^a-zA-Z0-9\s.\/&-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);

  return cleaned || fallback;
}

function normalizeIndianPhone(value: string | null | undefined) {
  const digits = (value || "").replace(/\D/g, "");

  if (!digits) return null;

  const withoutCountryCode =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith("0")
        ? digits.slice(1)
        : digits;

  if (withoutCountryCode.length < 8 || withoutCountryCode.length > 12) {
    return null;
  }

  return withoutCountryCode;
}

function getLegalName(application: {
  businessType: string;
  storeName: string | null;
  extraInfo: unknown;
}) {
  const extraInfo = (application.extraInfo || {}) as Record<string, unknown>;

  switch (application.businessType) {
    case "INDIVIDUAL":
      return String(extraInfo.fullLegalName || application.storeName || "");
    case "SMALL_BUSINESS":
      return String(extraInfo.ownerName || application.storeName || "");
    case "BRAND":
      return String(extraInfo.legalEntityName || application.storeName || "");
    case "COMPANY":
      return String(extraInfo.companyLegalName || application.storeName || "");
    default:
      return application.storeName || "";
  }
}

function buildVendorPayload(
  application: {
    id: string;
    businessType: string;
    storeName: string | null;
    businessEmail: string | null;
    businessPhone: string | null;
    bankDetails: unknown;
    extraInfo: unknown;
    user: { name: string; email: string; phone: string | null };
  },
): CashfreeCreateVendorRequest {
  const bankDetails = (application.bankDetails || {}) as Record<string, unknown>;
  const extraInfo = (application.extraInfo || {}) as Record<string, unknown>;

  const sellerAccountHolderName = String(
    bankDetails.accountHolderName || "",
  ).trim();
  const sellerAccountNumber = String(bankDetails.accountNumber || "").trim();
  const sellerIfsc = String(bankDetails.ifscCode || "").trim();
  const sellerPan = String(extraInfo.panNumber || "").trim().toUpperCase();

  const email = (application.businessEmail || application.user.email).trim();
  const phone = normalizeIndianPhone(
    application.businessPhone || application.user.phone,
  );

  if (!email) {
    throw new VendorValidationError(
      "A business email is required to create the payment account.",
    );
  }

  if (!phone) {
    throw new VendorValidationError(
      "A valid Indian phone number is required to create the payment account.",
    );
  }

  const sellerVendorName = sanitizeCashfreeName(
    application.storeName || getLegalName(application) || application.user.name,
    application.user.name,
  );

  // Sandbox uses Cashfree's ACTIVE test vendor identity/bank; production uses
  // the seller's real KYC and bank details. Contact and business details always
  // remain the seller's own.
  const vendorProfile = resolveVendorProfile({
    name: sellerVendorName,
    accountHolderName: sanitizeCashfreeName(
      sellerAccountHolderName,
      sellerAccountHolderName,
    ),
    accountNumber: sellerAccountNumber,
    ifsc: sellerIfsc,
    pan: sellerPan,
  });

  if (
    !vendorProfile.accountHolderName ||
    !vendorProfile.accountNumber ||
    !vendorProfile.ifsc
  ) {
    throw new VendorValidationError(
      "Bank details are incomplete. Add the account holder name, account number and IFSC code before retrying.",
    );
  }

  if (!vendorProfile.pan) {
    throw new VendorValidationError(
      "PAN number is missing from the seller application. Complete the business information and retry.",
    );
  }

  const kycDetails: CashfreeCreateVendorRequest["kyc_details"] = {
    account_type:
      application.businessType === "INDIVIDUAL" ? "INDIVIDUAL" : "BUSINESS",
    business_type: "E-commerce",
    pan: vendorProfile.pan,
  };

  const gst = String(extraInfo.gstNumber || "").trim().toUpperCase();
  const cin = String(extraInfo.cin || "").trim().toUpperCase();

  if (gst) kycDetails.gst = gst;
  if (cin) kycDetails.cin = cin;

  return {
    vendor_id: `app_${application.id}`,
    status: "ACTIVE",
    name: vendorProfile.name,
    email,
    phone,
    verify_account: false,
    dashboard_access: false,
    schedule_option: 1,
    bank: {
      account_number: vendorProfile.accountNumber,
      account_holder: vendorProfile.accountHolderName,
      ifsc: vendorProfile.ifsc,
    },
    kyc_details: kycDetails,
  };
}

function isTerminalVendorStatus(status: string | null | undefined) {
  if (!status) return false;
  return !PENDING_VENDOR_STATUSES.has(status);
}

function isVendorFailure(status: string | null | undefined) {
  return Boolean(status && TERMINAL_FAILURE_STATUSES.has(status));
}

export function getVendorStatusPayload(application: {
  cashfreeVendorId: string | null;
  cashfreeVendorStatus: string | null;
  cashfreeVendorError: string | null;
  cashfreeVendorSyncedAt: Date | null;
}): VendorStatusPayload {
  return {
    id: application.cashfreeVendorId,
    status: application.cashfreeVendorStatus,
    error: application.cashfreeVendorError,
    syncedAt: application.cashfreeVendorSyncedAt,
  };
}

async function persistVendorResponse(
  applicationId: string,
  response: CashfreeVendorResponse,
) {
  await prisma.sellerApplication.update({
    where: { id: applicationId },
    data: {
      cashfreeVendorId: response.vendor_id,
      cashfreeVendorStatus: response.status,
      cashfreeVendorError: null,
      cashfreeVendorSyncedAt: new Date(),
    },
  });
}

async function markVendorError(applicationId: string, error: unknown) {
  const message = getErrorMessage(error).slice(0, 500);

  await prisma.sellerApplication.update({
    where: { id: applicationId },
    data: {
      cashfreeVendorStatus: "FAILED",
      cashfreeVendorError: message,
      cashfreeVendorSyncedAt: new Date(),
    },
  });
}

export async function createVendorForApplication(
  applicationId: string,
  idempotencyKey?: string,
): Promise<VendorJobResult> {
  const application = await prisma.sellerApplication.findUnique({
    where: { id: applicationId },
    include: { user: true },
  });

  if (!application) {
    throw new VendorValidationError("Seller application not found.");
  }

  if (application.cashfreeVendorStatus === "ACTIVE") {
    return { status: "ACTIVE", terminal: true };
  }

  if (application.cashfreeVendorId) {
    return syncVendorStatus(applicationId);
  }

  const payload = buildVendorPayload(application);

  await prisma.sellerApplication.update({
    where: { id: applicationId },
    data: {
      cashfreeVendorStatus: "PENDING",
      cashfreeVendorError: null,
    },
  });

  try {
    const response = await createCashfreeVendor(payload, idempotencyKey);
    await persistVendorResponse(applicationId, response);

    return {
      status: response.status,
      terminal: isTerminalVendorStatus(response.status),
    };
  } catch (error) {
    const alreadyExists =
      error instanceof CashfreeApiError &&
      error.status === 400 &&
      /already exists|duplicate|vendor.*exist/i.test(error.message);

    if (alreadyExists) {
      await prisma.sellerApplication.update({
        where: { id: applicationId },
        data: { cashfreeVendorId: payload.vendor_id },
      });
      return syncVendorStatus(applicationId);
    }

    await markVendorError(applicationId, error);
    throw error;
  }
}

export async function syncVendorStatus(
  applicationId: string,
): Promise<VendorJobResult> {
  const application = await prisma.sellerApplication.findUnique({
    where: { id: applicationId },
    select: {
      cashfreeVendorId: true,
      cashfreeVendorStatus: true,
    },
  });

  if (!application?.cashfreeVendorId) {
    throw new VendorValidationError(
      "Cashfree vendor ID is missing for this seller application.",
    );
  }

  try {
    const response = await getCashfreeVendor(application.cashfreeVendorId);
    await persistVendorResponse(applicationId, response);

    return {
      status: response.status,
      terminal: isTerminalVendorStatus(response.status),
    };
  } catch (error) {
    const vendorMissing =
      error instanceof CashfreeApiError &&
      (error.status === 404 ||
        (error.status === 400 &&
          /vendor (does not exist|not found)|vendor.*missing/i.test(
            error.message,
          )));

    if (vendorMissing) {
      await prisma.sellerApplication.update({
        where: { id: applicationId },
        data: {
          cashfreeVendorId: null,
          cashfreeVendorStatus: "FAILED",
          cashfreeVendorError:
            "Cashfree vendor was not found. Retry payment account setup.",
          cashfreeVendorSyncedAt: new Date(),
        },
      });
      throw error;
    }

    await markVendorError(applicationId, error);
    throw error;
  }
}

export async function waitForVendorResult(
  applicationId: string,
  { maxAttempts = 10, intervalMs = 5_000 } = {},
): Promise<VendorJobResult> {
  let result = await syncVendorStatus(applicationId);

  for (let attempt = 1; !result.terminal && attempt < maxAttempts; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
    result = await syncVendorStatus(applicationId);
  }

  return result;
}

export async function retryVendorCreation(userId: string) {
  const application = await prisma.sellerApplication.findUnique({
    where: { userId },
    select: {
      id: true,
      verificationStatus: true,
      cashfreeVendorStatus: true,
    },
  });

  if (!application) {
    return {
      success: false as const,
      message: "Seller application not found.",
      errorCode: "APPLICATION_NOT_FOUND",
      statusCode: 404,
    };
  }

  if (application.verificationStatus !== "APPROVED") {
    return {
      success: false as const,
      message: "Only approved applications can create a payment account.",
      errorCode: "APPLICATION_NOT_APPROVED",
      statusCode: 400,
    };
  }

  if (application.cashfreeVendorStatus === "ACTIVE") {
    return {
      success: true as const,
      message: "Payment account is already active.",
      data: { status: "ACTIVE" },
    };
  }

  await prisma.sellerApplication.update({
    where: { id: application.id },
    data: {
      cashfreeVendorStatus: "PENDING",
      cashfreeVendorError: null,
    },
  });

  const { enqueueVendorCreationJob } = await import(
    "../jobs/vendorCreation.job.js"
  );
  await enqueueVendorCreationJob(application.id);

  return {
    success: true as const,
    message: "Payment account setup has been queued.",
    data: { status: "PENDING" },
  };
}

export async function markVendorTimeout(applicationId: string) {
  await prisma.sellerApplication.update({
    where: { id: applicationId },
    data: {
      cashfreeVendorStatus: "TIMEOUT",
      cashfreeVendorError:
        "Payment account setup is taking longer than expected. Retry or contact Cashfree support with the vendor ID.",
      cashfreeVendorSyncedAt: new Date(),
    },
  });
}

export function vendorStatusIsFailure(status: string | null | undefined) {
  return isVendorFailure(status);
}
