"use client";

import type { ReactNode } from "react";
import { PackageSearch } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import { useWidget } from "@/hooks/use-widget";
import { formatNumber } from "@/lib/format";
import type { ProductEngagementRow } from "@/lib/analytics-types";

export function ProductEngagementCard({
  query,
  endpoint = "/dashboard/analytics/visitors",
  helpText,
}: {
  query: string;
  endpoint?: string;
  helpText?: ReactNode;
}) {
  const { data, loading, error, retry } = useWidget<{
    topProducts: ProductEngagementRow[];
  }>(`${endpoint}${query}`);

  const products = data?.topProducts ?? [];

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Product Engagement
          {helpText && (
            <InfoTooltip label="About product engagement">
              {helpText}
            </InfoTooltip>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="product engagement" onRetry={retry} />
        ) : products.length === 0 ? (
          <div className="flex h-[240px] items-center justify-center">
            <EmptyState
              icon={PackageSearch}
              title="No product activity"
              description="Product views and clicks will appear here."
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {products.map((product, index) => (
              <div
                key={product.productGroupId}
                className="flex items-center gap-3 py-3 first:pt-1 last:pb-1"
              >
                <span className="w-4 text-center text-[11px] font-semibold text-muted-foreground">
                  {index + 1}
                </span>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PackageSearch className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {product.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {product.brand || "Product"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-foreground">
                    {formatNumber(product.productViews)} views
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatNumber(product.productClicks)} clicks {"\u00b7"}{" "}
                    {formatNumber(product.clickedVisitors)} visitors
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
