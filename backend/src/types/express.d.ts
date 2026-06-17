import { AccessTokenPayload } from "../services/jwt.service.js";
import BusinessType from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
      user_businessType?: BusinessType;
      sellerApplicationID?: string;
      sellerOnboardingID?: string;
    }
  }
}
