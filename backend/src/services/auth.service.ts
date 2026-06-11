import bcrypt from "bcrypt";

import prisma from "../db/prisma.js";

import {
  generateRefreshToken,
  hashToken,
} from "./hash.service.js";

import {
  signAccessToken,
} from "./jwt.service.js";

import {
  successResponse,
  errorResponse,
} from "../utils/apiResponse.js";
import { generateEmailToken, sanitizeUser } from "../utils/helper_funs.js";
import { randomUUID } from "crypto";

const REFRESH_DAYS = Number(
  process.env.REFRESH_TOKEN_DAYS || 30
);


// ==========================================REGISTER===========================================
export const registerUser = async (
  name: string,
  email: string,
  password: string,
  userAgent?: string,
  ipAddress?: string
) => {
  try {
    const existingUser =
      await prisma.user.findUnique({
        where: { email },
      });

    if (existingUser) {
      return errorResponse(
        "Email already registered",
        "EMAIL_ALREADY_EXISTS",
        409
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const verification_otp = generateEmailToken()
    const hashed_otp = await bcrypt.hash(verification_otp, 12)

    const user =
      await prisma.user.create({
        data: {
          name,
          email,
          password:passwordHash,
          verificationToken: hashed_otp,
          verificationTokenExpireDate: new Date(new Date().setHours(new Date().getHours() + 2)),
        },
      });

    //=============================SEND THE OTP IN EMAIL=========================

    return successResponse(
      "OTP sent to the email. If not received please resend.",
      {
        user: sanitizeUser(user),
      },
      201
    );
  } catch (error) {
    console.error(error);

    return errorResponse(
      "Internal server error",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
};

//=============================================VERIFY EMAIL OTP===================================================
export const verifyOTP = async(
  otp: string,
  email: string  // extracted server-side from verification cookie
) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        email
      }
    })

    if (!user) {
      return errorResponse(
        "User not found",
        "USER_NOT_FOUND",
        404
      )
    }

    if (user.isVerified) {
      return errorResponse(
        "Account already verified",
        "ALREADY_VERIFIED",
        400
      )
    }

    const isMatch = await bcrypt.compare(otp, user.verificationToken)

    if (user.verificationTokenExpireDate < new Date()) {
      return errorResponse(
        "OTP has expired. Please request a new OTP",
        "OTP_EXPIRED",
        400
      )
    }


    if (!isMatch) {
      if (user.wrongOTPCounts >= 5) {
        return errorResponse(
          "Maximum attempts reached. Please request a new OTP",
          "MAX_ATTEMPTS_REACHED",
          400
        )
      }

      await prisma.user.update({
        where: { 
          email: user.email
        },
        data: {
          wrongOTPCounts: {
            increment: 1
          }
        }
      })

      return errorResponse(
        `Invalid OTP . Failed attempts: ${user.wrongOTPCounts + 1}`,
        "INVALID_OTP",
        400
      )
    }

    await prisma.user.update({
      where: {
        email: user.email
      },
      data: {
        isVerified: true,
        verificationToken: "null",
        verificationTokenExpireDate: "null",
        wrongOTPCounts: 0
      }
    })

    return successResponse(
      "Account Verified Successfully",
      "VERIFY_SUCCESS",
      201
    )
  } catch(error) {
    return errorResponse(
      "Internal server error",
      "INTERNAL_SERVER_ERROR",
      500
    )
  }
}



//=================================================RESEND EMAIL OTP============================================
export const resendEmail = async (
  email: string  // extracted server-side from verification cookie
) => {
  const user = await prisma.user.findUnique({
    where: {
      email
    }
  })

  if(!user) {
    return errorResponse(
      "User not found",
      "USER_NOT_FOUND",
      404
    )
  }

  if (user.isVerified) {
    return errorResponse(
      "Account already verified",
      "ALREADY_VERIFIED",
      400
    )
  }

  if (user.lastOTPSentAt
    && new Date().getTime() - user.lastOTPSentAt.getTime() < 60000
  ) {
    return errorResponse(
      "Please wait at least 1 minute before requesting a new OTP",
      "WAIT_BEFORE_REQUESTING",
      429
    )
  }

  const new_otp = generateEmailToken()
  const hashed_otp = await bcrypt.hash(new_otp, 12)

  await prisma.user.update({
    where: {
      email: user.email
    },
    data: {
      verificationToken: hashed_otp,
      verificationTokenExpireDate: new Date(new Date().setHours(new Date().getHours() + 2)),
      lastOTPSentAt: new Date()
    }
  })

  
  //==============================================RESEND EMAIL OTP================================================
  return successResponse(
    "New OTP sent to the email address",
    "NEW_OTP_SENT",
    200
  )
}


