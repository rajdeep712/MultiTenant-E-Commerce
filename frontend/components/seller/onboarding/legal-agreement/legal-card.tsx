"use client";

import { motion } from "framer-motion";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface LegalCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel: string;
  onView: () => void;
  className?: string;
}

export function LegalCard({
  icon: Icon,
  title,
  description,
  actionLabel,
  onView,
  className,
}: LegalCardProps) {
  return (
    <motion.div
      className={cn(
        "rounded-xl border border-border bg-card p-4 sm:p-5",
        className,
      )}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-[#f9f9f8] text-foreground/70">
          <Icon className="h-4 w-4" strokeWidth={1.5} />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="text-sm font-medium tracking-tight text-foreground">
            {title}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      <motion.div
        className="mt-4"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onView}
          className="h-8 w-full rounded-lg border-border bg-background text-xs font-normal text-foreground/80 shadow-none hover:border-foreground/20 hover:bg-foreground/[0.03] hover:text-foreground"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5 opacity-50" />
        </Button>
      </motion.div>
    </motion.div>
  );
}
