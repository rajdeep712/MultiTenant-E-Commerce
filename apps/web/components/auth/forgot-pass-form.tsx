"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { motion, type Variants } from "framer-motion";
import { LoaderIcon, ArrowRight } from "lucide-react";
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
const schema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
});

type FormData = z.infer<typeof schema>;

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
export default function ForgotPasswordForm() {
  const router = useRouter();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
    mode: "onChange",
  });

  const { isSubmitting, isValid, isDirty } = form.formState;
  const isDisabled = isSubmitting || !isValid || !isDirty;

  const onSubmit = async (data: FormData) => {
    try {
      const res = await api.post("/auth/forgot-password", data);
      if (res.data.success) {
        toast.success(
          res.data.message || "If the email exists, a reset link has been sent."
        );
        router.push("/login");
      } else {
        toast.error(res.data.message || "Failed to send reset link.");
      }
    } catch {
      toast.error("An error occurred. Please try again.");
    }
  };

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
              Account Recovery
            </span>
          </motion.div>

          {/* Heading */}
          <motion.h1
            variants={item}
            className="text-4xl sm:text-5xl font-display tracking-tight text-foreground"
          >
            Forgot Password
          </motion.h1>

          {/* Subtitle */}
          <motion.p variants={item} className="mt-3 text-sm text-muted-foreground">
            Enter the email address associated with your account and we&apos;ll
            send you a link to reset your password.
          </motion.p>

          {/* Form */}
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="mt-8 space-y-5"
            >
              {/* Email */}
              <motion.div variants={item}>
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                        Email Address
                      </FormLabel>
                      <FormControl>
                        <PlainInput
                          type="email"
                          placeholder="you@example.com"
                          autoComplete="email"
                          disabled={isSubmitting}
                          className={cn(
                            "transition-colors",
                            isSubmitting && "opacity-60 bg-muted/40"
                          )}
                          {...field}
                        />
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
                        Send Reset Link
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </span>
                    )}
                  </Button>
                </div>
              </motion.div>

              {/* Back to login */}
              <motion.div variants={item} className="text-center text-xs text-muted-foreground">
                Remember your password?{" "}
                <button
                  type="button"
                  onClick={() => router.push("/login")}
                  className="text-foreground font-medium underline underline-offset-4 hover:text-foreground/80 cursor-pointer transition-colors"
                >
                  Sign in
                </button>
              </motion.div>
            </form>
          </Form>
        </motion.div>
      </div>
    </>
  );
}