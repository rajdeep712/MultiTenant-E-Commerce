export type OnboardingStep =
  | "ACCOUNT_SETUP"
  | "BUSINESS_INFO"
  | "DOCUMENT_UPLOAD"
  | "DOCUMENTS_REUPLOAD"
  | "UNDER_REVIEW"
  | "UNDER_MANUAL_REVIEW"
  | "REVIEW_APPROVED"
  | "REVIEW_REJECTED";

export type BusinessType =
  | "INDIVIDUAL"
  | "SMALL_BUSINESS"
  | "BRAND"
  | "COMPANY";

export interface OnboardingUser {
  name: string;
  email: string;
}

export interface SubmissionDocument {
  id: string;
  documentType: string;
  cloudinaryUrl: string;
}

export interface SubmissionInfo {
  id: string;
  submissionNumber: number;
  status: string;
  riskScore: number | null;
  extractedData: Record<string, any> | null;
  documentIssues: Record<string, any> | null;
  rejectionReasons: string[] | null;
  submittedAt: string;
  processedAt: string | null;
  documents: SubmissionDocument[];
}

export interface VendorStatus {
  id: string | null;
  status: string | null;
  error: string | null;
  syncedAt: string | null;
}

export interface SellerStatusResponse {
  hasApplication: boolean;
  pageToRender: string;
  businessType?: BusinessType;
  noOfSubmissions?: number;
  info?: SubmissionInfo | null;
  vendor?: VendorStatus | null;
  sellerApplication?: {
    storeName?: string | null;
    storeSlug?: string | null;
    vendor?: VendorStatus | null;
  } | null;
}

export interface AccountSetupResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    nextStep: OnboardingStep;
    businessType: BusinessType;
  }
}

export interface BusinessInfoResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    nextStep: OnboardingStep;
    businessType: BusinessType;
  }
}

export interface DocumentUploadResponse {
  success: boolean;
  message: string;
  data: {
    status: string;
  };
}