//==================================================LOGIN======================================================
export const loginUser = async (
  email: string,
  password: string,
  userAgent?: string,
  ipAddress?: string
) => {
  try {
    const user =
      await prisma.user.findUnique({
        where: { email },
      });

    if (!user) {
      return errorResponse(
        "Invalid credentials",
        "INVALID_CREDENTIALS",
        401
      );
    }

    const passwordMatch =
      await bcrypt.compare(
        password,
        user.passwordHash
      );

    if (!passwordMatch) {
      return errorResponse(
        "Invalid credentials",
        "INVALID_CREDENTIALS",
        401
      );
    }

    if (!user.isActive) {
      return errorResponse(
        "Account disabled",
        "ACCOUNT_DISABLED",
        403
      );
    }

    if (!user.isVerified) {
      return errorResponse(
        "Account not verified",
        "ACCOUNT_UNVERIFIED",
        403
      )
    }

    const accessToken =
      signAccessToken({
        userId: user.id,
        role: user.platformRole,
      });

    const refreshToken =
      generateRefreshToken();

    const tokenHash =
      hashToken(refreshToken);

    const expiresAt =
      new Date();

    expiresAt.setDate(
      expiresAt.getDate() +
        REFRESH_DAYS
    );

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        userAgent,
        ipAddress,
        expiresAt,
      },
    });

    return successResponse(
      "Login successful",
      {
        user: sanitizeUser(user),
        accessToken,
        refreshToken,
      }
    );
  } catch (error) {
    console.error(error);

    return errorResponse(
      "Internal server error",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
};

//==================================================REFRESH SESSION=============================================
export const refreshSession = async (
  refreshToken: string,
  userAgent?: string,
  ipAddress?: string
) => {
  try {
    const incomingHash =
      hashToken(refreshToken);

    const storedToken =
      await prisma.refreshToken.findUnique({
        where: {
          tokenHash:
            incomingHash,
        },
        include: {
          user: true,
        },
      });

    if (!storedToken) {
      return errorResponse(
        "Invalid refresh token",
        "INVALID_REFRESH_TOKEN",
        401
      );
    }

    if (
      storedToken.revokedAt
    ) {
      return errorResponse(
        "Refresh token revoked",
        "TOKEN_REVOKED",
        401
      );
    }

    if (
      storedToken.expiresAt <
      new Date()
    ) {
      return errorResponse(
        "Refresh token expired",
        "TOKEN_EXPIRED",
        401
      );
    }

    /*
     * Refresh token reuse detection
     */
    const currentDate = new Date().getTime()
    if (
      storedToken.usedAt && storedToken.usedAt.getTime() - currentDate > 15000      //====================== Grace period ==================================
    ) {
      await prisma.refreshToken.updateMany({
        where: {
          userId:
            storedToken.userId,
        },
        data: {
          revokedAt:
            new Date(),
        },
      });

      return errorResponse(
        "Refresh token reuse detected. Logged out from all devices.",
        "TOKEN_REUSE_DETECTED",
        401
      );
    } else if (storedToken.usedAt && storedToken.usedAt.getTime() - currentDate <= 15000) {
      return errorResponse(
        "Refresh token recently used. Please try again.",
        "DUPLICATE_REQUEST",
        401
      )
    }

    await prisma.refreshToken.update({
      where: {
        id: storedToken.id,
      },
      data: {
        usedAt: new Date(),
      },
    });

    const accessToken =
      signAccessToken({
        userId:
          storedToken.user.id,
        role:
          storedToken.user
            .platformRole,
      });

    const newRefreshToken =
      generateRefreshToken();

    const newHash =
      hashToken(
        newRefreshToken
      );

    const expiresAt =
      new Date();

    expiresAt.setDate(
      expiresAt.getDate() +
        REFRESH_DAYS
    );

    const replacement =
      await prisma.refreshToken.create({
        data: {
          userId:
            storedToken.userId,
          tokenHash:
            newHash,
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
        replacedByTokenId:
          replacement.id,
      },
    });

    return successResponse(
      "Token refreshed successfully",
      {
        accessToken,
        refreshToken: newRefreshToken,
        user: sanitizeUser(storedToken.user),
      }
    );
  } catch (error) {
    console.error(error);

    return errorResponse(
      "Internal server error",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
};


//==============================================LOGOUT_USER====================================================
export const logoutUser = async (
  refreshToken: string
) => {
  try {
    const tokenHash =
      hashToken(refreshToken);

    await prisma.refreshToken.updateMany({
      where: {
        tokenHash,
      },
      data: {
        revokedAt:
          new Date(),
      },
    });

    return successResponse(
      "Logged out successfully"
    );
  } catch (error) {
    console.error(error);

    return errorResponse(
      "Internal server error",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
};

//======================================LOGOUT FROM ALL DEVICES===================================================
export const revokeAllSessions =
  async (userId: string) => {
    try {
      await prisma.refreshToken.updateMany({
        where: {
          userId,
        },
        data: {
          revokedAt:
            new Date(),
        },
      });

      return successResponse(
        "All sessions revoked"
      );
    } catch (error) {
      console.error(error);

      return errorResponse(
        "Internal server error",
        "INTERNAL_SERVER_ERROR",
        500
      );
    }
  };