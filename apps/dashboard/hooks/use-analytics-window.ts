"use client";

import { useWidget } from "@/hooks/use-widget";
import type { AnalyticsWindowMeta } from "@/lib/analytics-range";

export function useAnalyticsWindow() {
  return useWidget<AnalyticsWindowMeta>("/dashboard/analytics/window");
}
