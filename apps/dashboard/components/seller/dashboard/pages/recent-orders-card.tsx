"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatRelativeTime, titleCase } from "@/lib/format";
import type { RecentOrder } from "@/lib/dashboard-types";

function RecentOrdersSkeleton() {
  return (
    <Card className="border-border shadow-sm lg:col-span-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-16" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center justify-between py-1">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <div className="space-y-1">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-2.5 w-32" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-3 w-14" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function RecentOrdersCard() {
  const { data, loading, error, retry } = useWidget<RecentOrder[]>(
    "/dashboard/recent-orders?limit=5",
  );

  if (loading) return <RecentOrdersSkeleton />;

  return (
    <Card className="border-border shadow-sm lg:col-span-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground">
            Recent Orders
          </CardTitle>
          <Link
            href="/orders"
            className="text-[11px] font-medium text-foreground hover:underline"
          >
            View all
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {error || !data ? (
          <WidgetError label="recent orders" onRetry={retry} />
        ) : data.length === 0 ? (
          <EmptyState title="No orders yet" description="Orders will appear here once customers start buying." />
        ) : (
          <div className="space-y-3">
            {data.map((order) => {
              const status = titleCase(order.status);
              return (
                <div
                  key={order.id}
                  className="flex items-center justify-between py-1"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-[10px] font-bold text-foreground">
                      {order.customer.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-foreground">
                        {order.customer}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {order.id} &middot; {formatRelativeTime(order.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-foreground">
                      {formatCurrency(order.amount)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        status === "Delivered"
                          ? "bg-accent text-accent-foreground"
                          : status === "Cancelled"
                            ? "bg-muted text-muted-foreground"
                            : "bg-muted text-foreground"
                      }`}
                    >
                      {status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
