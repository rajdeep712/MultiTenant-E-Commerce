import { RotateCcw } from "lucide-react";

export function ItemRefundTag({
  pending,
  count,
}: {
  pending: boolean;
  count: number;
}) {
  const label = pending
    ? "Item refund pending"
    : count === 1
      ? "1 item refunded"
      : `${count} items refunded`;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset whitespace-nowrap ${
        pending
          ? "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40"
          : "bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/40"
      }`}
    >
      <RotateCcw className="h-2.5 w-2.5" />
      {label}
    </span>
  );
}
