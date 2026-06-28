"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Scale,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/components/ui/use-mobile";
import { cn } from "@/lib/utils";
import { LegalCard } from "./legal-card";
import { PrivacyContent } from "./privacy-content";
import { TermsContent } from "./terms-content";

type DocumentView = "overview" | "terms" | "privacy";

const VIEW_TITLES: Record<Exclude<DocumentView, "overview">, string> = {
  terms: "Terms of Service",
  privacy: "Privacy Policy",
};

const fadeTransition = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1] as const,
};

export interface LegalAgreementProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accepted: boolean;
  onAccept: () => void;
}

interface LegalAgreementPanelProps {
  view: DocumentView;
  onViewChange: (view: DocumentView) => void;
  agreeTerms: boolean;
  agreePrivacy: boolean;
  onAgreeTermsChange: (checked: boolean) => void;
  onAgreePrivacyChange: (checked: boolean) => void;
  onContinue: () => void;
  isMobile?: boolean;
}

function LegalCheckboxRow({
  id,
  checked,
  onCheckedChange,
  label,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <motion.label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 transition-colors hover:border-foreground/15"
      whileTap={{ scale: 0.995 }}
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        className="mt-0.5"
      />
      <span className="text-[11px] leading-relaxed text-muted-foreground">
        {label}
      </span>
    </motion.label>
  );
}

function LegalAgreementPanel({
  view,
  onViewChange,
  agreeTerms,
  agreePrivacy,
  onAgreeTermsChange,
  onAgreePrivacyChange,
  onContinue,
  isMobile,
}: LegalAgreementPanelProps) {
  const canContinue = agreeTerms && agreePrivacy;
  const isDocumentView = view !== "overview";

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f9f9f8]">
      {/* Sticky header */}
      <header className="sticky top-0 z-10 shrink-0 border-b border-border/80 bg-[#f9f9f8]/95 px-5 py-4 backdrop-blur-sm sm:px-6">
        <AnimatePresence mode="wait" initial={false}>
          {isDocumentView ? (
            <motion.div
              key="document-header"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={fadeTransition}
              className="flex items-center gap-3"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => onViewChange("overview")}
                className="h-8 w-8 shrink-0 rounded-lg text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                aria-label="Back to legal overview"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h2 className="font-display text-lg tracking-tight text-foreground">
                {VIEW_TITLES[view]}
              </h2>
            </motion.div>
          ) : (
            <motion.div
              key="overview-header"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={fadeTransition}
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground/70">
                  <Scale className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <div className="min-w-0 pt-0.5">
                  <h2 className="font-display text-lg tracking-tight text-foreground">
                    Legal Agreement
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Please review our legal policies before continuing with
                    seller onboarding.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Scrollable body */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6"
        data-lenis-prevent
      >
        <AnimatePresence mode="wait" initial={false}>
          {view === "overview" ? (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={fadeTransition}
              className="space-y-3"
            >
              <LegalCard
                icon={FileText}
                title="Terms of Service"
                description="Understand your responsibilities as a seller, including product listings, fulfillment, and platform compliance."
                actionLabel="View Terms"
                onView={() => onViewChange("terms")}
              />
              <LegalCard
                icon={Shield}
                title="Privacy Policy"
                description="Learn how we collect, store, and protect your business and personal information during onboarding."
                actionLabel="View Privacy Policy"
                onView={() => onViewChange("privacy")}
              />
            </motion.div>
          ) : view === "terms" ? (
            <motion.div
              key="terms"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={fadeTransition}
            >
              <TermsContent />
            </motion.div>
          ) : (
            <motion.div
              key="privacy"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={fadeTransition}
            >
              <PrivacyContent />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Sticky footer */}
      <footer className="sticky bottom-0 z-10 shrink-0 border-t border-border/80 bg-[#f9f9f8]/95 px-5 py-4 backdrop-blur-sm sm:px-6">
        <div className="space-y-2.5">
          <LegalCheckboxRow
            id={isMobile ? "agree-terms-mobile" : "agree-terms-desktop"}
            checked={agreeTerms}
            onCheckedChange={onAgreeTermsChange}
            label="I have read and agree to the Terms of Service."
          />
          <LegalCheckboxRow
            id={isMobile ? "agree-privacy-mobile" : "agree-privacy-desktop"}
            checked={agreePrivacy}
            onCheckedChange={onAgreePrivacyChange}
            label="I have read and agree to the Privacy Policy."
          />
        </div>
        <motion.div
          className="mt-4"
          whileHover={canContinue ? { scale: 1.01 } : undefined}
          whileTap={canContinue ? { scale: 0.98 } : undefined}
        >
          <div className={cn("w-full", !canContinue && "cursor-not-allowed")}>
            <Button
              type="button"
              size="lg"
              disabled={!canContinue}
              onClick={onContinue}
              className={cn(
                "group h-10 w-full rounded-lg transition-opacity cursor-pointer",
                !canContinue && "pointer-events-none opacity-40",
              )}
            >
              Continue
              <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
          </div>
        </motion.div>
      </footer>
    </div>
  );
}

