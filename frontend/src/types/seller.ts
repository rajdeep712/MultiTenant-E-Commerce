export type BusinessType = "individual" | "small_business" | "brand" | "company";

export type OnboardingStep =
  | "register"
  | "business-info"
  | "documents";

export interface SellerRegistration {
  fullName: string;
  email: string;
  phone: string;
  businessType: BusinessType;
  acceptTerms: boolean;
}

export interface BusinessInfo {
  storeName: string;
  storeSlug: string;
  storeDescription: string;
  category: string;
  yearsInBusiness: string;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  address: string;
  gstNumber: string;
  panNumber: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
}

export interface UploadedFile {
  name: string;
  size: number;
  type: string;
  preview?: string;
  status: "uploading" | "success" | "error";
  progress: number;
}

export interface SellerVerificationDocs {
  aadhaar?: UploadedFile;
  pan?: UploadedFile;
  passport?: UploadedFile;
  gstCertificate?: UploadedFile;
  tradeLicense?: UploadedFile;
  cancelledCheque?: UploadedFile;
  selfie?: UploadedFile;
}

export interface OnboardingState {
  currentStep: OnboardingStep;
  completedSteps: OnboardingStep[];
  registration: SellerRegistration;
  businessInfo: BusinessInfo;
  verificationDocs: SellerVerificationDocs;
}
