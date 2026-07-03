"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Loader2, CheckCircle2, XCircle, Info, LoaderIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlainInput } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import type { BusinessType, BusinessInfoResponse } from "../types";
import axios from "axios";
import { toast } from "sonner";
import { cn } from "@/lib/utils";


//==========================================SPINNER COMPONENT==========================================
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



// ─── Schema (matching backend validations) ────────────────────────────────────

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const PIN_REGEX = /^[1-9][0-9]{5}$/;
const STORE_SLUG_REGEX = /^[a-z0-9-]+$/;
const CIN_REGEX = /^[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const phoneRegex = /^(\+91|\+91\-|0)?[789]\d{9}$/;
const tradeLicenseRegex = /^[A-Za-z0-9\/\s.-]{5,35}$/;

const addressSchema = z.object({
  state: z.string().trim().min(2, "State must contain at least 2 characters"),
  district: z
    .string()
    .trim()
    .min(2, "District must contain at least 2 characters"),
  city: z.string().trim().min(2, "City must contain at least 2 characters"),
  pinCode: z.string().regex(PIN_REGEX, "Please enter a valid Indian PIN code"),
  fullAddress: z
    .string()
    .trim()
    .min(10, "Address must contain at least 10 characters")
    .max(300, "Address cannot exceed 300 characters"),
});

const bankSchema = z.object({
  accountHolderName: z
    .string()
    .trim()
    .min(3, "Account holder name must contain at least 3 characters")
    .regex(/^[a-zA-Z\s'-]+$/, {
      message:
        "Name can only contain letters, spaces, hyphens, and apostrophes",
    })
    .max(100, "Name cannot exceed 100 characters"),
  accountNumber: z
    .string()
    .regex(/^\d{9,18}$/, "Account number must contain 9 to 18 digits"),
  ifscCode: z
    .string()
    .trim()
    .regex(IFSC_REGEX, "Please enter a valid IFSC code"),
});

function buildExtraSchema(bt: BusinessType) {
  switch (bt) {
    case "INDIVIDUAL":
      return z.object({
        fullLegalName: z
          .string()
          .trim()
          .min(3, "Full legal name must contain at least 3 characters")
          .regex(/^[a-zA-Z\s'-]+$/, {
            message:
              "Name can only contain letters, spaces, hyphens, and apostrophes",
          })
          .max(100, "Name cannot exceed 100 characters"),
        panNumber: z
          .string()
          .trim()
          .regex(PAN_REGEX, "Please enter a valid PAN number"),
        gstNumber: z
          .string()
          .trim()
          .regex(GST_REGEX, "Please enter a valid GST number")
          .optional()
          .or(z.literal("")),
      });
    case "SMALL_BUSINESS":
      return z.object({
        businessName: z
          .string()
          .trim()
          .min(3, "Business name must contain at least 3 characters")
          .max(100, "Business name cannot contain more than 100 characters."),
        ownerName: z
          .string()
          .trim()
          .min(3, "Owner name must contain at least 3 characters")
          .regex(/^[a-zA-Z\s'-]+$/, {
            message:
              "Name can only contain letters, spaces, hyphens, and apostrophes",
          })
          .max(100, "Name cannot exceed 100 characters"),
        panNumber: z
          .string()
          .trim()
          .regex(PAN_REGEX, "Please enter a valid PAN number"),
        gstNumber: z
          .string()
          .trim()
          .regex(GST_REGEX, "Please enter a valid GST number"),
        tradeLicenseNumber: z
          .string()
          .trim()
          .regex(
            tradeLicenseRegex,
            "Please enter a valid trade license number.",
          )
          .optional()
          .or(z.literal("")),
      });
    case "BRAND":
      return z.object({
        brandName: z
          .string()
          .trim()
          .min(3, "Brand name must contain at least 3 characters")
          .max(100, "Brand name cannot exceed 100 characters"),
        legalEntityName: z
          .string()
          .trim()
          .min(3, "Legal entity name must contain at least 3 characters")
          .max(150, "Legal entity name cannot exceed 150 characters"),
        panNumber: z
          .string()
          .trim()
          .regex(PAN_REGEX, "Please enter a valid PAN number"),
        gstNumber: z
          .string()
          .trim()
          .regex(GST_REGEX, "Please enter a valid GST number"),
        trademarkNumber: z
          .string()
          .trim()
          .min(3, "Trademark number must contain at least 3 characters")
          .max(100, "Trademark number cannot exceed 100 characters")
          .optional()
          .or(z.literal("")),
      });
    case "COMPANY":
      return z.object({
        companyLegalName: z
          .string()
          .trim()
          .min(3, "Company legal name must contain at least 3 characters")
          .max(150, "Company legal name cannot exceed 150 characters"),
        panNumber: z
          .string()
          .trim()
          .regex(PAN_REGEX, "Please enter a valid PAN number"),
        gstNumber: z
          .string()
          .trim()
          .regex(GST_REGEX, "Please enter a valid GST number"),
        cin: z
          .string()
          .trim()
          .regex(CIN_REGEX, "Please enter a valid CIN number"),
        tradeLicense: z
          .string()
          .trim()
          .regex(
            tradeLicenseRegex,
            "Please enter a valid trade license number.",
          ),
        authorizedSignatoryName: z
          .string()
          .trim()
          .min(
            3,
            "Authorized signatory name must contain at least 3 characters",
          )
          .regex(/^[a-zA-Z\s'-]+$/, {
            message:
              "Name can only contain letters, spaces, hyphens, and apostrophes",
          })
          .max(100, "Name cannot exceed 100 characters"),
        designation: z.enum(
          [
            "DIRECTOR",
            "FOUNDER",
            "CEO",
            "COO",
            "PARTNER",
            "OWNER",
            "MANAGER",
            "AUTHORIZED_SIGNATORY",
          ],
          {
            errorMap: () => ({ message: "Please select a valid designation" }),
          },
        ),
      });
  }
}

function buildSchema(bt: BusinessType) {
  return z.object({
    storeName: z
      .string()
      .trim()
      .min(3, "Store name must contain at least 3 characters")
      .max(60, "Store name cannot exceed 60 characters"),
    storeSlug: z
      .string()
      .trim()
      .regex(
        STORE_SLUG_REGEX,
        "Store URL may only contain lowercase letters, numbers and hyphens",
      ),
    storeDescription: z
      .string()
      .trim()
      .min(10, "Store description must contain at least 10 characters")
      .max(70, "Store description cannot exceed 70 characters"),
    businessEmail: z
      .string()
      .trim()
      .email("Please enter a valid email address"),
    businessPhone: z
      .string()
      .trim()
      .regex(phoneRegex, "Please enter a valid phone number"),
    businessAddress: addressSchema,
    bankDetails: bankSchema,
    extraInfo: buildExtraSchema(bt),
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function RequiredStar() {
  return <span className="text-destructive text-[10px] ml-0.5">*</span>;
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border p-5 space-y-4">
      <h3 className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
        {title}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}

function toSlug(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function getExtraDefaults(bt: BusinessType): Record<string, string> {
  switch (bt) {
    case "INDIVIDUAL":
      return { fullLegalName: "", panNumber: "", gstNumber: "" };
    case "SMALL_BUSINESS":
      return {
        businessName: "",
        ownerName: "",
        panNumber: "",
        gstNumber: "",
        tradeLicenseNumber: "",
      };
    case "BRAND":
      return {
        brandName: "",
        legalEntityName: "",
        panNumber: "",
        gstNumber: "",
        trademarkNumber: "",
      };
    case "COMPANY":
      return {
        companyLegalName: "",
        panNumber: "",
        gstNumber: "",
        cin: "",
        tradeLicenseNumber: "",
        authorizedSignatoryName: "",
        designation: "",
      };
  }
}

// ─── Dynamic Extra Fields ─────────────────────────────────────────────────────

function ExtraFields({ bt, control }: { bt: BusinessType; control: any }) {
  const fields: {
    name: string;
    label: string;
    placeholder?: string;
    full?: boolean;
    required?: boolean;
    isDesignation?: boolean;
    hint?: string;
  }[] = (() => {
    switch (bt) {
      case "INDIVIDUAL":
        return [
          {
            name: "extraInfo.fullLegalName",
            label: "Full Legal Name",
            required: true,
            hint: "Full name of owner used in pan card or back account",
          },
          {
            name: "extraInfo.panNumber",
            label: "PAN Number",
            placeholder: "ABCDE1234F",
            required: true,
          },
          { name: "extraInfo.gstNumber", label: "GST Number" },
        ];
      case "SMALL_BUSINESS":
        return [
          {
            name: "extraInfo.businessName",
            label: "Business Name",
            required: true,
            hint: "Enter the official name you use on your tax forms, bank account, or business license.",
          },
          { name: "extraInfo.ownerName", label: "Owner Name", required: true },
          {
            name: "extraInfo.panNumber",
            label: "PAN Number",
            placeholder: "ABCDE1234F",
            required: true,
          },
          { name: "extraInfo.gstNumber", label: "GST Number", required: true },
          {
            name: "extraInfo.tradeLicenseNumber",
            label: "Trade License Number",
            required: false,
          },
        ];
      case "BRAND":
        return [
          { name: "extraInfo.brandName", label: "Brand Name", required: true },
          {
            name: "extraInfo.legalEntityName",
            label: "Legal Entity",
            required: true,
            hint: "The registered company or proprietorship name that legally owns this brand (e.g., ABC Pvt Ltd).",
          },
          {
            name: "extraInfo.panNumber",
            label: "PAN Number",
            placeholder: "ABCDE1234F",
            required: true,
          },
          { name: "extraInfo.gstNumber", label: "GST Number", required: true },
          {
            name: "extraInfo.trademarkNumber",
            label: "Trademark certificate number",
            hint: "The unique application or registration number assigned by the government patent/trademark office.",
          },
        ];
      case "COMPANY":
        return [
          {
            name: "extraInfo.companyLegalName",
            label: "Company Legal Name",
            full: true,
            required: true,
          },
          {
            name: "extraInfo.panNumber",
            label: "PAN Number",
            placeholder: "ABCDE1234F",
            required: true,
          },
          { name: "extraInfo.gstNumber", label: "GST Number", required: true },
          { name: "extraInfo.cin", label: "CIN", required: true },
          {
            name: "extraInfo.tradeLicenseNumber",
            label: "Trade License number",
            required: true,
          },
          {
            name: "extraInfo.authorizedSignatoryName",
            label: "Authorized Signatory",
            required: true,
          },
          {
            name: "extraInfo.designation",
            label: "Designation",
            required: true,
            isDesignation: true,
          },
        ];
    }
  })();

  return (
    <>
      {fields.map((f) => (
        <FormField
          key={f.name}
          control={control}
          name={f.name as any}
          render={({ field }) => (
            <FormItem className={f.full ? "sm:col-span-2" : ""}>
              <FormLabel className="text-xs font-normal text-muted-foreground flex items-center gap-1">
                {f.label}
                {f.required && <RequiredStar />}
                {f.hint && (
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-3 h-3 text-muted-foreground/50 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent
                        side="top"
                        className="max-w-[220px] text-xs"
                      >
                        {f.hint}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </FormLabel>
              <FormControl>
                {f.isDesignation ? (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue placeholder="Select designation" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DIRECTOR">Director</SelectItem>
                      <SelectItem value="FOUNDER">Founder</SelectItem>
                      <SelectItem value="CEO">CEO</SelectItem>
                      <SelectItem value="COO">COO</SelectItem>
                      <SelectItem value="PARTNER">Partner</SelectItem>
                      <SelectItem value="OWNER">Owner</SelectItem>
                      <SelectItem value="MANAGER">Manager</SelectItem>
                      <SelectItem value="AUTHORIZED_SIGNATORY">
                        Authorized Signatory
                      </SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <PlainInput
                    {...field}
                    placeholder={f.placeholder}
                    className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                    style={
                      f.name.includes("pan") ||
                        f.name.includes("gst") ||
                        f.name.includes("cin")
                        ? { textTransform: "uppercase" }
                        : undefined
                    }
                  />
                )}
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      ))}
    </>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  businessType: BusinessType;
  onComplete: (res: BusinessInfoResponse) => void;
  setGlobalLoading?: (loading: boolean) => void;
}

export function BusinessInfoStep({ businessType, onComplete, setGlobalLoading }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [freezeScreen, setFreezeScreen] = useState(false);

  // PIN code verification
  const [pinStatus, setPinStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");

  // IFSC verification
  const [ifscStatus, setIfscStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [ifscDetails, setIfscDetails] = useState<{
    bank: string;
    branch: string;
  } | null>(null);

  const formSchema = buildSchema(businessType);
  type FD = z.infer<typeof formSchema>;
  const form = useForm<FD>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      storeName: "",
      storeSlug: "",
      storeDescription: "",
      businessEmail: "",
      businessPhone: "",
      businessAddress: {
        state: "",
        district: "",
        city: "",
        pinCode: "",
        fullAddress: "",
      },
      bankDetails: { accountHolderName: "", accountNumber: "", ifscCode: "" },
      extraInfo: getExtraDefaults(businessType) as any,
    },
  });

  const {
    watch,
    setValue,
    setFocus,
    setError,
    formState: { isValid },
  } = form;
  const storeName = watch("storeName");
  const pinCode = watch("businessAddress.pinCode");
  const ifscCode = watch("bankDetails.ifscCode");
  const descValue = watch("storeDescription") || "";

  // Sync local loading/resending with parent globalLoading
  useEffect(() => {
    setGlobalLoading?.(submitting);
  }, [submitting, setGlobalLoading]);


  // Auto-fill slug from store name
  useEffect(() => {
    if (storeName) {
      setValue("storeSlug", toSlug(storeName), { shouldValidate: true });
    }
  }, [storeName, setValue]);

  // Fetch pin code details
  const fetchPinDetails = useCallback(
    async (pin: string) => {
      setPinStatus("loading");
      setFreezeScreen(true);
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
        const data = await res.json();
        if (data?.[0]?.Status === "Success" && data[0].PostOffice?.length > 0) {
          const info = data[0].PostOffice[0];
          setValue("businessAddress.state", info.State, {
            shouldValidate: true,
          });
          setValue("businessAddress.district", info.District, {
            shouldValidate: true,
          });
          setValue(
            "businessAddress.city",
            info.Block || info.Division || info.Region,
            { shouldValidate: true },
          );
          setPinStatus("success");
        } else {
          setPinStatus("error");
        }
      } catch {
        setPinStatus("error");
      } finally {
        setFreezeScreen(false);
      }
    },
    [setValue],
  );

  // Watch PIN code — trigger when 6 digits entered
  useEffect(() => {
    if (pinCode && /^\d{6}$/.test(pinCode)) {
      fetchPinDetails(pinCode);
    } else {
      setPinStatus("idle");
    }
  }, [pinCode, fetchPinDetails]);

  // Fetch IFSC details
  const fetchIfscDetails = useCallback(async (code: string) => {
    setIfscStatus("loading");
    setFreezeScreen(true);
    try {
      const res = await fetch(`https://ifsc.razorpay.com/${code}`);
      if (!res.ok) throw new Error("Invalid");
      const data = await res.json();
      setIfscDetails({ bank: data.BANK, branch: data.BRANCH });
      setIfscStatus("success");
    } catch {
      setIfscDetails(null);
      setIfscStatus("error");
    } finally {
      setFreezeScreen(false);
    }
  }, []);

  // Watch IFSC — trigger when valid pattern
  useEffect(() => {
    if (ifscCode && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) {
      fetchIfscDetails(ifscCode);
    } else {
      setIfscStatus("idle");
      setIfscDetails(null);
    }
  }, [ifscCode, fetchIfscDetails]);

  const onSubmit = async (data: FD) => {
    setSubmitting(true);
    try {
      console.log(data)
      const res = await api.post("/seller/business-info", data);
      const result: BusinessInfoResponse = res.data;
      toast.success("Successfully submitted.")
      onComplete(result);
    } catch (error) {
      console.error(error);
      if (axios.isAxiosError(error)) {
        const errorCode = error.response?.data?.errorCode;
        if (errorCode === "INVALID_PHONE_NUMBER") {
          toast.error(error.response?.data.message);
          setValue("businessPhone", "");
          setFocus("businessPhone");
          setError("businessPhone", {
            type: "manual",
            message: "Invalid phone number",
          });
        }
        else if (errorCode === "SLUG_EXISTS") {
          toast.error(error.response?.data.message);
          setValue("storeSlug", "");
          setFocus("storeSlug");
          setError("storeSlug", {
            type: "manual",
            message: "Store URL already exists",
          });
        }
        else {
          toast.error(error.response?.data.message);

          setValue("storeName", "");
          setValue("storeSlug", "");
          setValue("storeDescription", "");
          setValue("businessEmail", "");
          setValue("businessPhone", "");
          setValue("businessAddress", {
            state: "",
            district: "",
            city: "",
            pinCode: "",
            fullAddress: "",
          });
          setValue("bankDetails", {
            accountHolderName: "",
            accountNumber: "",
            ifscCode: "",
          });
          setValue("extraInfo", getExtraDefaults(businessType) as any);
          setFocus("storeName");
        }
      } else {
        toast.error("An unexpected error occurred. Please try again.");
        setValue("storeName", "");
        setValue("storeSlug", "");
        setValue("storeDescription", "");
        setValue("businessEmail", "");
        setValue("businessPhone", "");
        setValue("businessAddress", {
          state: "",
          district: "",
          city: "",
          pinCode: "",
          fullAddress: "",
        });
        setValue("bankDetails", {
          accountHolderName: "",
          accountNumber: "",
          ifscCode: "",
        });
        setValue("extraInfo", getExtraDefaults(businessType) as any);
        setFocus("storeName");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-8 relative">
      {/* Freeze overlay */}
      {freezeScreen && (
        <div className="fixed inset-0 z-50 bg-background/60 backdrop-blur-[2px] flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-foreground/50" />
        </div>
      )}

      {/* Header */}
      <motion.div
        className="mb-8"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <span className="inline-flex items-center gap-3 text-xs font-mono text-muted-foreground mb-3">
          <span className="w-6 h-px bg-foreground/20" />
          Step 2
        </span>
        <h1 className="text-2xl sm:text-3xl font-display tracking-tight">
          Business Information
        </h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-md">
          Complete your store and business details to launch your storefront.
        </p>
      </motion.div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          {/* Store Info */}
          <Section title="Store Information">
            <FormField
              control={form.control}
              name="storeName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Store Name
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <PlainInput
                      {...field}
                      placeholder="My Awesome Store"
                      className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="storeSlug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Store URL
                    <RequiredStar />
                  </FormLabel>
                  <div className="flex">
                    <span className="h-10 px-2.5 flex items-center border border-r-0 border-input rounded-l-md text-[10px] text-muted-foreground/50 bg-muted/40 font-mono">
                      marketly.shop/
                    </span>
                    <FormControl>
                      <PlainInput
                        {...field}
                        placeholder="my-store"
                        className="h-10 rounded-l-none placeholder:text-muted-foreground/40 placeholder:font-light"
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="storeDescription"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Description
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <textarea
                        {...field}
                        rows={3}
                        maxLength={70}
                        placeholder="What does your store sell?"
                        className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none resize-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] placeholder:text-muted-foreground/40 placeholder:font-light"
                      />
                      <span
                        className={`absolute bottom-2 right-3 text-[10px] font-mono ${descValue.length >= 70 ? "text-destructive" : "text-muted-foreground/40"}`}
                      >
                        {descValue.length}/70
                      </span>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Section>

          {/* Business Details */}
          <Section title="Business Details">
            <ExtraFields bt={businessType} control={form.control} />
          </Section>

          {/* Contact */}
          <Section title="Contact">
            <FormField
              control={form.control}
              name="businessEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Business Email
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <PlainInput
                      {...field}
                      type="email"
                      placeholder="business@example.com"
                      className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="businessPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Business Phone
                    <RequiredStar />
                  </FormLabel>
                  <div className="flex">
                    <span className="h-10 px-3 flex items-center border border-r-0 border-input rounded-l-md text-xs text-muted-foreground/60 bg-muted/40 font-mono">
                      +91
                    </span>
                    <FormControl>
                      <PlainInput
                        {...field}
                        type="tel"
                        placeholder="98765 43210"
                        className="h-10 rounded-l-none placeholder:text-muted-foreground/40 placeholder:font-light"
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Section>

          {/* Address */}
          <Section title="Business Address">
            <FormField
              control={form.control}
              name="businessAddress.pinCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground flex items-center gap-1.5">
                    PIN Code
                    <RequiredStar />
                    {pinStatus === "success" && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    )}
                    {pinStatus === "error" && (
                      <XCircle className="w-3.5 h-3.5 text-destructive" />
                    )}
                    {pinStatus === "loading" && (
                      <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                    )}
                  </FormLabel>
                  <FormControl>
                    <PlainInput
                      {...field}
                      maxLength={6}
                      placeholder="400001"
                      className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="businessAddress.state"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground pointer-events-none">
                    State
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <div className="cursor-not-allowed w-full">
                      <PlainInput
                        {...field}
                        readOnly
                        tabIndex={-1}
                        className="h-10 bg-muted/30 pointer-events-none text-muted-foreground"
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="businessAddress.district"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground pointer-events-none">
                    District
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <div className="cursor-not-allowed w-full">
                      <PlainInput
                        {...field}
                        readOnly
                        tabIndex={-1}
                        className="h-10 bg-muted/30 pointer-events-none text-muted-foreground"
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="businessAddress.city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground pointer-events-none">
                    City
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <div className="cursor-not-allowed w-full">
                      <PlainInput
                        {...field}
                        readOnly
                        tabIndex={-1}
                        className="h-10 bg-muted/30 pointer-events-none text-muted-foreground"
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="businessAddress.fullAddress"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Full Address
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <textarea
                      {...field}
                      rows={2}
                      placeholder="Building, Street, Locality"
                      className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none resize-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] placeholder:text-muted-foreground/40 placeholder:font-light"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Section>

          {/* Bank */}
          <Section title="Bank Details">
            <FormField
              control={form.control}
              name="bankDetails.accountHolderName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Account Holder
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <PlainInput
                      {...field}
                      placeholder="Full name as on bank"
                      className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bankDetails.accountNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-normal text-muted-foreground">
                    Account Number
                    <RequiredStar />
                  </FormLabel>
                  <FormControl>
                    <PlainInput
                      {...field}
                      placeholder="XXXXXXXXXXXX"
                      className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bankDetails.ifscCode"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel className="text-xs font-normal text-muted-foreground flex items-center gap-1.5">
                    IFSC Code
                    <RequiredStar />
                    {ifscStatus === "success" && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    )}
                    {ifscStatus === "error" && (
                      <XCircle className="w-3.5 h-3.5 text-destructive" />
                    )}
                    {ifscStatus === "loading" && (
                      <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                    )}
                  </FormLabel>
                  <FormControl>
                    <PlainInput
                      {...field}
                      placeholder="SBIN0001234"
                      className="h-10 placeholder:text-muted-foreground/40 placeholder:font-light"
                      style={{ textTransform: "uppercase" }}
                    />
                  </FormControl>
                  {ifscStatus === "success" && ifscDetails && (
                    <p className="text-[11px] text-emerald-600 mt-1">
                      {ifscDetails.bank} — {ifscDetails.branch}
                    </p>
                  )}
                  {ifscStatus === "error" && (
                    <p className="text-[11px] text-destructive mt-1">
                      Invalid IFSC code. Please check and try again.
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          </Section>

          {/* Submit */}
          <div className={cn("pt-6 flex justify-end", submitting || !isValid ? "cursor-not-allowed" : "")}>
            <Button
              type="submit"
              disabled={submitting || !isValid}
              className={`h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-opacity ${!isValid ? "opacity-40 pointer-events-none" : ""} cursor-pointer`}
            >
              {submitting ? (
                <Spinner />
              ) : (
                <>
                  Submit & Continue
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
