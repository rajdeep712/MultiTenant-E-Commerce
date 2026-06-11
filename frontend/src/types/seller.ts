export type BusinessType = "individual" | "small_business" | "brand" | "company";

export type OnboardingStep =
  | "register"
  | "verify"
  | "business-info"
  | "verification"
  | "setup"
  | "customize"
  | "completed";

export interface SellerRegistration {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  businessType: BusinessType;
  acceptTerms: boolean;
  acceptCommission: boolean;
}

export interface OtpVerification {
  otp: string[];
  verified: boolean;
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

export interface StoreSetup {
  logo?: UploadedFile;
  banner?: UploadedFile;
  tagline: string;
  categories: string[];
  deliveryRegions: string[];
  shippingCharge: number;
  freeShippingThreshold: number;
  codEnabled: boolean;
  upiEnabled: boolean;
  bankTransferEnabled: boolean;
}

export type LayoutTemplate = "minimal" | "modern" | "grid" | "luxury";
export type ButtonStyle = "rounded" | "pill" | "square";
export type CardStyle = "shadow" | "border" | "flat";
export type BadgeStyle = "pill" | "square" | "ribbon";
export type CartButtonStyle = "icon" | "text" | "icon-text";
export type ImageRatio = "square" | "portrait" | "landscape";
export type HeadingWeight = "normal" | "medium" | "semibold" | "bold";
export type TextScale = "sm" | "base" | "lg";

export interface StoreCustomization {
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  borderRadius: number;
  spacing: number;
  layoutTemplate: LayoutTemplate;
  darkMode: boolean;
  buttonStyle: ButtonStyle;
  cardStyle: CardStyle;
  sections: {
    heroBanner: boolean;
    featuredProducts: boolean;
    categories: boolean;
    testimonials: boolean;
    reviews: boolean;
    offers: boolean;
    newsletter: boolean;
    footerPromo: boolean;
  };
  typography: {
    headingWeight: HeadingWeight;
    productTitleSize: TextScale;
    textScale: TextScale;
  };
  productCard: {
    cardRadius: number;
    shadowIntensity: number;
    imageRatio: ImageRatio;
    badgeStyle: BadgeStyle;
    cartButtonStyle: CartButtonStyle;
  };
  navbar: {
    sticky: boolean;
    showSearch: boolean;
    showCategories: boolean;
    showCart: boolean;
  };
}

export interface OnboardingState {
  currentStep: OnboardingStep;
  completedSteps: OnboardingStep[];
  registration: SellerRegistration;
  otpVerification: OtpVerification;
  businessInfo: BusinessInfo;
  verificationDocs: SellerVerificationDocs;
  storeSetup: StoreSetup;
  customization: StoreCustomization;
}
