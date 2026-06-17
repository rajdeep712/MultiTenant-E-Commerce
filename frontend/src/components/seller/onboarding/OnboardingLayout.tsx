import { useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Store, TrendingUp, Shield } from "lucide-react";
import { useSellerOnboarding, STEPS, STEP_LABELS } from "@/stores/seller-onboarding";
import type { OnboardingStep } from "@/types/seller";

interface OnboardingLayoutProps {
  step: OnboardingStep;
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  backTo?: string;
}

const STEP_ROUTES: Record<OnboardingStep, string> = {
  register: "/seller/register",
  "business-info": "/seller/business-info",
  documents: "/seller/documents",
};

const LEFT_PANEL_CONTENT: Record<OnboardingStep, { heading: string; description: string; features: { icon: typeof Store; text: string }[] }> = {
  register: {
    heading: "Start your journey",
    description: "Create your seller account and join thousands of businesses growing on Marketly.",
    features: [
      { icon: Store, text: "Launch your store in minutes" },
      { icon: TrendingUp, text: "Reach millions of customers" },
      { icon: Shield, text: "Secure payments & protection" },
    ],
  },
  "business-info": {
    heading: "Tell us about your business",
    description: "Help us understand your business so we can set up the best experience for you and your customers.",
    features: [
      { icon: Store, text: "Custom storefront URL" },
      { icon: TrendingUp, text: "Category-specific tools" },
      { icon: Shield, text: "Verified seller badge" },
    ],
  },
  documents: {
    heading: "Verify your identity",
    description: "Upload your documents to get verified. This builds trust with customers and unlocks all seller features.",
    features: [
      { icon: Shield, text: "Verified seller badge on your store" },
      { icon: TrendingUp, text: "Higher visibility in search" },
      { icon: Store, text: "Access to premium features" },
    ],
  },
};

export default function OnboardingLayout({
  step,
  children,
  title,
  subtitle,
  backTo,
}: OnboardingLayoutProps) {
  const navigate = useNavigate();
  const { currentStep, completedSteps, setCurrentStep, canNavigateTo } = useSellerOnboarding();
  const progress = useSellerOnboarding((s) => s.getProgress());
  const currentIndex = STEPS.indexOf(step);
  const panel = LEFT_PANEL_CONTENT[step];

  useEffect(() => {
    setCurrentStep(step);
  }, [step, setCurrentStep]);

  // Determine back navigation
  const previousStep = currentIndex > 0 ? STEPS[currentIndex - 1] : null;
  const backPath = backTo || (previousStep ? STEP_ROUTES[previousStep] : null);

  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      {/* ─── Left Panel ─── */}
      <div className="relative hidden lg:flex lg:w-[42%] xl:w-[38%] flex-col justify-between bg-[#043b3b] p-10 xl:p-14">
        {/* Decorative elements */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-[#2dc088]/10 blur-3xl" />
          <div className="absolute bottom-20 right-0 h-56 w-56 rounded-full bg-[#ccfbc3]/8 blur-3xl" />
        </div>

        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2dc088]">
              <span className="text-base font-bold text-[#043b3b]">M</span>
            </div>
            <span className="text-xl font-semibold text-white">Marketly</span>
          </Link>

          <motion.div
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-14"
          >
            <h2 className="text-2xl font-bold leading-snug text-white xl:text-3xl">
              {panel.heading}
            </h2>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/60">
              {panel.description}
            </p>

            <div className="mt-8 space-y-3.5">
              {panel.features.map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.08 }}
                  className="flex items-center gap-3"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2dc088]/15">
                    <f.icon className="h-4 w-4 text-[#2dc088]" />
                  </div>
                  <span className="text-sm text-white/80">{f.text}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Step indicators */}
        <div className="relative z-10 space-y-3">
          <p className="text-xs font-medium text-white/40 uppercase tracking-wider">Progress</p>
          <div className="space-y-2">
            {STEPS.map((s, i) => {
              const isCompleted = completedSteps.includes(s);
              const isCurrent = step === s;
              const canNav = canNavigateTo(s);

              const indicator = (
                <div className={`flex items-center gap-3 rounded-lg px-3 py-2 transition ${
                  isCurrent ? "bg-white/10" : "bg-transparent"
                }`}>
                  <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    isCompleted
                      ? "bg-[#2dc088] text-[#043b3b]"
                      : isCurrent
                        ? "bg-white text-[#043b3b]"
                        : "bg-white/10 text-white/50"
                  }`}>
                    {isCompleted ? <Check className="h-3 w-3" /> : i + 1}
                  </div>
                  <span className={`text-sm ${isCurrent ? "text-white font-medium" : "text-white/50"}`}>
                    {STEP_LABELS[s]}
                  </span>
                </div>
              );

              return canNav && !isCurrent ? (
                <Link key={s} to={STEP_ROUTES[s]} className="block hover:opacity-80 transition">
                  {indicator}
                </Link>
              ) : (
                <div key={s}>{indicator}</div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─── Right Panel ─── */}
      <div className="flex flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex items-center justify-between border-b border-[#e0ebe4] bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-3">
            {backPath && (
              <button onClick={() => navigate(backPath)} className="text-[#6d9d87] hover:text-[#043b3b]">
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2dc088]">
                <span className="text-xs font-bold text-[#043b3b]">M</span>
              </div>
              <span className="text-base font-semibold text-[#043b3b]">Marketly</span>
            </Link>
          </div>
          <span className="text-xs text-[#6d9d87]">
            Step {currentIndex + 1}/{STEPS.length}
          </span>
        </header>

        {/* Mobile progress bar */}
        <div className="lg:hidden px-4 pt-3">
          <div className="h-1 w-full rounded-full bg-[#e0ebe4] overflow-hidden">
            <div
              className="h-1 rounded-full bg-[#2dc088] transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
            {/* Back button (desktop) */}
            {backPath && (
              <button
                onClick={() => navigate(backPath)}
                className="mb-5 hidden lg:inline-flex items-center gap-1.5 text-sm text-[#6d9d87] hover:text-[#043b3b] transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            )}

            {/* Title */}
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <h1 className="text-xl font-bold tracking-tight text-[#043b3b] sm:text-2xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-[#6d9d87]">{subtitle}</p>
              )}
            </motion.div>

            {/* Form content */}
            <motion.div
              key={`content-${step}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.05 }}
              className="mt-6"
            >
              {children}
            </motion.div>
          </div>

          {/* Footer */}
          <footer className="border-t border-[#e0ebe4] bg-white px-4 py-4 text-center">
            <p className="text-xs text-[#6d9d87]">© 2026 Marketly. All rights reserved.</p>
          </footer>
        </div>
      </div>
    </div>
  );
}
