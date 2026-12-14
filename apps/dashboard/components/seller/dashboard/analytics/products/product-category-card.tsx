"use client";

import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsProductSummary } from "@/lib/analytics-types";
import { ChartCard } from "@/components/seller/dashboard/analytics/shared";

export function ProductCategoryCard({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsProductSummary>(
    `/dashboard/analytics/product-summary${query}`,
  );

  const categories = (data?.categories ?? []).slice(0, 7);
  const hasData = categories.some(
    (category) =>
      category.revenue > 0 || category.unitsSold > 0 || category.productViews > 0,
  );
  const maxRevenue = categories.reduce(
    (max, category) => Math.max(max, category.revenue),
    0,
  );

  return (
    <ChartCard
      title="Category Performance"
      helpText="Product categories ranked by item revenue, with units sold and product engagement for each category."
      loading={loading}
      error={error}
      onRetry={retry}
      skeletonHeight={260}
      contentClassName="pt-0"
    >
      {!hasData ? (
        <div className="flex h-[260px] items-center justify-center">
          <EmptyState
            title="No category activity"
            description="Category performance appears once products are viewed or sold."
          />
        </div>
      ) : (
        <div className="h-[260px] space-y-3 overflow-y-auto pr-1">
          {categories.map((category) => (
            <div key={category.category} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-xs font-medium text-foreground">
                  {category.category}
                </span>
                <span className="shrink-0 text-xs font-semibold text-foreground">
                  {formatCurrency(category.revenue)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${
                      maxRevenue > 0
                        ? (category.revenue / maxRevenue) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                {formatNumber(category.unitsSold)} units {"\u00b7"}{" "}
                {formatNumber(category.productViews)} views {"\u00b7"}{" "}
                {formatNumber(category.productClicks)} clicks
              </p>
            </div>
          ))}
        </div>
      )}
    </ChartCard>
  );
}
