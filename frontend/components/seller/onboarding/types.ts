export type OnboardingStep =
  | "ACCOUNT_SETUP"
  | "BUSINESS_INFO"
  | "DOCUMENT_UPLOAD"
  | "UNDER_REVIEW";

export type BusinessType =
  | "INDIVIDUAL"
  | "SMALL_BUSINESS"
  | "BRAND"
  | "COMPANY";

export interface OnboardingUser {
  name: string;
  email: string;
}

export interface SellerStatusResponse {
  step: OnboardingStep;
  businessType: BusinessType | null;
  user: OnboardingUser;
}

export interface AccountSetupResponse {
  success: boolean;
  nextStep: OnboardingStep;
  businessType: BusinessType;
  onboardingData: {
    businessType: BusinessType;
  };
}

export interface BusinessInfoResponse {
  success: boolean;
  nextStep: OnboardingStep;
}
