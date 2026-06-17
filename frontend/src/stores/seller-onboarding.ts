import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  OnboardingState,
  OnboardingStep,
  SellerRegistration,
  BusinessInfo,
  SellerVerificationDocs,
} from "@/types/seller";

const STEPS: OnboardingStep[] = ["register", "business-info", "documents"];

const STEP_LABELS: Record<OnboardingStep, string> = {
  register: "Account Setup",
  "business-info": "Business Info",
  documents: "Documents",
};

const initialRegistration: SellerRegistration = {
  fullName: "",
  email: "",
  phone: "",
  businessType: "individual",
  acceptTerms: false,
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

interface OnboardingStore extends OnboardingState {
  setCurrentStep: (step: OnboardingStep) => void;
  completeStep: (step: OnboardingStep) => void;
  updateRegistration: (data: Partial<SellerRegistration>) => void;
  updateBusinessInfo: (data: Partial<BusinessInfo>) => void;
  updateVerificationDocs: (data: Partial<SellerVerificationDocs>) => void;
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
      businessInfo: initialBusinessInfo,
      verificationDocs: {},

      setCurrentStep: (step) => set({ currentStep: step }),

      completeStep: (step) =>
        set((s) => ({
          completedSteps: s.completedSteps.includes(step)
            ? s.completedSteps
            : [...s.completedSteps, step],
        })),

      updateRegistration: (data) =>
        set((s) => ({ registration: { ...s.registration, ...data } })),

      updateBusinessInfo: (data) =>
        set((s) => ({ businessInfo: { ...s.businessInfo, ...data } })),

      updateVerificationDocs: (data) =>
        set((s) => ({ verificationDocs: { ...s.verificationDocs, ...data } })),

      getProgress: () => {
        const { currentStep, completedSteps } = get();
        const validCompleted = completedSteps.filter((s) => STEPS.includes(s));
        const currentIndex = STEPS.indexOf(currentStep);
        // Progress = completed steps count, but at minimum show current step position
        const stepsCompleted = Math.max(validCompleted.length, currentIndex);
        return Math.min(100, Math.round((stepsCompleted / STEPS.length) * 100));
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
          businessInfo: initialBusinessInfo,
          verificationDocs: {},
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
          // Filter out steps that no longer exist in the new flow
          completedSteps: (p.completedSteps ?? []).filter((s) => STEPS.includes(s as OnboardingStep)) as OnboardingStep[],
          currentStep: STEPS.includes(p.currentStep as OnboardingStep) ? (p.currentStep as OnboardingStep) : "register",
          registration: { ...current.registration, ...(p.registration ?? {}) },
          businessInfo: { ...current.businessInfo, ...(p.businessInfo ?? {}) },
        };
      },
    },
  ),
);
