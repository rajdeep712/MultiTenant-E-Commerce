"use client";

import { useState, useEffect, useRef } from "react";
import { motion, type Variants } from "framer-motion";
import { ArrowLeft, Loader2, Check, LoaderIcon, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface OTPVerificationFormProps {
  email: string;
  onBack: () => void;
  onSuccess: () => void;
  setGlobalLoading?: (loading: boolean) => void;
}

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

// Spinner Loader
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <LoaderIcon
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}


export function OTPVerificationForm({
  email,
  onBack,
  onSuccess,
  setGlobalLoading,
}: OTPVerificationFormProps) {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [timer, setTimer] = useState(60);
  const [attempts, setAttempts] = useState(0);
  const otpRef = useRef<React.ComponentRef<typeof InputOTP>>(null);

  // Ref to guard the auto-submit from firing while a request is already in-flight.
  // Using a ref (not state) so reading it inside the useEffect is always current
  // without adding it to the dependency array.
  const loadingRef = useRef(false);

  // Sync local loading/resending with parent globalLoading
  useEffect(() => {
    setGlobalLoading?.(loading || resending);
  }, [loading, resending, setGlobalLoading]);

  // Resend Countdown Timer
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timer]);

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (otp.length < 6) {
      toast.error("Please enter the 6-digit OTP.");
      return;
    }
    // Guard: don't fire if already loading
    if (loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    try {
      const response = await api.post("/auth/verify-email", { otp });

      if (response.data.success) {
        toast.success("Account verified successfully! Please log in.");
        setAttempts(0);
        onSuccess();
      } else {
        const msg = response.data.message || "Invalid verification code.";
        toast.error(msg);
        // Clear OTP so the user must re-enter a new one.
        // This prevents the stale-value from triggering a re-submit.
        setOtp("");
        if (msg.includes("Maximum attempts")) {
          setAttempts(5);
        } else {
          const match = msg.match(/Failed attempts: (\d+)/);
          if (match) setAttempts(parseInt(match[1], 10));
        }
      }
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || "Verification failed. Please try again.";
      toast.error(errorMessage);
      // Clear OTP on error too
      setOtp("");
      const match = errorMessage.match(/Failed attempts: (\d+)/);
      if (match) setAttempts(parseInt(match[1], 10));
      if (errorMessage.includes("Maximum attempts")) setAttempts(5);
    } finally {
      setLoading(false);
      loadingRef.current = false;
      // Defer focus until after React re-renders with disabled=false.
      // Calling focus() while the input is still disabled is a no-op.
      setTimeout(() => otpRef.current?.focus(), 0);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;

    setResending(true);
    try {
      const response = await api.post("/auth/resend-otp");

      if (response.data.success) {
        toast.success("OTP has been resent to your email.");
        setTimer(60);
        setOtp("");
        setAttempts(0);
        // Re-focus after resend so the user can type immediately
        setTimeout(() => otpRef.current?.focus(), 0);
      } else {
        toast.error(response.data.message || "Failed to resend OTP.");
      }
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || "Failed to resend OTP. Please try again.";
      toast.error(errorMessage);
    } finally {
      setResending(false);
    }
  };

  // Auto-submit ONLY when OTP length reaches 6.
  // Depends on [otp] only — NOT [attempts] — so updating attempts after
  // a failed attempt does NOT re-trigger this effect.
  useEffect(() => {
    if (otp.length === 6 && attempts < 5 && !loadingRef.current) {
      handleVerify();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const isLocked = attempts >= 5;

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className={`w-full max-w-[400px] flex flex-col justify-center ${loading || resending ? "pointer-events-none" : ""
        }`}
    >
      {/* Eyebrow */}
      <motion.div variants={item}>
        <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-5">
          <span className="w-8 h-px bg-foreground/30" />
          Verification
        </span>
      </motion.div>

      {/* Heading */}
      <motion.h2
        variants={item}
        className="text-4xl sm:text-5xl font-display tracking-tight text-foreground"
      >
        Verify Email
      </motion.h2>

      {/* Subtitle / Email Info */}
      <motion.p variants={item} className="mt-3 text-sm text-muted-foreground">
        OTP has been sent to{" "}
        <strong className="text-foreground font-medium">{email}</strong>. Please
        check your inbox and enter the 6-digit code below.
      </motion.p>

      {/* Locked-out warning */}
      {isLocked && (
        <motion.p
          variants={item}
          className="mt-4 text-sm text-destructive font-medium"
        >
          Too many incorrect attempts. Please resend a new OTP.
        </motion.p>
      )}

      {/* OTP Input Form */}
      <form onSubmit={handleVerify} className="mt-8 space-y-6">
        <motion.div
          variants={item}
          className="flex flex-col items-center justify-center"
        >
          <InputOTP
            ref={otpRef}
            maxLength={6}
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            value={otp}
            onChange={setOtp}
            disabled={loading || resending || isLocked}
            containerClassName="w-full flex justify-center"
          >
            <InputOTPGroup className="gap-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot
                  key={i}
                  index={i}
                  className="w-12 h-12 text-base rounded-lg border disabled:opacity-50 disabled:bg-foreground/[0.03]"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </motion.div>

        {/* Resend button / Timer */}
        <motion.div variants={item} className="text-center text-xs">
          {timer > 0 ? (
            <span className="text-muted-foreground font-mono">
              Resend code in{" "}
              <strong className="text-foreground font-semibold">{timer}s</strong>
            </span>
          ) : (
            <button
              type="button"
              disabled={resending || loading}
              onClick={handleResend}
              className="text-foreground hover:text-foreground/80 font-medium underline underline-offset-4 cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {resending && <Loader2 className="w-3 h-3 animate-spin" />}
              Resend OTP
            </button>
          )}
        </motion.div>

        {/* Action Buttons */}
        <motion.div variants={item} className="space-y-3 pt-2">
          <div className={`w-full ${loading || otp.length < 6 || isLocked || resending ? "cursor-not-allowed" : ""}`}>

            <Button
              type="submit"
              disabled={loading || otp.length < 6 || isLocked || resending}
              className={`w-full h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-opacity cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${isLocked || loading || otp.length < 6 || resending ? "opacity-40 pointer-events-none" : ""}`}
            >
              {loading ? (
                <>
                  <Spinner />
                </>
              ) : (
                <>
                  <span className="flex items-center justify-center gap-1.5">
                    Verify Account
                  </span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={onBack}
            disabled={loading || resending}
            className="w-full h-10 rounded-full text-sm font-medium flex items-center justify-center gap-2 cursor-pointer hover:bg-foreground/[0.03] disabled:opacity-50"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            Go back
          </Button>
        </motion.div>
      </form>
    </motion.div>
  );
}
