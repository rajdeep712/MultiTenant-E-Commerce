"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/temp/seller-dashboard-data";
import { PaymentStatusBadge } from "@/components/seller/dashboard/payment-status-badge";
import { OrderActionButtons } from "@/components/seller/dashboard/order-action-buttons";
import { OrderInvoiceDialog } from "@/components/seller/dashboard/order-invoice-dialog";
import { ItemRefundTag } from "@/components/seller/dashboard/refund-state-tag";
import { formatCurrency, formatDateTime, orderStatusLabel } from "@/lib/format";
import type { OrderListItem } from "@/lib/dashboard-types";
import type { OrderActionKind } from "@/hooks/use-order-actions";

export interface OrderTableActions {
  busy: (orderNumber: string) => boolean;
  busyAction: OrderActionKind | null;
  run: (
    orderNumber: string,
    action: OrderActionKind,
    reason?: string,
  ) => Promise<void>;
}

interface OrdersTableProps {
  rows: OrderListItem[];
  loading: boolean;
  limit: number;
  /** When provided, per-row Confirm / Cancel / Undo buttons are rendered. */
  actions?: OrderTableActions;
}

function OrdersTableSkeleton({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="border-b border-border/50 last:border-0">
          <td className="p-3"><Skeleton className="h-3.5 w-20" /></td>
          <td className="p-3">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="mt-1.5 h-2.5 w-14" />
          </td>
          <td className="p-3 hidden md:table-cell"><Skeleton className="h-3.5 w-16" /></td>
          <td className="p-3 hidden lg:table-cell"><Skeleton className="h-3.5 w-12" /></td>
          <td className="p-3"><Skeleton className="h-5 w-16 rounded-full" /></td>
          <td className="p-3 hidden sm:table-cell"><Skeleton className="h-3.5 w-20" /></td>
          <td className="p-3"><Skeleton className="ml-auto h-7 w-16" /></td>
        </tr>
      ))}
    </>
  );
}

/** Order rows table shared by the Orders list and the Customer detail page. */
export function OrdersTable({ rows, loading, limit, actions }: OrdersTableProps) {
  const router = useRouter();
  const [invoiceOrder, setInvoiceOrder] = useState<string | null>(null);

  const openOrder = (orderNumber: string) => {
    router.push(`/orders/${orderNumber}`);
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Order</th>
              <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Customer</th>
              <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider hidden md:table-cell">Amount</th>
              <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Payment</th>
              <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="p-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Date</th>
              <th className="p-3 text-right text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <OrdersTableSkeleton rows={limit} />
            ) : (
              rows.map((o) => (
                <tr
                  key={o.id}
                  role="link"
                  tabIndex={0}
                  aria-label={`Open order ${o.id}`}
                  onClick={() => openOrder(o.id)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      event.target === event.currentTarget
                    ) {
                      openOrder(o.id);
                    }
                  }}
                  className="cursor-pointer border-b border-border/50 outline-none transition last:border-0 hover:bg-muted/30 focus-visible:bg-muted/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40"
                >
                  <td className="p-3">
                    <span className="text-xs font-semibold text-foreground">{o.id}</span>
                  </td>
                  <td className="p-3">
                    <div>
                      <p className="text-xs font-medium text-foreground">{o.customer}</p>
                      <p className="text-[10px] text-muted-foreground">{o.items} items</p>
                    </div>
                  </td>
                  <td className="p-3 text-xs font-semibold text-foreground hidden md:table-cell">{formatCurrency(o.amount)}</td>
                  <td className="p-3 hidden lg:table-cell">
                    <PaymentStatusBadge status={o.paymentStatus} />
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap items-center gap-1">
                      <OrderStatusBadge
                        status={orderStatusLabel(o.status, o.cancelledBy)}
                      />
                      {o.itemRefundState && (
                        <ItemRefundTag
                          pending={o.itemRefundState === "PENDING"}
                          count={
                            o.itemRefundState === "PENDING"
                              ? o.pendingRefundCount
                              : o.refundedItemCount
                          }
                        />
                      )}
                    </div>
                  </td>
                  <td className="p-3 text-xs text-muted-foreground hidden sm:table-cell">{formatDateTime(o.createdAt)}</td>
                  <td className="p-3 text-right" onClick={(event) => event.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      {actions && (
                        <OrderActionButtons
                          orderNumber={o.id}
                          actions={o.actions}
                          busy={actions.busy(o.id)}
                          busyAction={actions.busyAction}
                          run={actions.run}
                        />
                      )}
                      <button
                        type="button"
                        aria-label={`Download invoice for order ${o.id}`}
                        title={`Download invoice for order ${o.id}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          setInvoiceOrder(o.id);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <OrderInvoiceDialog
        orderNumber={invoiceOrder}
        open={invoiceOrder !== null}
        onOpenChange={(open) => {
          if (!open) setInvoiceOrder(null);
        }}
      />
    </>
  );
}
