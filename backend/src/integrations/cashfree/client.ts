import axios from "axios";
import { randomUUID } from "crypto";

import type {
  CashfreeCreateVendorRequest,
  CashfreeErrorResponse,
  CashfreeVendorResponse,
} from "./types.js";

const DEFAULT_API_VERSION = "2026-01-01";

export class CashfreeConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CashfreeConfigError";
  }
}

export class CashfreeApiError extends Error {
  status: number;
  code?: string;
  retryable: boolean;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "CashfreeApiError";
    this.status = status;
    this.code = code;
    this.retryable =
      status === 0 || status === 408 || status === 429 || status >= 500;
  }
}

function getCashfreeBaseUrl() {
  const environment = (process.env.CASHFREE_ENV || "SANDBOX").toUpperCase();
  return environment === "PRODUCTION" || environment === "PROD"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";
}

function getCashfreeHeaders(idempotencyKey?: string) {
  const clientId = process.env.CASHFREE_CLIENT_ID?.trim();
  const clientSecret = process.env.CASHFREE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    throw new CashfreeConfigError(
      "Cashfree credentials are missing. Add CASHFREE_CLIENT_ID and CASHFREE_CLIENT_SECRET to the backend environment.",
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-client-id": clientId,
    "x-client-secret": clientSecret,
    "x-api-version": process.env.CASHFREE_API_VERSION || DEFAULT_API_VERSION,
    "x-request-id": randomUUID(),
  };

  if (idempotencyKey) {
    headers["x-idempotency-key"] = idempotencyKey;
  }

  return headers;
}

function normalizeCashfreeError(error: unknown): never {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data as CashfreeErrorResponse | undefined;
    const message =
      data?.message ||
      error.message ||
      "Cashfree request failed. Please try again later.";

    throw new CashfreeApiError(message, status, data?.code);
  }

  throw new CashfreeApiError(
    error instanceof Error
      ? error.message
      : "Cashfree request failed. Please try again later.",
    0,
  );
}

export async function createCashfreeVendor(
  payload: CashfreeCreateVendorRequest,
  idempotencyKey?: string,
): Promise<CashfreeVendorResponse> {
  try {
    const response = await axios.post<CashfreeVendorResponse>(
      `${getCashfreeBaseUrl()}/easy-split/vendors`,
      payload,
      {
        headers: getCashfreeHeaders(idempotencyKey),
        timeout: 15_000,
      },
    );

    return response.data;
  } catch (error) {
    if (error instanceof CashfreeConfigError) throw error;
    return normalizeCashfreeError(error);
  }
}

export async function getCashfreeVendor(
  vendorId: string,
): Promise<CashfreeVendorResponse> {
  try {
    const response = await axios.get<CashfreeVendorResponse>(
      `${getCashfreeBaseUrl()}/easy-split/vendors/${encodeURIComponent(vendorId)}`,
      {
        headers: getCashfreeHeaders(),
        timeout: 15_000,
      },
    );

    return response.data;
  } catch (error) {
    if (error instanceof CashfreeConfigError) throw error;
    return normalizeCashfreeError(error);
  }
}
