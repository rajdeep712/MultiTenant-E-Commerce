import { Prisma } from "../../generated/prisma/client.js";

type User = Prisma.UserGetPayload<null>;

const ONBOARDING_STEPS = [
  { field: "businessInfo", page: "business-info" },
  { field: "documents", page: "documents" },
  { field: "reviewDone", page: "under-review" },
  { field: "reviewAccept", page: "review" },
  { field: "storeSetup", page: "store-setup" },
  { field: "customization", page: "customization" },
  { field: "completed", page: "completed" },
] as const;

export function getNextOnboardingPage(onboarding: Record<string, any>): string {
  for (const step of ONBOARDING_STEPS) {
    if (!onboarding[step.field]) {
      return step.page;
    }
  }
  return "completed";
}

export const sanitizeUser = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone || null,
  avatar: user.avatar,
  platformRole: user.platformRole,
  createdAt: user.createdAt,
});

export const generateEmailToken = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};