import { titleCase } from "@/lib/format";

const styles: Record<string, string> = {
  PAID: "bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-500/40",
  REFUNDED:
    "bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/40",
  REFUND_PENDING:
    "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40",
  REFUND_FAILED:
    "bg-red-500/15 text-red-700 ring-red-500/30 dark:bg-red-500/20 dark:text-red-300 dark:ring-red-500/40",
  FAILED:
    "bg-red-500/15 text-red-700 ring-red-500/30 dark:bg-red-500/20 dark:text-red-300 dark:ring-red-500/40",
};

export function PaymentStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset whitespace-nowrap ${
        styles[status] ??
        "bg-muted text-muted-foreground ring-border"
      }`}
    >
      {titleCase(status)}
    </span>
  );
}
