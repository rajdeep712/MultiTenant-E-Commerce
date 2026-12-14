"use client";

import { FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { useWidget } from "@/hooks/use-widget";
import { formatNumber } from "@/lib/format";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import type {
  AnalyticsStorefront,
  StorefrontPageRow,
} from "@/lib/analytics-types";

const pageLabel = (path: string): string => {
  const parts = path.split("/").filter(Boolean);
  if (parts.length <= 2) return "Home";
  if (parts[2] === "products" && parts.length === 3) return "Products";
  if (parts[2] === "products" && parts.length > 3) {
    return `Product: ${decodeURIComponent(parts[3])}`;
  }
  return `/${parts.slice(2).join("/")}`;
};

export function StorefrontPagesCard({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsStorefront>(
    `/dashboard/analytics/storefront${query}`,
  );

  const pages = data?.topPages ?? [];
  const maxViews = Math.max(1, ...pages.map((row: StorefrontPageRow) => row.pageViews));

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Top Pages
          <InfoTooltip label="About top pages">
            Most viewed storefront pages. Views counts every page view; unique
            visitors counts distinct visitors to that page.
          </InfoTooltip>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="top pages" onRetry={retry} />
        ) : pages.length === 0 ? (
          <div className="flex h-[240px] items-center justify-center">
            <EmptyState
              icon={FileText}
              title="No page views"
              description="Storefront page activity will appear here."
            />
          </div>
        ) : (
          <div className="space-y-4">
            {pages.map((row) => (
              <div key={row.path} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-xs font-medium text-foreground">
                    {pageLabel(row.path)}
                  </p>
                  <span className="shrink-0 text-xs font-semibold text-foreground">
                    {formatNumber(row.pageViews)} views
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-foreground/60"
                    style={{ width: `${(row.pageViews / maxViews) * 100}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {formatNumber(row.visitors)} unique visitors
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
