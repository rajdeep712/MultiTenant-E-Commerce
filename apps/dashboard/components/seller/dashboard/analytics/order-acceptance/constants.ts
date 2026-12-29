import type {
  OrderOutcomeKey,
  OrderRetentionStatus,
} from "@/lib/order-acceptance-analytics-types";

export const ORDER_OUTCOME_COLORS: Record<OrderOutcomeKey, string> = {
  ACCEPTED: "var(--chart-1)",
  ACCEPTED_THEN_BUYER_CANCELLED: "var(--chart-4)",
  AUTO_CANCELLED: "var(--chart-5)",
  SELLER_CANCELLED: "var(--destructive)",
  BUYER_CANCELLED: "var(--chart-3)",
  AWAITING_ACCEPTANCE: "var(--chart-2)",
  OTHER: "var(--muted-foreground)",
};

export const RETENTION_STATUS_META: Record<
  OrderRetentionStatus,
  {
    label: string;
    description: string;
    badgeClass: string;
    color: string;
  }
> = {
  RECOVERED: {
    label: "Recovered",
    description:
      "Placed at least one non-cancelled order after the latest seller cancellation.",
    badgeClass: "border-primary/30 bg-primary/10 text-primary",
    color: "var(--chart-1)",
  },
  RETURNED_NOT_RETAINED: {
    label: "Returned, not retained",
    description:
      "Ordered again after a cancellation, but follow-up orders were cancelled.",
    badgeClass:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    color: "var(--chart-4)",
  },
  NEVER_RETURNED: {
    label: "Never returned",
    description: "No order placed after the first seller cancellation.",
    badgeClass:
      "border-destructive/30 bg-destructive/10 text-destructive",
    color: "var(--destructive)",
  },
};

export const formatRate = (value: number | null): string =>
  value === null ? "—" : `${value.toFixed(1)}%`;

export const formatHours = (hours: number | null): string => {
  if (hours === null) return "—";
  if (hours === 0) return "0h";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < 24) {
    return `${hours.toFixed(hours < 10 ? 1 : 0).replace(/\.0$/, "")}h`;
  }
  return `${(hours / 24).toFixed(1).replace(/\.0$/, "")}d`;
};
