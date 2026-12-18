import bcrypt from "bcrypt";
import prisma from "../db/prisma.js";
import { Provider } from "../../generated/prisma/client.js";
import { generateRefreshToken, hashToken } from "./hash.service.js";
import { signAccessToken, signGoogleMergeToken } from "./jwt.service.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";
import { generateEmailToken, getNextOnboardingPage, sanitizeUser } from "../utils/helper_funs.js";
import { sendVerificationEmail, sendPasswordResetEmail, } from "./email.service.js";
import crypto from "crypto";
import { googleClient } from "../configs/google.js";
import { createSession } from "../utils/googleSession.js";
import { getCart } from "./cart.service.js";
import { syncOwnerStoresVerification } from "./product-cache.service.js";
const REFRESH_DAYS = Number(process.env.REFRESH_TOKEN_DAYS || 30);
// ==========================================REGISTER===========================================
export const registerUser = async (name, email, password, userAgent, ipAddress) => {
    process.stdout.write("REGISTER CONTROLLER CALLED");
    try {
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });
        console.log("ansdhaiu ouah dha");
        let user = null; /// For existing user , unverified but within 30 days
        if (existingUser) {
            // If unverified and older than 30 days, delete and allow re-registration
            const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            console.log("here");
            if (!existingUser.isVerified) {
                if (existingUser.createdAt < thirtyDaysAgo) {
                    await prisma.user.delete({
                        where: { id: existingUser.id },
                    });
                    console.log("above");
                }
                else {
                    user = existingUser;
                    console.log("below");
                }
            }
            else {
                console.log("low below");
                return errorResponse("Email already registered", "EMAIL_ALREADY_EXISTS", 409);
            }
        }
        const passwordHash = await bcrypt.hash(password, 12);
        const verification_otp = generateEmailToken();
        const hashed_otp = await bcrypt.hash(verification_otp, 12);
        if (user) {
            user = await prisma.user.update({
                where: { id: user.id },
                data: {
                    name,
                    password: passwordHash,
                    verificationToken: hashed_otp,
                    verificationTokenExpireDate: new Date(new Date().setHours(new Date().getHours() + 2)),
                }
            });
        }
        else {
            user = await prisma.user.create({
                data: {
                    name,
                    email,
                    password: passwordHash,
                    verificationToken: hashed_otp,
                    verificationTokenExpireDate: new Date(new Date().setHours(new Date().getHours() + 2)),
                },
            });
        }
        // Send OTP via email
        const emailResult = await sendVerificationEmail(user.email, user.name, verification_otp, { userAgent, ipAddress, isResend: false });
        if (!emailResult.success) {
            console.error("Failed to send verification email:", emailResult.error);
        }
        return successResponse(`OTP sent to the email ${user.email}. If not received please resend.`, {
            user: sanitizeUser(user),
        }, 201);
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
//=============================================VERIFY EMAIL OTP===================================================
export const verifyOTP = async (otp, email) => {
    try {
        const user = await prisma.user.findUnique({
            where: {
                email,
            },
        });
        if (!user) {
            return errorResponse("User not found", "USER_NOT_FOUND", 404);
        }
        if (user.isVerified) {
            return errorResponse("Account already verified", "ALREADY_VERIFIED", 400);
        }
        if (user.verificationTokenExpireDate < new Date()) {
            return errorResponse("OTP has expired. Please request a new OTP", "OTP_EXPIRED", 400);
        }
        const isMatch = await bcrypt.compare(otp, user.verificationToken);
        if (!isMatch) {
            if (user.wrongOTPCounts >= 5) {
                return errorResponse("Maximum attempts reached. Please request a new OTP", "MAX_ATTEMPTS_REACHED", 400);
            }
            await prisma.user.update({
                where: {
                    email: user.email,
                },
                data: {
                    wrongOTPCounts: {
                        increment: 1,
                    },
                },
            });
            return errorResponse(`Invalid OTP . Failed attempts: ${user.wrongOTPCounts + 1}`, "INVALID_OTP", 400);
        }
        await prisma.user.update({
            where: {
                email: user.email,
            },
            data: {
                isVerified: true,
                verificationToken: null,
                verificationTokenExpireDate: null,
                wrongOTPCounts: 0,
            },
        });
        void syncOwnerStoresVerification(user.id).catch((error) => {
            console.error("Failed to sync store verification:", error);
        });
        return successResponse("Account Verified Successfully", "VERIFY_SUCCESS", 201);
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
//=================================================RESEND EMAIL OTP============================================
export const resendEmail = async (email, // extracted server-side from verification cookie
ipAddress, userAgent) => {
    const user = await prisma.user.findUnique({
        where: {
            email,
        },
    });
    if (!user) {
        return errorResponse("User not found", "USER_NOT_FOUND", 404);
    }
    if (user.isVerified) {
        return errorResponse("Account already verified", "ALREADY_VERIFIED", 400);
    }
    if (user.lastOTPSentAt &&
        new Date().getTime() - user.lastOTPSentAt.getTime() < 60000) {
        return errorResponse("Please wait at least 1 minute before requesting a new OTP", "WAIT_BEFORE_REQUESTING", 429);
    }
    const new_otp = generateEmailToken();
    const hashed_otp = await bcrypt.hash(new_otp, 12);
    await prisma.user.update({
        where: {
            email: user.email,
        },
        data: {
            verificationToken: hashed_otp,
            verificationTokenExpireDate: new Date(new Date().setHours(new Date().getHours() + 2)),
            lastOTPSentAt: new Date(),
            wrongOTPCounts: 0,
        },
    });
    // Resend OTP via email
    const emailResult = await sendVerificationEmail(user.email, user.name, new_otp, { userAgent, ipAddress, isResend: true });
    if (!emailResult.success) {
        console.error("Failed to resend verification email:", emailResult.error);
    }
    return successResponse(`New OTP sent to the email address ${user.email}`, "NEW_OTP_SENT", 200);
};
//==================================================LOGIN======================================================
export const loginUser = async (email, password, userAgent, ipAddress) => {
    try {
        const user = await prisma.user.findUnique({
            where: { email },
        });
        if (!user) {
            return errorResponse("Invalid credentials", "INVALID_CREDENTIALS", 401);
        }
        if (user.provider !== Provider.LOCAL) {
            return errorResponse("This account was created using Google. Please sign in with Google.", "ACCOUNT_CREATED_WITH_GOOGLE", 400);
        }
        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return errorResponse("Invalid credentials", "INVALID_CREDENTIALS", 401);
        }
        if (!user.isActive) {
            return errorResponse("Account disabled", "ACCOUNT_DISABLED", 403);
        }
        if (!user.isVerified) {
            return errorResponse("Account not verified", "ACCOUNT_UNVERIFIED", 403);
        }
        return createSession(user.id, userAgent, ipAddress);
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
//==================================================REFRESH SESSION=============================================
export const refreshSession = async (refreshToken, userAgent, ipAddress) => {
    try {
        const incomingHash = hashToken(refreshToken);
        const storedToken = await prisma.refreshToken.findUnique({
            where: {
                tokenHash: incomingHash,
            },
            include: {
                user: {
                    include: {
                        sellerApplication: true,
                        sellerOnboarding: true
                    }
                }
            },
        });
        if (!storedToken) {
            return errorResponse("Invalid refresh token", "INVALID_REFRESH_TOKEN", 401);
        }
        if (storedToken.revokedAt) {
            return errorResponse("Refresh token revoked", "TOKEN_REVOKED", 401);
        }
        if (storedToken.expiresAt < new Date()) {
            return errorResponse("Refresh token expired", "TOKEN_EXPIRED", 401);
        }
        /*
         * Refresh token reuse detection
         */
        const currentDate = new Date().getTime();
        if (storedToken.usedAt &&
            storedToken.usedAt.getTime() - currentDate > 15000 //====================== Grace period ==================================
        ) {
            await prisma.refreshToken.updateMany({
                where: {
                    userId: storedToken.userId,
                },
                data: {
                    revokedAt: new Date(),
                },
            });
            return errorResponse("Refresh token reuse detected. Logged out from all devices.", "TOKEN_REUSE_DETECTED", 401);
        }
        else if (storedToken.usedAt &&
            storedToken.usedAt.getTime() - currentDate <= 15000) {
            return errorResponse("Refresh token recently used. Please try again.", "DUPLICATE_REQUEST", 401);
        }
        await prisma.refreshToken.update({
            where: {
                id: storedToken.id,
            },
            data: {
                usedAt: new Date(),
            },
        });
        const accessToken = signAccessToken({
            userId: storedToken.user.id,
            role: storedToken.user.platformRole,
        });
        const newRefreshToken = generateRefreshToken();
        const newHash = hashToken(newRefreshToken);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + REFRESH_DAYS);
        const replacement = await prisma.refreshToken.create({
            data: {
                userId: storedToken.userId,
                tokenHash: newHash,
                userAgent,
                ipAddress,
                expiresAt,
            },
        });
        await prisma.refreshToken.update({
            where: {
                id: storedToken.id,
            },
            data: {
                replacedByTokenId: replacement.id,
            },
        });
        return successResponse("Token refreshed successfully", {
            accessToken,
            refreshToken: newRefreshToken,
            user: {
                refresh: true,
                ...sanitizeUser(storedToken.user),
                own_dashboard: storedToken.user.sellerApplication ? true : false,
                onboardingStatus: storedToken.user.sellerOnboarding ? getNextOnboardingPage(storedToken.user.sellerOnboarding) : null,
                cart: await getCart(storedToken.userId),
            },
        });
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
//==============================================LOGOUT_USER====================================================
export const logoutUser = async (refreshToken) => {
    try {
        const tokenHash = hashToken(refreshToken);
        await prisma.refreshToken.updateMany({
            where: {
                tokenHash,
            },
            data: {
                revokedAt: new Date(),
            },
        });
        return successResponse("Logged out successfully");
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
//======================================LOGOUT FROM ALL DEVICES===================================================
export const revokeAllSessions = async (userId) => {
    try {
        await prisma.refreshToken.updateMany({
            where: {
                userId,
            },
            data: {
                revokedAt: new Date(),
            },
        });
        return successResponse("All sessions revoked");
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
//==========================================FORGOT PASSWORD=============================================
export const forgotPassword = async (email, userAgent, ipAddress) => {
    try {
        const user = await prisma.user.findUnique({
            where: { email },
        });
        // Always return success to prevent email enumeration
        if (!user || !user.isVerified || !user.isActive) {
            return successResponse("If an account with that email exists, a password reset link has been sent.");
        }
        // Generate a random reset token
        const rawToken = crypto.randomBytes(32).toString("hex");
        const hashedToken = hashToken(rawToken);
        // Store hashed token + expiry (30 minutes)
        await prisma.user.update({
            where: { id: user.id },
            data: {
                passwordResetToken: hashedToken,
                passwordResetTokenExpireDate: new Date(Date.now() + 30 * 60 * 1000),
            },
        });
        // Build the reset link
        let frontendUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:3000";
        if (!frontendUrl || frontendUrl === "undefined" || !frontendUrl.startsWith("http")) {
            frontendUrl = "http://localhost:3000";
        }
        const resetLink = `${frontendUrl}/reset-password?reset_token=${rawToken}&email=${encodeURIComponent(email)}`;
        // Send the email
        await sendPasswordResetEmail(email, user.name, resetLink, {
            userAgent,
            ipAddress,
        });
        return successResponse("If an account with that email exists, a password reset link has been sent.");
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
//==========================================RESET PASSWORD=============================================
export const resetPassword = async (email, resetToken, newPassword) => {
    try {
        const user = await prisma.user.findUnique({
            where: { email },
        });
        if (!user || !user.isActive || !user.isVerified) {
            return errorResponse("Invalid or expired reset link.", "INVALID_RESET_TOKEN", 400);
        }
        if (!user.passwordResetToken || !user.passwordResetTokenExpireDate) {
            return errorResponse("No password reset was requested.", "NO_RESET_REQUESTED", 400);
        }
        // Check expiry
        if (user.passwordResetTokenExpireDate < new Date()) {
            return errorResponse("Reset link has expired. Please request a new one.", "RESET_TOKEN_EXPIRED", 400);
        }
        // Verify the token
        const incomingHash = hashToken(resetToken);
        if (incomingHash !== user.passwordResetToken) {
            return errorResponse("Invalid or expired reset link.", "INVALID_RESET_TOKEN", 400);
        }
        // Hash new password and update
        const passwordHash = await bcrypt.hash(newPassword, 12);
        await prisma.user.update({
            where: { id: user.id },
            data: {
                password: passwordHash,
                passwordResetToken: null,
                passwordResetTokenExpireDate: null,
            },
        });
        // Revoke all refresh tokens (force re-login on all devices)
        await prisma.refreshToken.updateMany({
            where: { userId: user.id },
            data: { revokedAt: new Date() },
        });
        return successResponse("Password has been reset successfully. Please log in with your new password.");
    }
    catch (error) {
        console.error(error);
        return errorResponse("Internal server error", "INTERNAL_SERVER_ERROR", 500);
    }
};
//==========================================GOOGLE LOGIN====================================================
export const googleLogin = async (code, userAgent, ipAddress) => {
    try {
        const { tokens } = await googleClient.getToken(code);
        if (!tokens.id_token) {
            return errorResponse("Invalid Google token", "GOOGLE_ERROR", 401);
        }
        const ticket = await googleClient.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        if (!payload) {
            return errorResponse("Invalid Google payload", "GOOGLE_ERROR", 401);
        }
        const { sub, email, name, picture, email_verified } = payload;
        if (!email || !email_verified) {
            return errorResponse("Google email not verified", "GOOGLE_ERROR", 401);
        }
        // already linked account
        let user = await prisma.user.findUnique({
            where: {
                googleSub: sub,
            },
        });
        if (user) {
            await prisma.user.update({
                where: {
                    id: user.id,
                },
                data: {
                    avatar: picture ?? user.avatar,
                    lastLoginAt: new Date(),
                },
            });
            return createSession(user.id, userAgent, ipAddress);
        }
        const existingEmailUser = await prisma.user.findUnique({
            where: {
                email,
            },
        });
        // LOCAL ACCOUNT FOUND
        if (existingEmailUser && existingEmailUser.provider === Provider.LOCAL) {
            const mergeToken = signGoogleMergeToken({
                email,
                googleSub: sub,
                avatar: picture || undefined,
            });
            return {
                success: false,
                statusCode: 409,
                errorCode: "ACCOUNT_MERGE_REQUIRED",
                message: "Account already exists with this email.",
                data: {
                    email,
                    mergeToken,
                    name,
                    avatar: picture,
                },
            };
        }
        // CREATE GOOGLE ACCOUNT
        user = await prisma.user.create({
            data: {
                email,
                name: name ?? email.split("@")[0],
                avatar: picture,
                googleSub: sub,
                provider: Provider.GOOGLE,
                isVerified: true,
                lastLoginAt: new Date(),
            },
        });
        return createSession(user.id, userAgent, ipAddress);
    }
    catch (error) {
        console.error(error);
        return errorResponse("Google authentication failed", "GOOGLE_ERROR", 500);
    }
};
//==================================MERGE GOOGLE ACCOUNT===================================================
export const mergeGoogleAccount = async (email, password, avatar, googleSub, userAgent, ipAddress) => {
    const user = await prisma.user.findUnique({
        where: {
            email,
        },
    });
    if (!user) {
        return errorResponse("User not found", "USER_NOT_FOUND", 404);
    }
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
        return errorResponse("Invalid password", "INVALID_PASSWORD", 404);
    }
    const updatedUser = await prisma.user.update({
        where: {
            id: user.id,
        },
        data: {
            googleSub,
            avatar: user.avatar ?? avatar,
        },
    });
    return createSession(updatedUser.id, userAgent, ipAddress);
};
