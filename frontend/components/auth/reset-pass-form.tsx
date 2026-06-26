"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, type Variants } from "framer-motion";
import { LoaderIcon, ArrowRight, Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PlainInput } from "@/components/ui/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";

// ── Schema ────────────────────────────────────────────────────────────────────
const passwordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password must be at most 100 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type FormData = z.infer<typeof passwordSchema>;

// ── Spinner ───────────────────────────────────────────────────────────────────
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

// ── Animations ────────────────────────────────────────────────────────────────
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

// ── Component ─────────────────────────────────────────────────────────────────
export default function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  const resetToken = searchParams.get("reset_token");

  const [isReady, setIsReady] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "", confirmPassword: "" },
    mode: "onChange",
  });

  const { isSubmitting, isValid, isDirty } = form.formState;
  const isDisabled = isSubmitting || !isValid || !isDirty;

  const { setError, setValue, setFocus } = form

  useEffect(() => {
    if (!email || !resetToken) {
      toast.error("Invalid or missing reset token. Redirecting to login.");
      setTimeout(() => router.push("/login"), 3000);
    } else {
      setIsReady(true);
    }
  }, [email, resetToken, router]);

  const onSubmit = async (data: FormData) => {
    if (!email || !resetToken) return;
    try {
      const res = await api.post("/auth/reset-password", {
        email,
        reset_token: resetToken,
        newPassword: data.password,
      });
      if (res.data.success) {
        toast.success(res.data.message || "Password reset successful. Please log in.");
        router.push("/login");
      } else if (res.data.errorCode === "PASSWORD_TOO_SHORT") {
        toast.error(res.data.message)

        setError("password", {
          type: "manual",
          message: "Password is too short"
        })
        setFocus("password")
      }
      else {
        toast.error(res.data.message || "Failed to reset password.");
      }
    } catch {
      toast.error("An unexpected error occurred. Please try again.");
    }
  };

  // ── Not-ready / redirect state ────────────────────────────────────────────
  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="size-8" />
      </div>
    );
  }

  return (
    <>
      {/* Full-page lock overlay during submission */}
      {isSubmitting && (
        <div className="fixed inset-0 z-50 pointer-events-auto backdrop-blur-[2px] bg-background/30" />
      )}

      <div
        className={cn(
          "flex min-h-screen items-center justify-center px-4 bg-gradient-to-br from-primary/10 to-background",
          isSubmitting && "pointer-events-none select-none"
        )}
      >
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="w-full max-w-[400px] flex flex-col justify-center"
        >
          {/* Eyebrow */}
          <motion.div variants={item}>
            <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-5">
              <span className="w-8 h-px bg-foreground/30" />
              Security
            </span>
          </motion.div>

          {/* Heading */}
          <motion.h1
            variants={item}
            className="text-4xl sm:text-5xl font-display tracking-tight text-foreground"
          >
            Reset Password
          </motion.h1>

          {/* Subtitle */}
          <motion.p variants={item} className="mt-3 text-sm text-muted-foreground">
            Enter a new password for{" "}
            <strong className="text-foreground font-medium">{email}</strong>.
            After a successful reset you'll be redirected to login.
          </motion.p>

          {/* Form */}
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="mt-8 space-y-5"
            >
              {/* New Password */}
              <motion.div variants={item}>
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                        New Password
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <PlainInput
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            autoComplete="new-password"
                            disabled={isSubmitting}
                            className={cn(
                              "pr-10 transition-colors",
                              isSubmitting && "opacity-60 bg-muted/40"
                            )}
                            {...field}
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </motion.div>

              {/* Confirm Password */}
              <motion.div variants={item}>
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                        Confirm Password
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <PlainInput
                            type={showConfirm ? "text" : "password"}
                            placeholder="••••••••"
                            autoComplete="new-password"
                            disabled={isSubmitting}
                            className={cn(
                              "pr-10 transition-colors",
                              isSubmitting && "opacity-60 bg-muted/40"
                            )}
                            {...field}
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowConfirm((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showConfirm ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </motion.div>

              {/* Submit */}
              <motion.div variants={item} className="pt-1">
                <div
                  className={cn(
                    "w-full",
                    isDisabled && "cursor-not-allowed"
                  )}
                >
                  <Button
                    type="submit"
                    disabled={isDisabled}
                    className={cn(
                      "w-full h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-all cursor-pointer",
                      isDisabled && "opacity-40 pointer-events-none"
                    )}
                  >
                    {isSubmitting ? (
                      <Spinner />
                    ) : (
                      <span className="flex items-center justify-center gap-1.5">
                        Reset Password
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </span>
                    )}
                  </Button>
                </div>
              </motion.div>
            </form>
          </Form>
        </motion.div>
      </div>
    </>
  );
}