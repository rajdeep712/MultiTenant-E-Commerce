"use client";


import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Loader2, Check, LoaderIcon } from "lucide-react";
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
import {
  LegalAgreement,
  LegalAgreementTrigger,
} from "../legal-agreement/legal-agreement";
import type {
  BusinessType,
  OnboardingUser,
  AccountSetupResponse,
} from "../types";

import axios, { AxiosError } from "axios";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const schema = z.object({
  businessType: z.enum(["INDIVIDUAL", "SMALL_BUSINESS", "BRAND", "COMPANY"], {
    required_error: "Please select a business type",
  }),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z
    .string()
    .min(1, "Phone number is required")
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit phone number"),
  agreeTerms: z.boolean().refine((val) => val === true, {
    message: "You must agree to the Terms of Service",
  }),
  agreePrivacy: z.boolean().refine((val) => val === true, {
    message: "You must agree to the Privacy Policy",
  }),
});
type FormData = z.infer<typeof schema>;

const businessOptions: { value: BusinessType; label: string; desc: string }[] =
  [
    {
      value: "INDIVIDUAL",
      label: "Individual",
      desc: "Freelancers and independent sellers",
    },
    {
      value: "SMALL_BUSINESS",
      label: "Small Business",
      desc: "Local stores and small businesses",
    },
    { value: "BRAND", label: "Brand", desc: "Selling under a brand name" },
    { value: "COMPANY", label: "Company", desc: "Pvt Ltd, LLP and corporates" },
  ];

