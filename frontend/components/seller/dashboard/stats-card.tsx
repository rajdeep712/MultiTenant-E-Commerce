"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface StatsCardProps {
  label: string;
  value: string;
  change?: string;
  changeType?: "up" | "down";
  icon: LucideIcon;
  iconBg?: string;
}

export function StatsCard({ label, value, change, changeType = "up", icon: Icon, iconBg = "bg-[#ccfbc3]" }: StatsCardProps) {
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
      <Card className="border-border shadow-sm hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-xs text-[#6d9d87] font-medium">{label}</p>
              <p className="text-xl font-bold text-[#043b3b]">{value}</p>
              {change && (
                <div className="flex items-center gap-1">
                  {changeType === "up" ? (
                    <TrendingUp className="h-3 w-3 text-[#2dc088]" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-red-500" />
                  )}
                  <span className={`text-[10px] font-semibold ${changeType === "up" ? "text-[#2dc088]" : "text-red-500"}`}>
                    {change}
                  </span>
                  <span className="text-[10px] text-[#6d9d87]">vs last month</span>
                </div>
              )}
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
              <Icon className="h-4 w-4 text-[#043b3b]" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
