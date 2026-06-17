import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  User,
  Building2,
  Award,
  Factory,
  Loader2,
  Mail,
  Phone,
  CheckCircle2,
  LogIn,
} from "lucide-react";
import { z } from "zod";
import OnboardingLayout from "@/components/seller/onboarding/OnboardingLayout";
import { useSellerOnboarding } from "@/stores/seller-onboarding";
import type { BusinessType } from "@/types/seller";

// ─── Zod Schema ──────────────────────────────────────────────────────
const registrationSchema = z.object({
  businessType: z.enum(["individual", "small_business", "brand", "company"], {
    errorMap: () => ({ message: "Please select a business type" }),
  }),
  fullName: z.string().min(2, "Full name is required"),
  phone: z.string().min(10, "Enter a valid phone number"),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "You must accept the Terms of Service" }),
  }),
});

// ─── Constants ───────────────────────────────────────────────────────
const BUSINESS_TYPES: { value: BusinessType; label: string; icon: typeof User; desc: string }[] = [
  { value: "individual", label: "Individual", icon: User, desc: "Sell as a person" },
  { value: "small_business", label: "Small Business", icon: Building2, desc: "Small team or shop" },
  { value: "brand", label: "Brand", icon: Award, desc: "Established brand" },
  { value: "company", label: "Company", icon: Factory, desc: "Registered company" },
];

// TODO: Replace with actual auth state from your auth store
// For now using a mock. You'll connect this to your real auth context.
function useAuth() {
  // Mock: assume logged in for development. Replace with real auth store.
  return {
    isLoggedIn: true, // Change to false to test the login prompt
    user: {
      name: "Rajdeep",
      email: "rajdeep@example.com",
    },
  };
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { registration, updateRegistration, completeStep } = useSellerOnboarding();
  const { isLoggedIn, user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // If not logged in, show login prompt
  if (!isLoggedIn) {
    return (
      <OnboardingLayout
        step="register"
        title="Become a Seller"
        subtitle="You need to be logged in to register as a seller"
      >
        <div className="mx-auto max-w-md">
          <div className="rounded-2xl border border-[#e0ebe4] bg-white p-6 shadow-sm sm:p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ccfbc3]/60 to-[#2dc088]/20">
              <LogIn className="h-6 w-6 text-[#2dc088]" />
            </div>
            <h2 className="text-lg font-bold text-[#043b3b]">Login Required</h2>
            <p className="mt-2 text-sm text-[#6d9d87] leading-relaxed">
              Please log in or create an account first, then come back to register as a seller.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                to="/login"
                className="rounded-xl bg-[#2dc088] px-6 py-2.5 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375]"
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="rounded-xl border border-[#e0ebe4] px-6 py-2.5 text-sm font-medium text-[#224c44] transition hover:bg-[#f0f7f0]"
              >
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </OnboardingLayout>
    );
  }

  const handleSubmit = async () => {
    const result = registrationSchema.safeParse({
      businessType: registration.businessType,
      fullName: registration.fullName || user?.name || "",
      phone: registration.phone,
      acceptTerms: registration.acceptTerms,
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setLoading(true);

    // TODO: Call POST /api/seller/account-setup with { phone, businessType }
    await new Promise((r) => setTimeout(r, 1200));

    completeStep("register");
    setLoading(false);
    navigate("/seller/business-info");
  };

  // Pre-fill name from user if registration.fullName is empty
  const displayName = registration.fullName || user?.name || "";
  const displayEmail = user?.email || "";

  return (
    <OnboardingLayout
      step="register"
      title="Seller Account Setup"
      subtitle="Tell us about yourself and your business type"
    >
      <div className="max-w-lg mx-auto sm:mx-0 space-y-5">
        {/* Business Type Selection */}
        <div className="rounded-2xl border border-[#e0ebe4] bg-white p-5 shadow-sm sm:p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6d9d87] mb-3">
            Business Type
          </h3>
          {errors.businessType && (
            <p className="mb-2 text-xs text-red-500">{errors.businessType}</p>
          )}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {BUSINESS_TYPES.map((t) => (
              <motion.button
                key={t.value}
                whileTap={{ scale: 0.97 }}
                onClick={() => updateRegistration({ businessType: t.value })}
                className={`flex flex-col items-center gap-1.5 rounded-xl p-3.5 text-center transition-all ${
                  registration.businessType === t.value
                    ? "bg-[#ccfbc3]/40 ring-2 ring-[#2dc088] shadow-sm"
                    : "bg-[#f0f7f0] ring-1 ring-[#e0ebe4] hover:ring-[#6d9d87]"
                }`}
              >
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    registration.businessType === t.value ? "bg-[#2dc088]/20" : "bg-white"
                  }`}
                >
                  <t.icon
                    className={`h-4 w-4 ${
                      registration.businessType === t.value ? "text-[#2dc088]" : "text-[#6d9d87]"
                    }`}
                  />
                </div>
                <span className="text-xs font-medium text-[#224c44]">{t.label}</span>
                <span className="text-[10px] leading-tight text-[#6d9d87]">{t.desc}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Personal Details */}
        <div className="rounded-2xl border border-[#e0ebe4] bg-white p-5 shadow-sm sm:p-6 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6d9d87]">
            Your Details
          </h3>

          {/* Name (prefilled) */}
          <div>
            <label className="text-xs font-medium text-[#6d9d87]">Full Name</label>
            <div className="relative mt-1.5">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6d9d87]" />
              <input
                type="text"
                value={displayName}
                onChange={(e) => updateRegistration({ fullName: e.target.value })}
                placeholder="John Doe"
                className="input-field pl-10"
              />
            </div>
            {errors.fullName && <p className="mt-1 text-xs text-red-500">{errors.fullName}</p>}
          </div>

          {/* Email (prefilled, read-only) */}
          <div>
            <label className="text-xs font-medium text-[#6d9d87]">Email</label>
            <div className="mt-1.5 flex items-center rounded-xl border border-[#e0ebe4] bg-[#f0f7f0] px-3 py-2.5">
              <Mail className="mr-2 h-4 w-4 text-[#6d9d87]" />
              <span className="flex-1 text-sm text-[#224c44]">{displayEmail}</span>
              <CheckCircle2 className="h-4 w-4 text-[#2dc088]" />
            </div>
          </div>

          {/* Phone */}
          <div>
            <label className="text-xs font-medium text-[#6d9d87]">Phone Number</label>
            <div className="relative mt-1.5">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6d9d87]" />
              <input
                type="tel"
                value={registration.phone}
                onChange={(e) => updateRegistration({ phone: e.target.value })}
                placeholder="+91 9876543210"
                className="input-field pl-10"
              />
            </div>
            {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
          </div>
        </div>

        {/* Terms */}
        <div className="rounded-2xl border border-[#e0ebe4] bg-white p-5 shadow-sm sm:p-6">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={registration.acceptTerms}
              onChange={(e) => updateRegistration({ acceptTerms: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-[#e0ebe4] accent-[#2dc088]"
            />
            <span className="text-sm text-[#224c44] leading-relaxed">
              I accept the{" "}
              <a href="#" className="font-medium text-[#2dc088] hover:underline">
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="#" className="font-medium text-[#2dc088] hover:underline">
                Privacy Policy
              </a>
            </span>
          </label>
          {errors.acceptTerms && (
            <p className="mt-2 ml-7 text-xs text-red-500">{errors.acceptTerms}</p>
          )}
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2dc088] py-3.5 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375] disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {loading ? "Setting up..." : "Continue to Business Info →"}
        </button>
      </div>
    </OnboardingLayout>
  );
}
