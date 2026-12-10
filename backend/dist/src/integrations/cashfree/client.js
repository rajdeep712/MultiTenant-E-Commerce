import axios from "axios";
import { randomUUID } from "crypto";
const DEFAULT_API_VERSION = "2026-01-01";
export class CashfreeConfigError extends Error {
    constructor(message) {
        super(message);
        this.name = "CashfreeConfigError";
    }
}
export class CashfreeApiError extends Error {
    status;
    code;
    retryable;
    constructor(message, status, code) {
        super(message);
        this.name = "CashfreeApiError";
        this.status = status;
        this.code = code;
        this.retryable =
            status === 0 || status === 408 || status === 429 || status >= 500;
    }
}
export function getCashfreeEnvironment() {
    const environment = (process.env.CASHFREE_ENV || "SANDBOX").toUpperCase();
    return environment === "PRODUCTION" || environment === "PROD"
        ? "production"
        : "sandbox";
}
export function getCashfreeBaseUrl() {
    return getCashfreeEnvironment() === "production"
        ? "https://api.cashfree.com/pg"
        : "https://sandbox.cashfree.com/pg";
}
export function getCashfreeClientSecret() {
    const secret = process.env.CASHFREE_CLIENT_SECRET?.trim();
    if (!secret) {
        throw new CashfreeConfigError("CASHFREE_CLIENT_SECRET is missing from the backend environment.");
    }
    return secret;
}
function getCashfreeHeaders(idempotencyKey) {
    const clientId = process.env.CASHFREE_CLIENT_ID?.trim();
    const clientSecret = process.env.CASHFREE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
        throw new CashfreeConfigError("Cashfree credentials are missing. Add CASHFREE_CLIENT_ID and CASHFREE_CLIENT_SECRET to the backend environment.");
    }
    const headers = {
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
function normalizeCashfreeError(error) {
    if (axios.isAxiosError(error)) {
        const status = error.response?.status ?? 0;
        const data = error.response?.data;
        const message = data?.message ||
            error.message ||
            "Cashfree request failed. Please try again later.";
        throw new CashfreeApiError(message, status, data?.code);
    }
    throw new CashfreeApiError(error instanceof Error
        ? error.message
        : "Cashfree request failed. Please try again later.", 0);
}
export async function createCashfreeVendor(payload, idempotencyKey) {
    try {
        const response = await axios.post(`${getCashfreeBaseUrl()}/easy-split/vendors`, payload, {
            headers: getCashfreeHeaders(idempotencyKey),
            timeout: 15_000,
        });
        return response.data;
    }
    catch (error) {
        if (error instanceof CashfreeConfigError)
            throw error;
        return normalizeCashfreeError(error);
    }
}
export async function getCashfreeVendor(vendorId) {
    try {
        const response = await axios.get(`${getCashfreeBaseUrl()}/easy-split/vendors/${encodeURIComponent(vendorId)}`, {
            headers: getCashfreeHeaders(),
            timeout: 15_000,
        });
        return response.data;
    }
    catch (error) {
        if (error instanceof CashfreeConfigError)
            throw error;
        return normalizeCashfreeError(error);
    }
}
export async function createCashfreeOrder(payload, idempotencyKey) {
    try {
        const response = await axios.post(`${getCashfreeBaseUrl()}/orders`, payload, { headers: getCashfreeHeaders(idempotencyKey), timeout: 20_000 });
        return response.data;
    }
    catch (error) {
        if (error instanceof CashfreeConfigError)
            throw error;
        return normalizeCashfreeError(error);
    }
}
export async function getCashfreeOrder(orderId) {
    try {
        const response = await axios.get(`${getCashfreeBaseUrl()}/orders/${encodeURIComponent(orderId)}`, { headers: getCashfreeHeaders(), timeout: 15_000 });
        return response.data;
    }
    catch (error) {
        if (error instanceof CashfreeConfigError)
            throw error;
        return normalizeCashfreeError(error);
    }
}
export async function getCashfreeOrderPayments(orderId) {
    try {
        const response = await axios.get(`${getCashfreeBaseUrl()}/orders/${encodeURIComponent(orderId)}/payments`, { headers: getCashfreeHeaders(), timeout: 15_000 });
        return Array.isArray(response.data) ? response.data : [];
    }
    catch (error) {
        if (error instanceof CashfreeConfigError)
            throw error;
        return normalizeCashfreeError(error);
    }
}
export async function createCashfreeRefund(orderId, payload, idempotencyKey) {
    try {
        const response = await axios.post(`${getCashfreeBaseUrl()}/orders/${encodeURIComponent(orderId)}/refunds`, payload, { headers: getCashfreeHeaders(idempotencyKey), timeout: 20_000 });
        const data = response.data;
        if (Array.isArray(data)) {
            if (!data[0]) {
                throw new CashfreeApiError("Cashfree returned an empty refund response.", 502);
            }
            return data[0];
        }
        return data;
    }
    catch (error) {
        if (error instanceof CashfreeConfigError)
            throw error;
        if (error instanceof CashfreeApiError)
            throw error;
        return normalizeCashfreeError(error);
    }
}
export async function getCashfreeRefund(orderId, refundId) {
    try {
        const response = await axios.get(`${getCashfreeBaseUrl()}/orders/${encodeURIComponent(orderId)}/refunds/${encodeURIComponent(refundId)}`, { headers: getCashfreeHeaders(), timeout: 15_000 });
        return response.data;
    }
    catch (error) {
        if (error instanceof CashfreeConfigError)
            throw error;
        return normalizeCashfreeError(error);
    }
}
