import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  OnboardingState,
  OnboardingStep,
  SellerRegistration,
  OtpVerification,
  BusinessInfo,
  SellerVerificationDocs,
  StoreSetup,
  StoreCustomization,
} from "@/types/seller";

const STEPS: OnboardingStep[] = [
  "register",
  "verify",
  "business-info",
  "verification",
  "setup",
  "customize",
  "completed",
];

const STEP_LABELS: Record<OnboardingStep, string> = {
  register: "Account Setup",
  verify: "Verification",
  "business-info": "Business Info",
  verification: "Documents",
  setup: "Store Setup",
  customize: "Customization",
  completed: "Complete",
};

const initialRegistration: SellerRegistration = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  businessType: "individual",
  acceptTerms: false,
  acceptCommission: false,
};

const initialBusinessInfo: BusinessInfo = {
  storeName: "",
  storeSlug: "",
  storeDescription: "",
  category: "",
  yearsInBusiness: "",
  country: "",
  state: "",
  city: "",
  pinCode: "",
  address: "",
  gstNumber: "",
  panNumber: "",
  accountHolderName: "",
  accountNumber: "",
  ifscCode: "",
};

const initialStoreSetup: StoreSetup = {
  tagline: "",
  categories: [],
  deliveryRegions: [],
  shippingCharge: 0,
  freeShippingThreshold: 500,
  codEnabled: true,
  upiEnabled: true,
  bankTransferEnabled: false,
};

const initialCustomization: StoreCustomization = {
  primaryColor: "#2dc088",
  secondaryColor: "#043b3b",
  fontFamily: "Inter",
  borderRadius: 12,
  spacing: 16,
  layoutTemplate: "modern",
  darkMode: false,
  buttonStyle: "pill",
  cardStyle: "shadow",
  sections: {
    heroBanner: true,
    featuredProducts: true,
    categories: true,
    testimonials: false,
    reviews: true,
    offers: true,
    newsletter: true,
    footerPromo: false,
  },
  typography: {
    headingWeight: "bold",
    productTitleSize: "sm",
    textScale: "base",
  },
  productCard: {
    cardRadius: 12,
    shadowIntensity: 2,
    imageRatio: "square",
    badgeStyle: "pill",
    cartButtonStyle: "icon",
  },
  navbar: {
    sticky: true,
    showSearch: true,
    showCategories: true,
    showCart: true,
  },
};

interface OnboardingStore extends OnboardingState {
  setCurrentStep: (step: OnboardingStep) => void;
  completeStep: (step: OnboardingStep) => void;
  updateRegistration: (data: Partial<SellerRegistration>) => void;
  updateOtp: (data: Partial<OtpVerification>) => void;
  updateBusinessInfo: (data: Partial<BusinessInfo>) => void;
  updateVerificationDocs: (data: Partial<SellerVerificationDocs>) => void;
  updateStoreSetup: (data: Partial<StoreSetup>) => void;
  updateCustomization: (data: Partial<StoreCustomization>) => void;
  getProgress: () => number;
  getStepIndex: (step: OnboardingStep) => number;
  canNavigateTo: (step: OnboardingStep) => boolean;
  reset: () => void;
}

export { STEPS, STEP_LABELS };

export const useSellerOnboarding = create<OnboardingStore>()(
  persist(
    (set, get) => ({
      currentStep: "register",
      completedSteps: [],
      registration: initialRegistration,
      otpVerification: { otp: ["", "", "", "", "", ""], verified: false },
      businessInfo: initialBusinessInfo,
      verificationDocs: {},
      storeSetup: initialStoreSetup,
      customization: initialCustomization,

      setCurrentStep: (step) => set({ currentStep: step }),

      completeStep: (step) =>
        set((s) => ({
          completedSteps: s.completedSteps.includes(step)
            ? s.completedSteps
            : [...s.completedSteps, step],
        })),

      updateRegistration: (data) =>
        set((s) => ({ registration: { ...s.registration, ...data } })),

      updateOtp: (data) =>
        set((s) => ({ otpVerification: { ...s.otpVerification, ...data } })),

      updateBusinessInfo: (data) =>
        set((s) => ({ businessInfo: { ...s.businessInfo, ...data } })),

      updateVerificationDocs: (data) =>
        set((s) => ({ verificationDocs: { ...s.verificationDocs, ...data } })),

      updateStoreSetup: (data) =>
        set((s) => ({ storeSetup: { ...s.storeSetup, ...data } })),

      updateCustomization: (data) =>
        set((s) => ({ customization: { ...s.customization, ...data } })),

      getProgress: () => {
        const { completedSteps } = get();
        return Math.round((completedSteps.length / (STEPS.length - 1)) * 100);
      },

      getStepIndex: (step) => STEPS.indexOf(step),

      canNavigateTo: (step) => {
        const { completedSteps } = get();
        const stepIndex = STEPS.indexOf(step);
        if (stepIndex === 0) return true;
        const previousStep = STEPS[stepIndex - 1];
        return completedSteps.includes(previousStep);
      },

      reset: () =>
        set({
          currentStep: "register",
          completedSteps: [],
          registration: initialRegistration,
          otpVerification: { otp: ["", "", "", "", "", ""], verified: false },
          businessInfo: initialBusinessInfo,
          verificationDocs: {},
          storeSetup: initialStoreSetup,
          customization: initialCustomization,
        }),
    }),
    { 
      name: "seller-onboarding",
      merge: (persisted, current) => {
        const p = persisted as Partial<OnboardingStore> | undefined;
        if (!p) return current;
        return {
          ...current,
          ...p,
          customization: {
            ...current.customization,
            ...(p.customization ?? {}),
            sections: { ...current.customization.sections, ...(p.customization?.sections ?? {}) },
            typography: { ...current.customization.typography, ...(p.customization?.typography ?? {}) },
            productCard: { ...current.customization.productCard, ...(p.customization?.productCard ?? {}) },
            navbar: { ...current.customization.navbar, ...(p.customization?.navbar ?? {}) },
          },
          registration: { ...current.registration, ...(p.registration ?? {}) },
          businessInfo: { ...current.businessInfo, ...(p.businessInfo ?? {}) },
          storeSetup: { ...current.storeSetup, ...(p.storeSetup ?? {}) },
        };
      },
    },
  ),
);
