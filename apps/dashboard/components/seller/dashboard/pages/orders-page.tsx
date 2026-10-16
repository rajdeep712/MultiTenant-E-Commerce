"use client";

import { useState } from "react";
import {
  Download,
  ShoppingCart,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { StatsCardsSkeleton } from "@/components/seller/dashboard/pages/stats-cards-grid";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { OrdersTable } from "@/components/seller/dashboard/orders-table";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { useWidget } from "@/hooks/use-widget";
import { usePaginatedOrders } from "@/hooks/use-orders";
import { useOrderActions } from "@/hooks/use-order-actions";
import { formatNumber } from "@/lib/format";
import type { OrderMetrics } from "@/lib/dashboard-types";

const TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
] as const;

export function OrdersPage() {
  const [tab, setTab] = useState("all");

  const metrics = useWidget<OrderMetrics>("/dashboard/order-metrics");
  const orders = usePaginatedOrders(tab);

  const handleActionDone = () => {
    orders.refresh();
    metrics.retry();
  };
  const { run, isBusy, busyAction } = useOrderActions(handleActionDone);

  const handleTabChange = (next: string) => {
    setTab(next);
    orders.setPage(1);
  };

  const { current, loading, error, total, totalPages, page, limit } = orders;
  const rows = current?.orders ?? [];
  const pendingCount = metrics.data?.newOrders ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Orders</h1>
          <p className="text-sm text-muted-foreground">Manage and fulfill customer orders</p>
        </div>
        <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted">
          <Download className="h-3.5 w-3.5" /> Export
        </button>
      </div>

      {metrics.loading ? (
        <StatsCardsSkeleton />
      ) : metrics.error || !metrics.data ? (
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <WidgetError label="order metrics" onRetry={metrics.retry} />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            label="Total Orders"
            value={formatNumber(metrics.data.total)}
            icon={ShoppingCart}
          />
          <StatsCard
            label="Pending"
            value={formatNumber(metrics.data.pending)}
            icon={Clock}
          />
          <StatsCard
            label="Delivered"
            value={formatNumber(metrics.data.delivered)}
            icon={CheckCircle2}
          />
          <StatsCard
            label="Cancelled"
            value={formatNumber(metrics.data.cancelled)}
            icon={XCircle}
          />
        </div>
      )}

      <Tabs value={tab} onValueChange={handleTabChange}>
        <TabsList className="bg-muted p-0.5">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="text-xs">
              {t.label}
              {t.value === "pending" && pendingCount > 0 && (
                <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500/20 px-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/25 dark:text-amber-300">
                  {pendingCount}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          {error ? (
            <WidgetError label="orders" onRetry={orders.retry} />
          ) : !loading && rows.length === 0 ? (
            <EmptyState
              title={tab === "all" ? "No orders yet" : `No ${tab} orders`}
              description="Orders will appear here once customers start buying."
            />
          ) : (
            <OrdersTable
              rows={rows}
              loading={loading}
              limit={limit}
              actions={{ busy: isBusy, busyAction, run }}
            />
          )}

          <PaginationBar
            label="orders"
            page={page}
            limit={limit}
            total={total}
            totalPages={totalPages}
            onPageChange={orders.setPage}
            onLimitChange={orders.setLimit}
          />
        </CardContent>
      </Card>
    </div>
  );
}
