import jwt, {type SignOptions} from "jsonwebtoken";

export interface AccessTokenPayload {
  userId: string;
  role: string;
}

export interface VerificationTokenPayload {
  email: string;
}

export const signAccessToken = (
  payload: AccessTokenPayload
) => {
    return jwt.sign(payload, process.env.JWT_ACCESS_SECRET!, {
      expiresIn: (process.env.ACCESS_TOKEN_EXPIRES || "15m") as SignOptions["expiresIn"]
    });
};

export const verifyAccessToken = (
  token: string
) => {
  return jwt.verify(
    token,
    process.env.JWT_ACCESS_SECRET!
  ) as AccessTokenPayload;
};

/**
 * Short-lived token used to identify the user during email verification flow.
 * Expires in 2 hours (matches OTP expiry).
 */
export const signVerificationToken = (
  payload: VerificationTokenPayload
) => {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET!, {
    expiresIn: "2h" as SignOptions["expiresIn"]
  });
};

export const verifyVerificationToken = (
  token: string
) => {
  return jwt.verify(
    token,
    process.env.JWT_ACCESS_SECRET!
  ) as VerificationTokenPayload;
};