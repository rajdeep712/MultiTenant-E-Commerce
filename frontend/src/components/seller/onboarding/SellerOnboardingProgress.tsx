import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { useSellerOnboarding, STEPS, STEP_LABELS } from "@/stores/seller-onboarding";
import type { OnboardingStep } from "@/types/seller";

const STEP_ROUTES: Record<OnboardingStep, string> = {
  register: "/seller/register",
  "business-info": "/seller/business-info",
  documents: "/seller/documents",
};

export default function SellerOnboardingProgress() {
  const { currentStep, completedSteps, canNavigateTo } = useSellerOnboarding();
  const progress = useSellerOnboarding((s) => s.getProgress());
  const currentIndex = STEPS.indexOf(currentStep);

  return (
    <div className="w-full">
      {/* Desktop stepper */}
      <div className="hidden sm:block">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-[#6d9d87]">
            Step {currentIndex + 1} of {STEPS.length}
          </span>
          <span className="text-xs font-semibold text-[#043b3b]">{progress}% complete</span>
        </div>
        {/* Progress bar */}
        <div className="h-1.5 w-full rounded-full bg-[#e0ebe4] mb-6 overflow-hidden">
          <div
            className="h-1.5 rounded-full bg-[#2dc088] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        {/* Steps */}
        <div className="flex items-center justify-between">
          {STEPS.map((step, i) => {
            const isCompleted = completedSteps.includes(step);
            const isCurrent = currentStep === step;
            const canNav = canNavigateTo(step);
            const label = STEP_LABELS[step];

            const content = (
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-all ${
                    isCompleted
                      ? "bg-[#2dc088] text-[#043b3b]"
                      : isCurrent
                        ? "bg-[#043b3b] text-white ring-4 ring-[#ccfbc3]/50"
                        : "bg-[#e0ebe4] text-[#6d9d87]"
                  }`}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : i + 1}
                </div>
                <span
                  className={`text-xs font-medium leading-tight text-center ${
                    isCurrent ? "text-[#043b3b]" : "text-[#6d9d87]"
                  }`}
                >
                  {label}
                </span>
              </div>
            );

            return canNav && !isCurrent ? (
              <Link key={step} to={STEP_ROUTES[step]} className="transition hover:opacity-80">
                {content}
              </Link>
            ) : (
              <div key={step}>{content}</div>
            );
          })}
        </div>
      </div>

      {/* Mobile stepper */}
      <div className="sm:hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-[#6d9d87]">
            Step {currentIndex + 1}/{STEPS.length}
          </span>
          <span className="text-xs font-semibold text-[#043b3b]">{progress}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#e0ebe4] overflow-hidden">
          <div
            className="h-1.5 rounded-full bg-[#2dc088] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-xs font-medium text-[#043b3b]">{STEP_LABELS[currentStep]}</p>
      </div>
    </div>
  );
}
