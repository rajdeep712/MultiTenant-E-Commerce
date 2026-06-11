import { useEffect } from "react";
import { motion } from "framer-motion";
import Navbar from "@/components/layout/Navbar";
import SellerOnboardingProgress from "./SellerOnboardingProgress";
import { useSellerOnboarding } from "@/stores/seller-onboarding";
import type { OnboardingStep } from "@/types/seller";

interface OnboardingLayoutProps {
  step: OnboardingStep;
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  wide?: boolean;
}

export default function OnboardingLayout({
  step,
  children,
  title,
  subtitle,
  wide = false,
}: OnboardingLayoutProps) {
  const setCurrentStep = useSellerOnboarding((s) => s.setCurrentStep);

  useEffect(() => {
    setCurrentStep(step);
  }, [step, setCurrentStep]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className={`mx-auto px-4 py-8 ${wide ? "max-w-7xl" : "max-w-3xl"}`}>
        <SellerOnboardingProgress />

        <motion.div
          key={step}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="mt-8"
        >
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-[#043b3b] md:text-3xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-sm text-[#6d9d87]">{subtitle}</p>
            )}
          </div>

          {children}
        </motion.div>
      </div>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#e0ebe4] bg-background py-6">
        <div className="mx-auto flex max-w-3xl items-center justify-center px-4">
          <span className="text-xs text-[#6d9d87]">
            © 2026 Marketly. Seller Onboarding
          </span>
        </div>
      </footer>
    </div>
  );
}
