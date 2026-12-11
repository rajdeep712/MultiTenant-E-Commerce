import {
  Archive,
  CircleCheck,
  FilePenLine,
  PackageX,
  type LucideIcon,
} from "lucide-react";
import type { ProductListStatus } from "@/lib/dashboard-types";

export type ProductStatusTab = "all" | ProductListStatus;

export const PRODUCT_STATUS_TABS: {
  value: ProductStatusTab;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Draft" },
  { value: "OUT_OF_STOCK", label: "Out of Stock" },
  { value: "ARCHIVED", label: "Archived" },
];

interface StatusMeta {
  label: string;
  description: string;
  icon: LucideIcon;
  badgeClassName: string;
  dotClassName: string;
  selectedClassName: string;
}

export const PRODUCT_STATUS_META: Record<ProductListStatus, StatusMeta> = {
  PUBLISHED: {
    label: "Published",
    description: "Visible in the storefront and available for orders.",
    icon: CircleCheck,
    badgeClassName:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-400",
    dotClassName: "bg-emerald-500 dark:bg-emerald-400",
    selectedClassName:
      "border-emerald-300 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  DRAFT: {
    label: "Draft",
    description: "Hidden from buyers while the product is being prepared.",
    icon: FilePenLine,
    badgeClassName:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-400",
    dotClassName: "bg-amber-500 dark:bg-amber-400",
    selectedClassName:
      "border-amber-300 bg-amber-50 text-amber-800 ring-2 ring-amber-500/20 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  },
  OUT_OF_STOCK: {
    label: "Out of Stock",
    description: "Published, but buyers cannot add this item to their cart.",
    icon: PackageX,
    badgeClassName:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-400",
    dotClassName: "bg-red-500 dark:bg-red-400",
    selectedClassName:
      "border-red-300 bg-red-50 text-red-800 ring-2 ring-red-500/20 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300",
  },
  ARCHIVED: {
    label: "Archived",
    description: "Hidden from the storefront and preserved for later.",
    icon: Archive,
    badgeClassName:
      "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-500/25 dark:bg-slate-500/10 dark:text-slate-400",
    dotClassName: "bg-slate-400 dark:bg-slate-500",
    selectedClassName:
      "border-slate-300 bg-slate-50 text-slate-700 ring-2 ring-slate-500/20 dark:border-slate-500/30 dark:bg-slate-500/10 dark:text-slate-300",
  },
};

export function ProductStatusBadge({ status }: { status: ProductListStatus }) {
  const meta = PRODUCT_STATUS_META[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-semibold ${meta.badgeClassName}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClassName}`} />
      {meta.label}
    </span>
  );
}
