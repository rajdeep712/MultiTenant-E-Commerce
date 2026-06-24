import { Request, Response, NextFunction } from "express";
import prisma from "../db/prisma.js";
import { errorResponse } from "../utils/apiResponse.js";

type OnboardingStep =
  | "businessInfo"
  | "documents"
  | "reviewDone"
  | "reviewAccept"
  | "storeSetup"
  | "customization";

// Steps that can be guarded by this middleware
type GuardableStep = Exclude<OnboardingStep, "reviewDone">;

/**
 * Middleware factory that ensures the seller has completed
 * all previous onboarding steps before accessing the current one.
 *
 * Usage: requireOnboardingStep("documents") — requires businessInfo to be true.
 */
type key = "done" | "notDone";

export function requireOnboardingStep(requiredStep: GuardableStep) {
  // Define step order and what must be completed before each
  const prerequisites: Record<GuardableStep, Record<key, OnboardingStep[]>> = {
    businessInfo: {
      done: [],
      notDone: [
        "businessInfo",
        "documents",
        "reviewDone",
        "reviewAccept",
        "storeSetup",
        "customization",
      ],
    },
    documents: {
      done: ["businessInfo"],
      notDone: [
        "documents",
        "reviewDone",
        "reviewAccept",
        "storeSetup",
        "customization",
      ],
    },
    reviewAccept: {
      done: ["businessInfo", "documents", "reviewDone"],
      notDone: ["reviewAccept", "storeSetup", "customization"],
    },
    storeSetup: {
      done: ["businessInfo", "documents", "reviewDone", "reviewAccept"],
      notDone: ["storeSetup", "customization"],
    },
    customization: {
      done: [
        "businessInfo",
        "documents",
        "reviewDone",
        "reviewAccept",
        "storeSetup",
      ],
      notDone: ["customization"],
    },
  };

  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.userId!;

    if (!userId) {
      return res
        .status(401)
        .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        sellerOnboarding: true,
        sellerApplication: true,
      },
    });

    if (!user) {
      return res
        .status(404)
        .json(errorResponse("User not found.", "USER_NOT_FOUND", 404));
    }

    if (!user.sellerOnboarding || !user.sellerApplication) {
      return res
        .status(403)
        .json(
          errorResponse(
            "Seller application not found. Please complete account setup first.",
            "NO_SELLER_APPLICATION",
            403,
          ),
        );
    }

    // Check all prerequisites are completed
    const prereqs = prerequisites[requiredStep];

    for (const prereq_done of prereqs["done"]) {
      if (!user.sellerOnboarding[prereq_done]) {
        return res
          .status(403)
          .json(
            errorResponse(
              `Please complete the "${prereq_done.toUpperCase()}" step first.`,
              "STEP_NOT_COMPLETED",
              403,
            ),
          );
      }
    }
    for (const prereq_notdone of prereqs["notDone"]) {
      if (user.sellerOnboarding[prereq_notdone]) {
        return res
          .status(403)
          .json(
            errorResponse(
              `It seems you have already completed ${prereq_notdone.toUpperCase()} step. Please contact customer service.`,
              "STEP_NOT_COMPLETED",
              403,
            ),
          );
      }
    }

    req.user_businessType = user.sellerApplication.businessType;
    req.sellerApplicationID = user.sellerApplication.id;
    req.sellerOnboardingID = user.sellerOnboarding.id;

    next();
  };
}