function IndividualSVG({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
      <motion.circle
        cx="18"
        cy="12"
        r="5.5"
        stroke="currentColor"
        strokeWidth="1.4"
        animate={{ r: active ? 6 : 5.5 }}
      />
      <motion.path
        d="M7 34c0-6.075 4.925-11 11-11s11 4.925 11 11"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        animate={{ pathLength: active ? 1 : 0.8 }}
      />
    </svg>
  );
}
function SmallBusinessSVG({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
      <motion.rect
        x="5"
        y="14"
        width="26"
        height="17"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.4"
        animate={{ strokeWidth: active ? 1.8 : 1.4 }}
      />
      <path
        d="M5 14l13-9 13 9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect
        x="13"
        y="22"
        width="10"
        height="9"
        rx="1"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}
function BrandSVG({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
      <motion.path
        d="M18 3l4.5 9 10 1.5-7.25 7 1.75 10L18 26l-9 4.5 1.75-10L3.5 13.5l10-1.5z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        animate={{ scale: active ? 1.04 : 1 }}
        style={{ transformOrigin: "center" }}
      />
    </svg>
  );
}
function CompanySVG({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
      <motion.rect
        x="3"
        y="8"
        width="13"
        height="24"
        rx="1"
        stroke="currentColor"
        strokeWidth="1.4"
        animate={{ strokeWidth: active ? 1.8 : 1.4 }}
      />
      <motion.rect
        x="20"
        y="14"
        width="13"
        height="18"
        rx="1"
        stroke="currentColor"
        strokeWidth="1.4"
        animate={{ strokeWidth: active ? 1.8 : 1.4 }}
      />
    </svg>
  );
}

const svgMap: Record<BusinessType, React.ComponentType<{ active: boolean }>> = {
  INDIVIDUAL: IndividualSVG,
  SMALL_BUSINESS: SmallBusinessSVG,
  BRAND: BrandSVG,
  COMPANY: CompanySVG,
};
function RequiredStar() {
  return <span className="text-destructive text-[10px] ml-0.5">*</span>;
}

interface Props {
  user: OnboardingUser;
  onComplete: (res: AccountSetupResponse) => void;
  setGlobalLoading?: (loading: boolean) => void;
}


/////==============================SPINNER==============================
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

export function AccountSetupStep({ user, onComplete, setGlobalLoading }: Props) {
  const [hoveredType, setHoveredType] = useState<BusinessType | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: {
      name: user.name,
      email: user.email,
      phone: "",
      businessType: undefined,
      agreeTerms: false,
      agreePrivacy: false,
    },
  });
  const {
    formState: { isValid, errors },
    watch,
    setValue,
    setError,
    setFocus
  } = form;
  const agreeTerms = watch("agreeTerms");
  const agreePrivacy = watch("agreePrivacy");
  const legalAccepted = agreeTerms && agreePrivacy;

  // Sync local loading/resending with parent globalLoading
  useEffect(() => {
    setGlobalLoading?.(submitting);
  }, [submitting, setGlobalLoading]);

  const onSubmit = async (data: FormData) => {
    setSubmitting(true);
    try {
      const res = await api.post("/seller/account-setup", {
        businessType: data.businessType,
        phone: `+91${data.phone}`,
      });
      onComplete(res.data);
    } catch (error) {
      console.error(error);
      if (axios.isAxiosError(error)) {
        const errorCode = error.response?.data?.errorCode;

        if (errorCode === "INVALID_PHONE_NUMBER") {
          toast.error(error.response?.data.message);

          setValue("phone", "");
          setError("phone", {
            type: "manual",
            message: "Invalid phone number",
          });

          setFocus("phone");

        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <span className="inline-flex items-center gap-3 text-xs font-mono text-muted-foreground mb-2">
          <span className="w-6 h-px bg-foreground/20" />
          Step 1
        </span>
        <h1 className="text-2xl font-display tracking-tight">
          Set up your seller account
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground max-w-md">
          Choose your business type and confirm your details to get started.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5.5">
          {/* Card */}
          <div className="rounded-xl border border-border p-4 space-y-4">
            {/* Business Type — 2x2 grid always */}
            <FormField
              control={form.control}
              name="businessType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Business Type
                    <RequiredStar />
                  </FormLabel>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    {businessOptions.map((opt) => {
                      const SVG = svgMap[opt.value];
                      const isActive = field.value === opt.value;
                      const isHovered = hoveredType === opt.value;
                      return (
                        <motion.button
                          key={opt.value}
                          type="button"
                          onClick={() => field.onChange(opt.value)}
                          onMouseEnter={() => setHoveredType(opt.value)}
                          onMouseLeave={() => setHoveredType(null)}
                          className={`relative flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left cursor-pointer transition-all duration-200 ${isActive ? "border-foreground/30 bg-foreground/[0.03]" : "border-border bg-card hover:border-foreground/15"}`}
                          whileTap={{ scale: 0.98 }}
                        >
                          <div
                            className={`shrink-0 transition-colors ${isActive ? "text-foreground" : "text-muted-foreground"}`}
                          >
                            <SVG active={isActive || isHovered} />
                          </div>
                          <div className="min-w-0">
                            <span
                              className={`text-[12px] font-medium block ${isActive ? "text-foreground" : "text-foreground/80"}`}
                            >
                              {opt.label}
                            </span>
                            <span className="text-[10px] text-muted-foreground leading-tight block">
                              {opt.desc}
                            </span>
                          </div>
                          {isActive && (
                            <motion.div
                              className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-foreground flex items-center justify-center"
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{
                                type: "spring",
                                stiffness: 400,
                                damping: 20,
                              }}
                            >
                              <Check className="w-2.5 h-2.5 text-background" />
                            </motion.div>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground pointer-events-none">
                    Full Name
                  </FormLabel>
                  <FormControl>
                    <div className="w-full cursor-not-allowed">
                      <PlainInput
                        {...field}
                        readOnly
                        tabIndex={-1}
                        className="h-9 bg-muted/30 pointer-events-none text-muted-foreground text-sm"
                      />
                    </div>
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground pointer-events-none">
                    Email
                  </FormLabel>
                  <FormControl>
                    <div className="w-full cursor-not-allowed">
                      <PlainInput
                        {...field}
                        readOnly
                        tabIndex={-1}
                        className="h-9 bg-muted/30 pointer-events-none text-muted-foreground text-sm"
                      />
                    </div>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Phone */}
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Phone Number
                    <RequiredStar />
                  </FormLabel>
                  <div className="flex">
                    <span className="h-9 px-2.5 flex items-center border border-r-0 border-input rounded-l-md text-xs text-muted-foreground/60 bg-muted/40 font-mono">
                      +91
                    </span>
                    <FormControl>
                      <PlainInput
                        {...field}
                        type="tel"
                        placeholder="98765 43210"
                        className="h-9 rounded-l-none placeholder:text-muted-foreground/40 placeholder:font-light"
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Legal Agreement */}
          <FormField
            control={form.control}
            name="agreeTerms"
            render={() => (
              <FormItem>
                <FormLabel className="text-xs font-normal text-muted-foreground">
                  Legal Agreement
                  <RequiredStar />
                </FormLabel>
                <FormControl>
                  <LegalAgreementTrigger
                    accepted={legalAccepted}
                    onOpen={() => setLegalOpen(true)}
                    error={
                      errors.agreeTerms?.message ||
                      errors.agreePrivacy?.message
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="agreePrivacy"
            render={() => (
              <FormItem className="sr-only">
                <FormMessage />
              </FormItem>
            )}
          />

          <LegalAgreement
            open={legalOpen}
            onOpenChange={setLegalOpen}
            accepted={legalAccepted}
            onAccept={() => {
              setValue("agreeTerms", true, { shouldValidate: true });
              setValue("agreePrivacy", true, { shouldValidate: true });
            }}
          />

          {/* Submit */}
          <div className={cn("pt-6 flex justify-end", submitting || !isValid ? "cursor-not-allowed" : "")}>
            <Button
              type="submit"
              disabled={submitting || !isValid}

              className={`h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-opacity cursor-pointer ${!isValid ? "opacity-40 pointer-events-none" : ""}`}
            >
              {submitting ? (
                <Spinner />
              ) : (
                <>
                  Continue
                  <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
