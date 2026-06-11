import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import OnboardingLayout from "@/components/seller/onboarding/OnboardingLayout";
import { useSellerOnboarding } from "@/stores/seller-onboarding";

export default function VerifyPage() {
  const navigate = useNavigate();
  const { otpVerification, updateOtp, completeStep, registration } = useSellerOnboarding();
  const [otp, setOtp] = useState<string[]>(otpVerification.otp);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [resendTimer, setResendTimer] = useState(30);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendTimer > 0) {
      const t = setTimeout(() => setResendTimer((v) => v - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendTimer]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    updateOtp({ otp: newOtp });
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newOtp = [...otp];
    pasted.split("").forEach((d, i) => { newOtp[i] = d; });
    setOtp(newOtp);
    updateOtp({ otp: newOtp });
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length !== 6) return;
    setStatus("loading");
    await new Promise((r) => setTimeout(r, 1500));
    // Mock: "123456" succeeds, anything else fails
    if (code === "123456") {
      setStatus("success");
      updateOtp({ verified: true });
      completeStep("verify");
      setTimeout(() => navigate("/seller/business-info"), 1000);
    } else {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2000);
    }
  };

  const handleResend = () => {
    setResendTimer(30);
    setOtp(["", "", "", "", "", ""]);
    updateOtp({ otp: ["", "", "", "", "", ""] });
    setStatus("idle");
  };

  return (
    <OnboardingLayout
      step="verify"
      title="Verify your account"
      subtitle="We sent a 6-digit code to your email"
    >
      <div className="mx-auto max-w-sm space-y-6">
        <div className="rounded-2xl bg-white p-6 shadow-sm text-center">
          <p className="text-sm text-[#6d9d87]">
            Code sent to <span className="font-medium text-[#224c44]">{registration.email || "your email"}</span>
          </p>
          <p className="mt-1 text-xs text-[#6d9d87]">Use <span className="font-mono font-medium">123456</span> for demo</p>

          {/* OTP Inputs */}
          <div className="mt-6 flex justify-center gap-2" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <motion.input
                key={i}
                ref={(el) => { inputRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                whileFocus={{ scale: 1.05 }}
                className={`h-12 w-12 rounded-xl border-2 text-center text-lg font-bold outline-none transition ${
                  status === "error"
                    ? "border-red-400 text-red-600"
                    : status === "success"
                      ? "border-[#2dc088] text-[#043b3b]"
                      : digit
                        ? "border-[#2dc088] text-[#043b3b]"
                        : "border-[#e0ebe4] text-[#224c44] focus:border-[#2dc088]"
                }`}
              />
            ))}
          </div>

          {/* Status */}
          {status === "success" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-[#2dc088]"
            >
              <CheckCircle2 className="h-4 w-4" /> Verified successfully!
            </motion.div>
          )}
          {status === "error" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-red-500"
            >
              <AlertCircle className="h-4 w-4" /> Invalid code. Try again.
            </motion.div>
          )}

          {/* Resend */}
          <div className="mt-5">
            {resendTimer > 0 ? (
              <p className="text-xs text-[#6d9d87]">Resend code in {resendTimer}s</p>
            ) : (
              <button onClick={handleResend} className="text-xs font-medium text-[#2dc088] hover:underline">
                Resend code
              </button>
            )}
          </div>
        </div>

        {/* Verify button */}
        <button
          onClick={handleVerify}
          disabled={otp.join("").length !== 6 || status === "loading" || status === "success"}
          className="w-full rounded-full bg-[#2dc088] py-3 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375] disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {status === "loading" && <Loader2 className="h-4 w-4 animate-spin" />}
          {status === "loading" ? "Verifying..." : status === "success" ? "Verified!" : "Verify & Continue"}
        </button>
      </div>
    </OnboardingLayout>
  );
}
