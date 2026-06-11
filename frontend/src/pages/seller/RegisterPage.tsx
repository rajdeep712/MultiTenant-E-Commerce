import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, User, Building2, Award, Factory, Loader2 } from "lucide-react";
import OnboardingLayout from "@/components/seller/onboarding/OnboardingLayout";
import { useSellerOnboarding } from "@/stores/seller-onboarding";
import type { BusinessType } from "@/types/seller";

const BUSINESS_TYPES: { value: BusinessType; label: string; icon: typeof User; desc: string }[] = [
  { value: "individual", label: "Individual", icon: User, desc: "Sell as a person" },
  { value: "small_business", label: "Small Business", icon: Building2, desc: "Small team" },
  { value: "brand", label: "Brand", icon: Award, desc: "Established brand" },
  { value: "company", label: "Company", icon: Factory, desc: "Registered company" },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { registration, updateRegistration, completeStep } = useSellerOnboarding();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!registration.fullName.trim()) e.fullName = "Full name is required";
    if (!registration.email.includes("@")) e.email = "Valid email is required";
    if (registration.phone.length < 10) e.phone = "Valid phone number is required";
    if (registration.password.length < 8) e.password = "Minimum 8 characters";
    if (registration.password !== registration.confirmPassword) e.confirmPassword = "Passwords don't match";
    if (!registration.acceptTerms) e.acceptTerms = "You must accept terms";
    if (!registration.acceptCommission) e.acceptCommission = "You must accept commission policy";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    completeStep("register");
    setLoading(false);
    navigate("/seller/verify");
  };

  return (
    <OnboardingLayout
      step="register"
      title="Create your seller account"
      subtitle="Start selling to millions of customers on Marketly"
    >
      <div className="space-y-6">
        {/* Business Type */}
        <div>
          <label className="text-sm font-medium text-[#224c44]">Business Type</label>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {BUSINESS_TYPES.map((t) => (
              <motion.button
                key={t.value}
                whileTap={{ scale: 0.97 }}
                onClick={() => updateRegistration({ businessType: t.value })}
                className={`flex flex-col items-center gap-2 rounded-xl p-4 text-center transition ${
                  registration.businessType === t.value
                    ? "bg-[#ccfbc3]/50 ring-2 ring-[#2dc088]"
                    : "bg-white ring-1 ring-[#e0ebe4] hover:ring-[#6d9d87]"
                }`}
              >
                <t.icon className={`h-5 w-5 ${registration.businessType === t.value ? "text-[#2dc088]" : "text-[#6d9d87]"}`} />
                <span className="text-xs font-medium text-[#224c44]">{t.label}</span>
                <span className="text-[10px] text-[#6d9d87]">{t.desc}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Personal Information */}
        <div className="rounded-2xl bg-white p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-[#043b3b]">Personal Information</h3>

          <Field label="Full Name" error={errors.fullName}>
            <input
              type="text"
              value={registration.fullName}
              onChange={(e) => updateRegistration({ fullName: e.target.value })}
              placeholder="John Doe"
              className="input-field"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" error={errors.email}>
              <input
                type="email"
                value={registration.email}
                onChange={(e) => updateRegistration({ email: e.target.value })}
                placeholder="john@example.com"
                className="input-field"
              />
            </Field>
            <Field label="Phone Number" error={errors.phone}>
              <input
                type="tel"
                value={registration.phone}
                onChange={(e) => updateRegistration({ phone: e.target.value })}
                placeholder="+91 9876543210"
                className="input-field"
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Password" error={errors.password}>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={registration.password}
                  onChange={(e) => updateRegistration({ password: e.target.value })}
                  placeholder="Min 8 characters"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6d9d87] hover:text-[#224c44]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <Field label="Confirm Password" error={errors.confirmPassword}>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={registration.confirmPassword}
                  onChange={(e) => updateRegistration({ confirmPassword: e.target.value })}
                  placeholder="Re-enter password"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6d9d87] hover:text-[#224c44]"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
          </div>
        </div>

        {/* Agreements */}
        <div className="space-y-3">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={registration.acceptTerms}
              onChange={(e) => updateRegistration({ acceptTerms: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-[#e0ebe4] accent-[#2dc088]"
            />
            <span className="text-sm text-[#224c44]">
              I accept the <a href="#" className="font-medium text-[#2dc088] underline">Terms of Service</a> and <a href="#" className="font-medium text-[#2dc088] underline">Privacy Policy</a>
            </span>
          </label>
          {errors.acceptTerms && <p className="text-xs text-red-500 ml-7">{errors.acceptTerms}</p>}

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={registration.acceptCommission}
              onChange={(e) => updateRegistration({ acceptCommission: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-[#e0ebe4] accent-[#2dc088]"
            />
            <span className="text-sm text-[#224c44]">
              I accept the <a href="#" className="font-medium text-[#2dc088] underline">Commission Policy</a> (5-15% per sale)
            </span>
          </label>
          {errors.acceptCommission && <p className="text-xs text-red-500 ml-7">{errors.acceptCommission}</p>}
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full rounded-full bg-[#2dc088] py-3 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375] disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Creating account..." : "Continue"}
        </button>
      </div>
    </OnboardingLayout>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-[#6d9d87]">{label}</label>
      <div className="mt-1">{children}</div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
