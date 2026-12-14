"use client";

import { PackageSearch } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { InfoTooltip } from "@/components/seller/dashboard/analytics/info-tooltip";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { AnalyticsProductSummary } from "@/lib/analytics-types";

export function ProductPerformanceTable({ query }: { query: string }) {
  const { data, loading, error, retry } = useWidget<AnalyticsProductSummary>(
    `/dashboard/analytics/product-summary?limit=10${
      query ? `&${query.slice(1)}` : ""
    }`,
  );

  const products = data?.products ?? [];

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          Product Performance
          <InfoTooltip label="About product performance">
            Sales and engagement for the products with the most revenue in the
            selected period. Views and clicks combine marketplace and storefront
            activity.
          </InfoTooltip>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <WidgetError label="product performance" onRetry={retry} />
        ) : products.length === 0 ? (
          <div className="flex h-[260px] items-center justify-center">
            <EmptyState
              icon={PackageSearch}
              title="No product activity"
              description="Products appear once they are viewed, clicked or sold."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 font-medium">Product</th>
                  <th className="pb-2 font-medium">Category</th>
                  <th className="pb-2 text-right font-medium">Views</th>
                  <th className="pb-2 text-right font-medium">Clicks</th>
                  <th className="pb-2 text-right font-medium">Visitors</th>
                  <th className="pb-2 text-right font-medium">Units</th>
                  <th className="pb-2 text-right font-medium">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((product) => (
                  <tr key={product.productGroupId} className="text-xs">
                    <td className="py-3 pr-4">
                      <div className="flex min-w-[220px] items-center gap-3">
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
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {product.title}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {product.brand || "Product"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {product.category}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {formatNumber(product.productViews)}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {formatNumber(product.productClicks)}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">
                      {formatNumber(product.clickedVisitors)}
                    </td>
                    <td className="py-3 text-right font-medium text-foreground">
                      {formatNumber(product.unitsSold)}
                    </td>
                    <td className="py-3 text-right font-semibold text-foreground">
                      {formatCurrency(product.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
