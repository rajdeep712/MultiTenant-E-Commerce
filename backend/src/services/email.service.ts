import { Resend } from "resend";
import { UAParser } from "ua-parser-js";
import { errorResponse } from "../utils/apiResponse.js";
import {
  orderAcceptanceReminderEmailTemplate,
  orderAutoCancelledEmailTemplate,
} from "../emails/orderAcceptance.emails.js";
import { otpEmailTemplate } from "../emails/otp.email.js";
import { passwordResetEmailTemplate } from "../emails/passwordReset.email.js";

let resend: Resend;
function getResend() {
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

const FROM_EMAIL = process.env.FROM_EMAIL || "onboarding@resend.dev";

interface EmailContext {
  userAgent?: string;
  ipAddress?: string;
}

function parseDevice(userAgent?: string): { browser: string; os: string; device: string } {
  if (!userAgent) return { browser: "Unknown", os: "Unknown", device: "Unknown" };
  const parser = new UAParser(userAgent);
  const result = parser.getResult();
  return {
    browser: `${result.browser.name || "Unknown"} ${result.browser.version || ""}`.trim(),
    os: `${result.os.name || "Unknown"} ${result.os.version || ""}`.trim(),
    device: result.device.model ? `${result.device.vendor || ""} ${result.device.model}`.trim() : "Desktop/Laptop",
  };
}

async function getLocationFromIP(ip?: string): Promise<string> {
  if (!ip || ip === "127.0.0.1" || ip === "::1" || ip === "localhost") {
    return "Local Network";
  }
  try {
    const cleanIp = ip.replace("::ffff:", "");
    const res = await fetch(`http://ip-api.com/json/${cleanIp}?fields=city,regionName,country`);
    if (res.ok) {
      const data = await res.json();
      if (data.city) return `${data.city}, ${data.regionName}, ${data.country}`;
    }
  } catch {}
  return "Unknown Location";
}

function formatDate(date: Date): string {
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}


export async function sendVerificationEmail(
  email: string,
  name: string,
  otp: string,
  options: EmailContext & { isResend?: boolean }
): Promise<{ success: boolean; error?: string }> {
  try {
    const { browser, os, device } = parseDevice(options.userAgent);
    const location = await getLocationFromIP(options.ipAddress);

    const html = otpEmailTemplate(otp, name, {
      requestedAt: formatDate(new Date()),
      browser,
      os,
      device,
      location,
      ipAddress: options.ipAddress?.replace("::ffff:", "") || "Unknown",
      isResend: options.isResend,
    });

    const { error } = await getResend().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: options.isResend
        ? `🔑 New Verification Code — Marketly`
        : `🔑 Verify Your Marketly Account`,
      html,
    });

    if (error) {
      console.error("Resend error:", error);
      return errorResponse(
        error.message,
        "RESEND_ERROR"
      );
    }

    return { success: true };
  } catch (err) {
    console.error("Email send failed:", err);
    return errorResponse(
      "Failed to send email",
      "EMAIL_SEND_ERROR"
    );
  }
}


// ==========================================PASSWORD RESET EMAIL===========================================


export async function sendPasswordResetEmail(
  email: string,
  name: string,
  resetLink: string,
  options: EmailContext
): Promise<{ success: boolean; error?: string }> {
  try {
    const { browser, os, device } = parseDevice(options.userAgent);
    const location = await getLocationFromIP(options.ipAddress);

    const html = passwordResetEmailTemplate(resetLink, name, {
      requestedAt: formatDate(new Date()),
      browser,
      os,
      device,
      location,
      ipAddress: options.ipAddress?.replace("::ffff:", "") || "Unknown",
    });

    const { error } = await getResend().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `🔐 Reset Your Password — Marketly`,
      html,
    });

    if (error) {
      console.error("Resend error:", error);
      return errorResponse(
        error.message,
        "RESEND_ERROR"
      );
    }

    return { success: true };
  } catch (err) {
    console.error("Email send failed:", err);
    return errorResponse(
      "Failed to send email",
      "EMAIL_SEND_ERROR"
    );
  }
}


// ==========================================ORDER ACCEPTANCE EMAILS===========================================

function dashboardOrderUrl(orderNumber: string): string {
  const base = (process.env.DASHBOARD_URL || "http://localhost:3001").replace(
    /\/+$/,
    "",
  );
  return `${base}/orders/${encodeURIComponent(orderNumber)}`;
}

export async function sendOrderAcceptanceReminderEmail(input: {
  to: string;
  sellerName: string;
  storeName: string;
  orderNumber: string;
  buyerName: string;
  amount: number;
  currency: string;
  deadline: Date;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const html = orderAcceptanceReminderEmailTemplate({
      sellerName: input.sellerName,
      storeName: input.storeName,
      orderNumber: input.orderNumber,
      buyerName: input.buyerName,
      amount: input.amount,
      currency: input.currency,
      deadline: input.deadline,
      orderUrl: dashboardOrderUrl(input.orderNumber),
    });

    const { error } = await getResend().emails.send({
      from: FROM_EMAIL,
      to: input.to,
      subject: `Action needed: accept order ${input.orderNumber}`,
      html,
    });

    if (error) {
      console.error("Resend error:", error);
      return errorResponse(error.message, "RESEND_ERROR");
    }

    return { success: true };
  } catch (err) {
    console.error("Email send failed:", err);
    return errorResponse("Failed to send email", "EMAIL_SEND_ERROR");
  }
}

export async function sendOrderAutoCancelledEmail(input: {
  to: string;
  sellerName: string;
  storeName: string;
  orderNumber: string;
  buyerName: string;
  amount: number;
  currency: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const html = orderAutoCancelledEmailTemplate({
      sellerName: input.sellerName,
      storeName: input.storeName,
      orderNumber: input.orderNumber,
      buyerName: input.buyerName,
      amount: input.amount,
      currency: input.currency,
      orderUrl: dashboardOrderUrl(input.orderNumber),
    });

    const { error } = await getResend().emails.send({
      from: FROM_EMAIL,
      to: input.to,
      subject: `Order ${input.orderNumber} was automatically cancelled`,
      html,
    });

    if (error) {
      console.error("Resend error:", error);
      return errorResponse(error.message, "RESEND_ERROR");
    }

    return { success: true };
  } catch (err) {
    console.error("Email send failed:", err);
    return errorResponse("Failed to send email", "EMAIL_SEND_ERROR");
  }
}
