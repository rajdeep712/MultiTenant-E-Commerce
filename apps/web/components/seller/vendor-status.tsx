"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { VendorStatus } from "./onboarding/types";

const PENDING_STATUSES = new Set([
  "PENDING",
  "IN_BENE_CREATION",
  "IN_BANK_VALIDATION",
]);

const ERROR_STATUSES = new Set([
  "FAILED",
  "CONFIG_ERROR",
  "TIMEOUT",
  "BANK_VALIDATION_FAILED",
  "BENE_CREATION_FAILED",
  "IN_KYC_REVIEW",
  "ACTION_REQUIRED",
  "ON_HOLD",
  "BLOCKED",
  "DELETED",
]);

function getStatusCopy(vendor: VendorStatus | null) {
  const status = vendor?.status;

  if (status === "ACTIVE") {
    return {
      tone: "success" as const,
      icon: CheckCircle2,
      title: "Payment account active",
      description:
        "Your Cashfree vendor account is ready. You can receive payouts once your store starts selling.",
    };
  }

  if (!vendor || !status || PENDING_STATUSES.has(status)) {
    return {
      tone: "pending" as const,
      icon: Clock3,
      title: "Payment account setup in progress",
      description:
        "Cashfree is verifying your bank details and KYC. This usually takes about 10 minutes in sandbox and can take longer in production.",
    };
  }

  if (ERROR_STATUSES.has(status)) {
    return {
      tone: "error" as const,
      icon: AlertCircle,
      title: "Payment setup needs attention",
      description:
        vendor.error ||
        "Cashfree could not complete your vendor setup. Please retry or contact support.",
    };
  }

  return {
    tone: "pending" as const,
    icon: Clock3,
    title: "Payment account setup in progress",
    description:
      vendor.error ||
      "We are waiting for Cashfree to finish verifying your vendor account.",
  };
}

export function VendorStatusCard({
  vendor,
  onRefresh,
  className,
}: {
  vendor: VendorStatus | null;
  onRefresh?: () => void | Promise<void>;
  className?: string;
}) {
  const [retrying, setRetrying] = useState(false);
  const copy = getStatusCopy(vendor);
  const Icon = copy.icon;
  const isPending = copy.tone === "pending";
  const canRetry = copy.tone === "error";

  useEffect(() => {
    if (!isPending || !onRefresh) return;

    const timer = window.setInterval(() => {
      void onRefresh();
    }, 15_000);

    return () => window.clearInterval(timer);
  }, [isPending, onRefresh]);

  const handleRetry = async () => {
    setRetrying(true);

    try {
      const response = await api.post("/seller/vendor/retry");
      if (!response.data.success) {
        toast.error(response.data.message || "Could not retry vendor setup.");
        return;
      }

      toast.success("Vendor setup retry started.");
      await onRefresh?.();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          "Could not retry vendor setup. Please try again.",
      );
    } finally {
      setRetrying(false);
    }
  };

  const toneClasses = {
    success: "border-emerald-200 bg-emerald-50/70 text-emerald-900",
    pending: "border-blue-200 bg-blue-50/70 text-blue-900",
    error: "border-red-200 bg-red-50/70 text-red-900",
  }[copy.tone];

  const iconClasses = {
    success: "bg-emerald-100 text-emerald-600",
    pending: "bg-blue-100 text-blue-600",
    error: "bg-red-100 text-red-600",
  }[copy.tone];

  return (
    <div
      className={cn(
        "rounded-xl border p-4 sm:p-5",
        toneClasses,
        className,
      )}
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
            iconClasses,
          )}
        >
          {isPending && !vendor ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Icon className="h-4 w-4" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium">{copy.title}</p>
            {vendor?.status && (
              <span className="rounded-full bg-white/70 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide">
                {vendor.status.replace(/_/g, " ")}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed opacity-80">
            {copy.description}
          </p>

          {canRetry && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleRetry}
              disabled={retrying}
              className="mt-3 cursor-pointer border-current bg-white/60 hover:bg-white disabled:cursor-not-allowed"
            >
              {retrying ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              )}
              {retrying ? "Retrying..." : "Retry vendor setup"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
