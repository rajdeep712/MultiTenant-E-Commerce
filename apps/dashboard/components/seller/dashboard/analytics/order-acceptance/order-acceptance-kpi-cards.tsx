"use client";

import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  Hourglass,
  PackageX,
  Timer,
  UserX,
  XCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { OrderAcceptanceSummary } from "@/lib/order-acceptance-analytics-types";
import { formatHours, formatRate } from "./constants";

interface OrderAcceptanceKpiCardsProps {
  data: OrderAcceptanceSummary | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function OrderAcceptanceKpiCards({
  data,
  loading,
  error,
  onRetry,
}: OrderAcceptanceKpiCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 9 }).map((_, index) => (
          <Skeleton key={index} className="h-[104px] w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <WidgetError
            label="order acceptance summary"
            onRetry={onRetry}
          />
        </CardContent>
      </Card>
    );
  }

  const metrics = data.metrics;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatsCard
        label="Total Orders"
        value={formatNumber(metrics.totalOrders)}
        icon={ClipboardList}
        helpText="Orders created in the selected period. Acceptance is detected from confirmation timestamps or later fulfilment status, so older fulfilled orders count as accepted."
      />
      <StatsCard
        label="Acceptance Rate"
        value={formatRate(metrics.acceptanceRate)}
        icon={CheckCircle2}
        helpText={`${formatNumber(
          metrics.acceptedOrders,
        )} orders were accepted at some point, including orders later cancelled by the buyer or seller.`}
      />
      <StatsCard
        label="Awaiting Acceptance"
        value={formatNumber(metrics.awaitingAcceptanceOrders)}
        icon={Clock3}
        helpText="Pending orders that have not yet been accepted. Accept orders within 48 hours; unaccepted orders are automatically cancelled and refunded."
      />
      <StatsCard
        label="Seller Cancellations"
        value={formatNumber(metrics.sellerCancelledOrders)}
        icon={XCircle}
        helpText={`${formatRate(
          metrics.sellerCancellationRate,
        )} of orders · ${formatCurrency(
          metrics.sellerCancelledValue,
        )} cancelled value. Includes manual seller cancellations after acceptance, but excludes automatic 48-hour SLA cancellations.`}
      />
      <StatsCard
        label="Auto-Cancelled"
        value={formatNumber(metrics.autoCancelledOrders)}
        icon={PackageX}
        helpText={`${formatRate(
          metrics.autoCancellationRate,
        )} of orders · ${formatCurrency(
          metrics.autoCancelledValue,
        )} order value. Orders that were not accepted within 48 hours and were refunded automatically. These count against acceptance, not manual seller cancellations.`}
      />
      <StatsCard
        label="Buyer Cancellations"
        value={formatNumber(metrics.buyerCancelledOrders)}
        icon={UserX}
        helpText={`${formatRate(
          metrics.buyerCancellationRate,
        )} of orders. Includes ${formatNumber(
          metrics.acceptedThenBuyerCancelledOrders,
        )} orders the seller accepted before the buyer cancelled.`}
      />
      <StatsCard
        label="Accepted Then Cancelled"
        value={formatNumber(metrics.acceptedThenBuyerCancelledOrders)}
        icon={Timer}
        helpText="Orders the seller accepted that the buyer later cancelled. These are separated from cancellations made before acceptance."
      />
      <StatsCard
        label="Avg. Acceptance Time"
        value={formatHours(metrics.averageAcceptanceHours)}
        icon={Hourglass}
        helpText="Average time from order creation to first seller confirmation, across accepted orders that have a confirmation timestamp."
      />
      <StatsCard
        label="Avg. Seller Cancel Time"
        value={formatHours(metrics.averageSellerCancelHours)}
        icon={Timer}
        helpText="Average time from order creation to manual seller cancellation, across manually seller-cancelled orders. Excludes automatic SLA cancellations and shows a dash when there are none."
      />
    </div>
  );
}
