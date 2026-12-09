import { getCashfreeEnvironment } from "./client.js";

/**
 * Cashfree's sandbox rejects real seller bank/KYC details in many test setups.
 * These credentials create an ACTIVE test vendor while preserving every other
 * seller detail (identity, contact, business type, GST/CIN).
 */
export const CASHFREE_TEST_VENDOR = {
  name: "John Doe",
  accountHolderName: "John Doe",
  accountNumber: "000890289871772",
  ifsc: "SCBL0036078",
  pan: "ABCPV1234D",
} as const;

export interface VendorProfileInput {
  name: string;
  accountHolderName: string;
  accountNumber: string;
  ifsc: string;
  pan: string;
}

export function usesTestVendorProfile() {
  return getCashfreeEnvironment() !== "production";
}

export function resolveVendorProfile(input: VendorProfileInput): VendorProfileInput {
  if (!usesTestVendorProfile()) return input;

  return {
    ...input,
    name: CASHFREE_TEST_VENDOR.name,
    accountHolderName: CASHFREE_TEST_VENDOR.accountHolderName,
    accountNumber: CASHFREE_TEST_VENDOR.accountNumber,
    ifsc: CASHFREE_TEST_VENDOR.ifsc,
    pan: CASHFREE_TEST_VENDOR.pan,
  };
}

export function bankAccountLast4(accountNumber: string | null | undefined) {
  const digits = (accountNumber || "").replace(/\D/g, "");
  return digits.length >= 4 ? digits.slice(-4) : null;
}

/**
 * The bank account a test settlement is shown as landing in. In production
 * this is the seller's own account; sandbox uses the active test vendor bank.
 */
export function resolveSettlementBankLast4(
  sellerAccountNumber: string | null | undefined,
) {
  return bankAccountLast4(
    usesTestVendorProfile()
      ? CASHFREE_TEST_VENDOR.accountNumber
      : sellerAccountNumber,
  );
}
