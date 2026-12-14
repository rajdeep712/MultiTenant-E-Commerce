"use client";

import type { CSSProperties, ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";

export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export const AXIS_TICK = {
  fontSize: 10,
  fill: "var(--muted-foreground)",
} as const;

export const TOOLTIP_STYLE: CSSProperties = {
  fontSize: 12,
  borderRadius: 12,
  border: "1px solid var(--border)",
  boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
  background: "var(--card)",
};

export const compactMoney = (value: number): string => {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(0)}k`;
  return `₹${value}`;
};

export const compactNumber = (value: number): string => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return `${value}`;
};

interface ChartCardProps {
  title: string;
  helpText?: ReactNode;
  badge?: ReactNode;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  skeletonHeight?: number;
  contentClassName?: string;
  children: ReactNode;
}

/** Card shell with a consistent header, skeleton and error state. */
export function ChartCard({
  title,
  helpText,
  badge,
  loading,
  error,
  onRetry,
  skeletonHeight = 240,
  contentClassName,
  children,
}: ChartCardProps) {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            {title}
            {helpText && (
              <InfoTooltip label={`About ${title.toLowerCase()}`}>
                {helpText}
              </InfoTooltip>
            )}
          </CardTitle>
          {badge}
        </div>
      </CardHeader>
      <CardContent className={contentClassName}>
        {loading ? (
          <Skeleton
            className="w-full rounded-lg"
            style={{ height: skeletonHeight }}
          />
        ) : error ? (
          <WidgetError label={title.toLowerCase()} onRetry={onRetry} />
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
