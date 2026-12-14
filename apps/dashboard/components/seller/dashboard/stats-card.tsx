"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";

interface StatsCardProps {
  label: string;
  value: string;
  change?: string;
  changeType?: "up" | "down";
  changeLabel?: string;
  icon: LucideIcon;
  iconBg?: string;
  helpText?: ReactNode;
}

export function StatsCard({ label, value, change, changeType = "up", changeLabel = "vs last month", icon: Icon, iconBg = "bg-muted", helpText }: StatsCardProps) {
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
      <Card className="border-border shadow-sm hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted-foreground font-medium">{label}</p>
                {helpText && (
                  <InfoTooltip label={`About ${label}`}>{helpText}</InfoTooltip>
                )}
              </div>
              <p className="text-xl font-bold text-foreground">{value}</p>
              {change && (
                <div className="flex items-center gap-1">
                  {changeType === "up" ? (
                    <TrendingUp className="h-3 w-3 text-foreground" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-foreground" />
                  )}
                  <span className={`text-[10px] font-semibold ${changeType === "up" ? "text-foreground" : "text-foreground"}`}>
                    {change}
                  </span>
                  <span className="text-[10px] text-muted-foreground">{changeLabel}</span>
                </div>
              )}
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
              <Icon className="h-4 w-4 text-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