export function LegalAgreement({
  open,
  onOpenChange,
  accepted,
  onAccept,
}: LegalAgreementProps) {
  const isMobile = useIsMobile();
  const [view, setView] = useState<DocumentView>("overview");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setAgreeTerms(accepted);
      setAgreePrivacy(accepted);
      setView("overview");
    }
  }, [open, accepted]);

  const resetView = useCallback(() => {
    setView("overview");
  }, []);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) resetView();
      onOpenChange(nextOpen);
    },
    [onOpenChange, resetView],
  );

  const handleContinue = useCallback(() => {
    onAccept();
    resetView();
    onOpenChange(false);
  }, [onAccept, onOpenChange, resetView]);

  const panelProps: LegalAgreementPanelProps = {
    view,
    onViewChange: setView,
    agreeTerms,
    agreePrivacy,
    onAgreeTermsChange: setAgreeTerms,
    onAgreePrivacyChange: setAgreePrivacy,
    onContinue: handleContinue,
    isMobile,
  };

  if (!mounted) {
    return null;
  }

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerContent
          className="mx-auto flex h-[85vh] max-h-[85vh] flex-col overflow-hidden rounded-t-2xl border-border bg-[#f9f9f8] p-0 [&>div:first-child]:bg-foreground/15"
          aria-describedby={undefined}
        >
          <DrawerTitle className="sr-only">Legal Agreement</DrawerTitle>
          <DrawerDescription className="sr-only">
            Review and accept the Terms of Service and Privacy Policy before
            continuing seller onboarding.
          </DrawerDescription>
          <LegalAgreementPanel {...panelProps} isMobile />
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="right"
        className={cn(
          "flex h-full w-[42vw] max-w-[700px] flex-col gap-0 overflow-hidden border-border bg-[#f9f9f8] p-0 shadow-xl",
          "data-[state=open]:duration-300 data-[state=closed]:duration-250",
          "[&>button]:hidden",
        )}
        aria-describedby={undefined}
      >
        <SheetTitle className="sr-only">Legal Agreement</SheetTitle>
        <SheetDescription className="sr-only">
          Review and accept the Terms of Service and Privacy Policy before
          continuing seller onboarding.
        </SheetDescription>
        <motion.div
          className="flex h-full min-h-0 flex-col"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <LegalAgreementPanel {...panelProps} />
        </motion.div>
      </SheetContent>
    </Sheet>
  );
}

export function LegalAgreementTrigger({
  accepted,
  onOpen,
  error,
}: {
  accepted: boolean;
  onOpen: () => void;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <motion.button
        type="button"
        onClick={onOpen}
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-200 cursor-pointer",
          accepted
            ? "border-foreground/20 bg-foreground/[0.03]"
            : "border-border bg-card hover:border-foreground/15",
        )}
        whileTap={{ scale: 0.995 }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
              accepted
                ? "border-foreground/20 bg-foreground text-background"
                : "border-border bg-[#f9f9f8] text-foreground/60",
            )}
          >
            {accepted ? (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
              >
                <Scale className="h-4 w-4" strokeWidth={1.5} />
              </motion.div>
            ) : (
              <Scale className="h-4 w-4" strokeWidth={1.5} />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-foreground">
              Legal Agreement
            </p>
            <p className="text-[11px] text-muted-foreground">
              {accepted
                ? "Terms and Privacy Policy accepted"
                : "Review Terms of Service and Privacy Policy"}
            </p>
          </div>
        </div>
        <span className="shrink-0 text-[11px] text-muted-foreground underline underline-offset-2">
          {accepted ? "Review" : "Open"}
        </span>
      </motion.button>
      {error && (
        <p className="text-[11px] text-destructive">{error}</p>
      )}
    </div>
  );
}