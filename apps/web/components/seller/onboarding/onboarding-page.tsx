"use client";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Check } from "lucide-react";
import { AnimatedSpinner } from "@/components/ui/animated-spinner";
import type { OnboardingStep, BusinessType, OnboardingUser } from "./types";
import { AccountSetupStep } from "./steps/account-setup";
import { BusinessInfoStep } from "./steps/business-info";
import { DocumentUploadStep } from "./steps/document-upload";
import {
  UnderReviewStep,
  UnderManualReviewStep,
  ReviewApprovedStep,
  ReviewRejectedStep,
  PreviousSubmissions,
} from "./steps/review-states";
import type { SubmissionInfo, VendorStatus } from "./types";

// PROGRESS_STEPS for progress display
const PROGRESS_STEPS: { key: string; label: string }[] = [
  { key: "ACCOUNT_SETUP", label: "Account Setup" },
  { key: "BUSINESS_INFO", label: "Business Info" },
  { key: "DOCUMENTS", label: "Documents" },
  { key: "REVIEW", label: "Review" },
];

// ─── Progress Panel (Left, Dark) ──────────────────────────────────────────────

function ProgressPanel({
  currentIndex,
  reviewPending,
}: {
  currentIndex: number;
  reviewPending: boolean;
}) {
  return (
    <div className="h-full flex flex-col justify-between px-10 xl:px-14 py-10">
      {/* Top — Branding + Motivational Text */}
      <div>
        <Link href="/" className="inline-flex items-center gap-1.5 mb-12">
          <span className="font-display text-lg text-white tracking-tight">
            Marketly
          </span>
          <span className="text-white/30 font-mono text-[9px] mt-0.5">TM</span>
        </Link>

        <div className="mb-10">
          <h2 className="text-[1.7rem] xl:text-[2rem] font-display text-white leading-[1.1] tracking-tight mb-3">
            Launch your{" "}
            <span className="relative inline-block">
              storefront.
              <span className="absolute -bottom-1 left-0 right-0 h-2.5 bg-white/10" />
            </span>
          </h2>
          <p className="text-[13px] text-white/50 leading-relaxed max-w-[240px]">
            Set up your seller account, list products, and start reaching
            customers — completely free.
          </p>
        </div>
      </div>

      {/* Middle — PROGRESS_STEPS */}
      <div className="flex flex-col items-start">
        {PROGRESS_STEPS.map((step, i) => {
          // For the Review step (index 3): show as complete only if not pending
          const isComplete =
            i < currentIndex ||
            (i === currentIndex && i === 3 && !reviewPending);
          const isCurrent = i === currentIndex && !(i === 3 && !reviewPending);

          return (
            <div key={step.key} className="flex flex-col items-start">
              {/* Step Row */}
              <div className="flex items-center gap-3.5">
                {/* Node */}
                <div className="relative flex items-center justify-center w-7 h-7">
                  {/* Spinner for current step */}
                  {isCurrent && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <AnimatedSpinner size={28} invert />
                    </div>
                  )}

                  {/* Circle */}
                  <motion.div
                    className={`relative z-10 w-5 h-5 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${isComplete
                      ? "bg-white border-white"
                      : isCurrent
                        ? "bg-white/10 border-white/70"
                        : "bg-transparent border-white/20"
                      }`}
                    layout
                  >
                    {isComplete && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 20,
                        }}
                      >
                        <Check className="w-3 h-3 text-[#0b0805]" />
                      </motion.div>
                    )}
                    {isCurrent && (
                      <motion.div
                        className="w-1.5 h-1.5 rounded-full bg-white"
                        animate={{ scale: [1, 1.3, 1] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      />
                    )}
                  </motion.div>
                </div>

                {/* Label */}
                <span
                  className={`text-sm font-medium transition-all duration-500 ${isCurrent
                    ? "text-white"
                    : isComplete
                      ? "text-white/70"
                      : "text-white/30"
                    }`}
                >
                  {step.label}
                </span>
              </div>

              {/* Connector line */}
              {i < PROGRESS_STEPS.length - 1 && (
                <div className="relative w-px h-10 ml-[13px] my-1">
                  {/* Dashed background */}
                  <div className="absolute inset-0 border-l-2 border-dashed border-white/15" />
                  {/* Solid fill (animates on completion) */}
                  <motion.div
                    className="absolute top-0 left-[-0.5px] w-[2px] bg-white/70 rounded-full"
                    initial={{ height: "0%" }}
                    animate={{ height: isComplete ? "100%" : "0%" }}
                    transition={{
                      duration: 0.6,
                      ease: [0.22, 1, 0.36, 1],
                      delay: 0.15,
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom — Info */}
      <div className="space-y-3 pt-6 border-t border-white/[0.08]">
        <p className="text-[11px] text-white/40 font-mono">
          Step {currentIndex + 1} of {PROGRESS_STEPS.length}
        </p>
        <p className="text-[11px] text-white/25 leading-relaxed">
          Need help?{" "}
          <Link
            href="mailto:support@marketly.shop"
            className="underline underline-offset-2 hover:text-white/40 transition-colors"
          >
            support@marketly.shop
          </Link>
        </p>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function SellerOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<OnboardingStep | null>(
    null
  );
  const [businessType, setBusinessType] = useState<BusinessType | null>(
    null
  );
  const [user, setUser] = useState<OnboardingUser | null>(null);
  const [submissionInfo, setSubmissionInfo] = useState<SubmissionInfo | null>(
    null,
  );
  const [totalSubmissions, setTotalSubmissions] = useState(0);
  const [vendor, setVendor] = useState<VendorStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [globalLoading, setGlobalLoading] = useState(false);

  // Map backend pageToRender → frontend OnboardingStep
  function mapPageToStep(page: string): OnboardingStep {
    switch (page) {
      case "account-setup":
        return "ACCOUNT_SETUP";
      case "business-info":
        return "BUSINESS_INFO";
      case "documents":
        return "DOCUMENT_UPLOAD";
      case "documents-reupload":
        return "DOCUMENTS_REUPLOAD";
      case "under-review":
        return "UNDER_REVIEW";
      case "under-manual-review":
        return "UNDER_MANUAL_REVIEW";
      case "review-approved":
        return "REVIEW_APPROVED";
      case "review-rejected":
        return "REVIEW_REJECTED";
      default:
        return "ACCOUNT_SETUP";
    }
  }

  // Map step to progress index
  function getProgressIndex(s: OnboardingStep): number {
    switch (s) {
      case "ACCOUNT_SETUP":
        return 0;
      case "BUSINESS_INFO":
        return 1;
      case "DOCUMENT_UPLOAD":
      case "DOCUMENTS_REUPLOAD":
        return 2;
      case "UNDER_REVIEW":
      case "UNDER_MANUAL_REVIEW":
      case "REVIEW_APPROVED":
      case "REVIEW_REJECTED":
        return 3;
      default:
        return 0;
    }
  }

  // Whether review step should show as "in progress" (spinner) or completed (tick)
  function isReviewPending(s: OnboardingStep): boolean {
    return s === "UNDER_REVIEW" || s === "UNDER_MANUAL_REVIEW";
  }

  const loadStatus = useCallback(async (silent = false) => {
    try {
      const res = await api.get("/seller/status");
      const data = res.data.data;

      if (data.pageToRender === "store-setup") {
        router.replace("/seller/store-setup");
        return;
      }

      if (data.pageToRender === "customization") {
        router.replace("/seller/store-customization");
        return;
      }

      if (data.pageToRender === "completed") {
        window.location.href = "/dashboard";
        return;
      }

      setError(null);
      setStep(mapPageToStep(data.pageToRender));
      setBusinessType(data.businessType || null);
      setSubmissionInfo(data.info || null);
      setTotalSubmissions(data.noOfSubmissions || 0);
      setVendor(data.vendor || data.sellerApplication?.vendor || null);
      setUser({ name: data.name || "", email: data.email || "" });
      setLoading(false);
    } catch {
      if (!silent) {
        setError("Unable to load. Please try again.");
        setLoading(false);
      }
    }
  }, [router]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const currentIndex = step ? getProgressIndex(step) : 0;

  if (loading) {
    return (
      <main className="fixed inset-0 bg-[#f9f9f8] flex items-center justify-center">
        <div className="w-5 h-5 rounded-full border-2 border-foreground/30 border-t-foreground animate-spin" />
      </main>
    );
  }

  if (error || !step) {
    return (
      <main className="fixed inset-0 bg-[#f9f9f8] flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            {error || "Something went wrong."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="text-sm underline text-foreground"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className={`fixed inset-0 flex ${globalLoading && "pointer-events-none"}`}>
      {/* LEFT — Dark Progress Panel (30%) */}
      <div className="hidden lg:flex lg:w-[30%] shrink-0 bg-[#0b0805] relative overflow-hidden">
        {/* Subtle gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.015] via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 w-full">
          <ProgressPanel
            currentIndex={currentIndex}
            reviewPending={step ? isReviewPending(step) : false}
          />
        </div>
      </div>

      {/* RIGHT — Light Form Area (70%) */}
      <div
        className="flex-1 bg-background relative"
        style={{ height: "100vh" }}
      >
        {/* Noise */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.02]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Header - fixed at top */}
        <header className="sticky top-0 z-20 bg-background flex items-center justify-between px-6 sm:px-8 h-14">
          {/* Mobile brand + back */}
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors group lg:hidden"
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
            Home
          </Link>
          <div className="lg:hidden flex items-center gap-1.5">
            <span className="font-display text-base tracking-tight">
              Marketly
            </span>
          </div>
          {/* Desktop back */}
          <Link
            href="/"
            className="hidden lg:inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors group"
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
            Back to home
          </Link>
          <div />
        </header>

        {/* Scrollable content area */}
        <div
          className="h-[calc(100vh-56px)] overflow-y-auto"
          data-lenis-prevent
        >
          {/* Mobile progress */}
          <div className="lg:hidden px-6 sm:px-8 pb-4 pt-2">
            <div className="flex items-center gap-1.5">
              {PROGRESS_STEPS.map((s, i) => (
                <div key={s.key} className="flex items-center gap-1.5">
                  <div
                    className={`w-2.5 h-2.5 rounded-full transition-all ${i < currentIndex ? "bg-foreground" : i === currentIndex ? "bg-foreground ring-2 ring-foreground/20" : "bg-foreground/15"}`}
                  />
                  {i < PROGRESS_STEPS.length - 1 && (
                    <div
                      className={`w-5 h-0.5 rounded-full ${i < currentIndex ? "bg-foreground/50" : "bg-foreground/10"}`}
                    />
                  )}
                </div>
              ))}
              <span className="ml-3 text-[10px] font-mono text-muted-foreground">
                Step {currentIndex + 1}/{PROGRESS_STEPS.length}
              </span>
            </div>
          </div>

          {/* Form */}
          <div className="flex items-start justify-center px-6 sm:px-10 lg:px-16 xl:px-24 py-8 lg:py-10">
            <AnimatePresence mode="wait">
              {step === "ACCOUNT_SETUP" && (
                <motion.div
                  key="account-setup"
                  className="w-full max-w-[540px]"
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -60 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <AccountSetupStep
                    user={user!}
                    onComplete={(res) => {
                      setStep(res.data.nextStep);
                      setBusinessType(res.data.businessType);
                    }}
                  />
                </motion.div>
              )}

              {step === "BUSINESS_INFO" && businessType && (
                <motion.div
                  key="business-info"
                  className="w-full max-w-[600px]"
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -60 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <BusinessInfoStep
                    businessType={businessType}
                    onComplete={(res) => {
                      setStep(res.data.nextStep);
                      setBusinessType(res.data.businessType);
                    }}
                    setGlobalLoading={setGlobalLoading}
                  />
                </motion.div>
              )}

              {step === "DOCUMENT_UPLOAD" && businessType && (
                <motion.div
                  key="docs"
                  className="w-full max-w-[600px]"
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -60 }}
                  transition={{ duration: 0.4 }}
                >
                  <DocumentUploadStep
                    businessType={businessType}
                    onComplete={() => {
                      setStep("UNDER_REVIEW");
                    }}
                    setGlobalLoading={setGlobalLoading}
                  />
                </motion.div>
              )}

              {step === "UNDER_REVIEW" && (
                <motion.div
                  key="under-review"
                  className="w-full max-w-[500px]"
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -60 }}
                  transition={{ duration: 0.4 }}
                >
                  <UnderReviewStep />
                </motion.div>
              )}

              {step === "UNDER_MANUAL_REVIEW" && (
                <motion.div
                  key="manual-review"
                  className="w-full max-w-[500px]"
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -60 }}
                  transition={{ duration: 0.4 }}
                >
                  <UnderManualReviewStep />
                </motion.div>
              )}

              {step === "DOCUMENTS_REUPLOAD" && businessType && (
                <motion.div
                  key="docs-reupload"
                  className="w-full max-w-[600px]"
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -60 }}
                  transition={{ duration: 0.4 }}
                >
                  <PreviousSubmissions
                    currentInfo={submissionInfo}
                    totalSubmissions={totalSubmissions}
                  />
                  <DocumentUploadStep
                    businessType={businessType}
                    onComplete={() => {
                      setStep("UNDER_REVIEW");
                    }}
                    setGlobalLoading={setGlobalLoading}
                  />
                </motion.div>
              )}

              {step === "REVIEW_APPROVED" && (
                <motion.div
                  key="approved"
                  className="w-full max-w-[560px]"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <ReviewApprovedStep
                    info={submissionInfo}
                    vendor={vendor}
                    onRefreshVendor={() => loadStatus(true)}
                    onProceed={(storeData) => {
                      sessionStorage.setItem("store-setup", JSON.stringify(storeData));
                      router.push("/seller/store-setup");
                    }}
                  />
                </motion.div>
              )}

              {step === "REVIEW_REJECTED" && (
                <motion.div
                  key="rejected"
                  className="w-full max-w-[560px]"
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -60 }}
                  transition={{ duration: 0.4 }}
                >
                  <ReviewRejectedStep info={submissionInfo} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </main>
  );
}
