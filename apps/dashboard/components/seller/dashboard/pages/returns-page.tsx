"use client";

import { useState } from "react";
import { ChevronRight, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { ReturnDetailDialog } from "@/components/seller/dashboard/return-detail-dialog";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatDate, orderStatusLabel, titleCase } from "@/lib/format";
import type { ReturnListItem, ReturnsPage as ReturnsPageData } from "@/lib/dashboard-types";

const statusClass = (status: string) => {
  if (status === "SUCCESS") {
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  }
  if (status === "PENDING" || status === "PROCESSING") {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
  }
  return "bg-red-500/15 text-red-700 dark:text-red-300";
};

const statusLabel = (status: string) =>
  status === "SUCCESS" ? "Refunded" : titleCase(status);

const isSellerCancelled = (row: ReturnListItem) =>
  row.orderStatus === "CANCELLED" && row.cancelledBy === "SELLER";

const itemLabel = (row: ReturnListItem) => {
  if (isSellerCancelled(row)) return "_";
  return (
    row.itemName ??
    (row.quantity !== null ? "Item details unavailable" : "Entire order")
  );
};

const cancelledByLabel = (row: ReturnListItem) => {
  if (row.orderStatus !== "CANCELLED") return "—";
  if (row.cancelledBy === "SELLER") return "Seller";
  if (row.cancelledBy === "BUYER") return "Buyer";
  return "—";
};

export function ReturnsPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedReturn, setSelectedReturn] = useState<ReturnListItem | null>(
    null,
  );

  const returns = useWidget<ReturnsPageData>(
    `/dashboard/returns?page=${page}&limit=${limit}`,
  );
  const data = returns.data;
  const rows = data?.returns ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Refunds</h1>
        <p className="text-sm text-muted-foreground">
          Every refund requested against your store&apos;s orders, including
          item-level and order-level refunds.
        </p>
      </div>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          {returns.loading ? (
            <div className="space-y-2 p-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : returns.error || !data ? (
            <WidgetError label="refunds" onRetry={returns.retry} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={RotateCcw}
              title="No refunds yet"
              description="Customer refund requests for your store orders will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Order
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Items returned
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:table-cell">
                      Cancelled by
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Amount
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Status
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                      Requested
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground xl:table-cell">
                      Reason
                    </th>
                    <th className="p-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`View refund details for ${row.orderNumber}`}
                      onClick={() => setSelectedReturn(row)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedReturn(row);
                        }
                      }}
                      className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <td className="p-3">
                        <p className="text-xs font-semibold text-foreground">
                          {row.orderNumber}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {row.buyerName} ·{" "}
                          {orderStatusLabel(
                            row.orderStatus,
                            row.cancelledBy,
                          )}
                        </p>
                      </td>
                      <td className="p-3">
                        <p className="max-w-52 text-xs font-medium text-foreground">
                          {itemLabel(row)}
                        </p>
                        {(row.itemSku || row.quantity !== null) && (
                          <p className="text-[10px] text-muted-foreground">
                            {row.itemSku ?? "—"}
                            {row.quantity !== null
                              ? ` · Qty ${row.quantity}`
                              : ""}
                          </p>
                        )}
                      </td>
                      <td className="hidden p-3 text-xs text-muted-foreground md:table-cell">
                        {cancelledByLabel(row)}
                      </td>
                      <td className="p-3 text-xs font-semibold text-foreground">
                        {formatCurrency(row.amount)}
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${statusClass(row.status)}`}
                        >
                          {statusLabel(row.status)}
                        </span>
                      </td>
                      <td className="hidden p-3 text-xs text-muted-foreground lg:table-cell">
                        {formatDate(row.requestedAt)}
                      </td>
                      <td className="hidden p-3 xl:table-cell">
                        <p
                          className="line-clamp-2 max-w-xs text-xs text-muted-foreground"
                          title={row.reason ?? undefined}
                        >
                          {row.reason ?? "No reason provided"}
                        </p>
                      </td>
                      <td className="p-3 text-right">
                        <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data && (
            <PaginationBar
              label="refunds"
              page={page}
              limit={limit}
              total={data.total}
              totalPages={data.totalPages}
              onPageChange={setPage}
              onLimitChange={(next) => {
                setLimit(next);
                setPage(1);
              }}
            />
          )}
        </CardContent>
      </Card>

      {selectedReturn && (
        <ReturnDetailDialog
          row={selectedReturn}
          open={Boolean(selectedReturn)}
          onOpenChange={(open) => {
            if (!open) setSelectedReturn(null);
          }}
        />
      )}
    </div>
  );
}
