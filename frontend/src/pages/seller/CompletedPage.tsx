import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Package, Upload, LayoutDashboard, PartyPopper } from "lucide-react";
import OnboardingLayout from "@/components/seller/onboarding/OnboardingLayout";
import { useSellerOnboarding, STEP_LABELS } from "@/stores/seller-onboarding";

export default function CompletedPage() {
  const { completedSteps } = useSellerOnboarding();
  const [showConfetti, setShowConfetti] = useState(true);
  const progress = Math.round((completedSteps.length / 6) * 100);

  useEffect(() => {
    const t = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(t);
  }, []);

  const checklist = [
    { step: "register", label: "Account Created" },
    { step: "verify", label: "Email Verified" },
    { step: "business-info", label: "Business Info Added" },
    { step: "verification", label: "Documents Uploaded" },
    { step: "setup", label: "Store Configured" },
    { step: "customize", label: "Store Customized" },
  ] as const;

  return (
    <OnboardingLayout step="completed" title="" subtitle="">
      <div className="mx-auto max-w-lg text-center space-y-6">
        {/* Success animation */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
          className="relative mx-auto flex h-24 w-24 items-center justify-center"
        >
          <div className="absolute inset-0 rounded-full bg-[#ccfbc3] animate-ping opacity-30" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#2dc088]">
            {showConfetti ? (
              <PartyPopper className="h-8 w-8 text-[#043b3b]" />
            ) : (
              <CheckCircle2 className="h-8 w-8 text-[#043b3b]" />
            )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <h1 className="text-2xl font-bold text-[#043b3b]">You're all set! 🎉</h1>
          <p className="mt-2 text-sm text-[#6d9d87]">
            Your seller account is ready. Start adding products and grow your business.
          </p>
        </motion.div>

        {/* Progress circle */}
        <div className="inline-flex items-center gap-3 rounded-full bg-[#ccfbc3]/30 px-4 py-2">
          <span className="text-2xl font-bold text-[#043b3b]">{progress}%</span>
          <span className="text-xs text-[#6d9d87]">Onboarding Complete</span>
        </div>

        {/* Checklist */}
        <div className="rounded-2xl bg-white p-5 shadow-sm text-left">
          <h3 className="text-sm font-semibold text-[#043b3b] mb-3">Setup Checklist</h3>
          <ul className="space-y-2.5">
            {checklist.map(({ step, label }) => {
              const done = completedSteps.includes(step);
              return (
                <li key={step} className="flex items-center gap-2.5">
                  <div className={`flex h-5 w-5 items-center justify-center rounded-full ${done ? "bg-[#2dc088]" : "bg-[#e0ebe4]"}`}>
                    {done && <CheckCircle2 className="h-3 w-3 text-[#043b3b]" />}
                  </div>
                  <span className={`text-sm ${done ? "text-[#224c44]" : "text-[#6d9d87]"}`}>{label}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Actions */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Link
            to="/seller/dashboard"
            className="flex flex-col items-center gap-2 rounded-xl bg-[#043b3b] p-4 text-white transition hover:bg-[#224c44]"
          >
            <LayoutDashboard className="h-5 w-5" />
            <span className="text-xs font-medium">Dashboard</span>
          </Link>
          <button className="flex flex-col items-center gap-2 rounded-xl bg-[#2dc088] p-4 text-[#043b3b] transition hover:bg-[#24a375]">
            <Package className="h-5 w-5" />
            <span className="text-xs font-medium">Add Product</span>
          </button>
          <button className="flex flex-col items-center gap-2 rounded-xl border border-[#e0ebe4] bg-white p-4 text-[#224c44] transition hover:bg-[#f0f7f0]">
            <Upload className="h-5 w-5" />
            <span className="text-xs font-medium">Import</span>
          </button>
        </div>
      </div>
    </OnboardingLayout>
  );
}
