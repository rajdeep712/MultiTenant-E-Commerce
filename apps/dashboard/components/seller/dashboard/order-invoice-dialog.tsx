"use client";

import { useRef, useState } from "react";
import { Download, Loader2, ReceiptText, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { OrderInvoice } from "@/components/seller/dashboard/order-invoice";
import { useWidget } from "@/hooks/use-widget";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";
import type { OrderDetail } from "@/lib/dashboard-types";

function InvoiceSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[210mm] space-y-6 bg-white px-6 py-7 shadow-xl ring-1 ring-slate-200 sm:px-10 sm:py-10">
      <div className="flex items-start justify-between gap-6">
        <div className="flex gap-3">
          <Skeleton className="h-12 w-12 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-44" />
            <Skeleton className="h-3 w-36" />
          </div>
        </div>
        <div className="space-y-2">
          <Skeleton className="ml-auto h-6 w-24" />
          <Skeleton className="ml-auto h-3 w-28" />
        </div>
      </div>
      <div className="grid gap-4 border-y border-slate-200 py-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-44" />
          <Skeleton className="h-3 w-40" />
        </div>
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
      <Skeleton className="h-44 w-full rounded-xl" />
      <div className="ml-auto w-full max-w-72 space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-5 w-full" />
      </div>
    </div>
  );
}

function InvoicePreview({
  orderNumber,
  onClose,
}: {
  orderNumber: string;
  onClose: () => void;
}) {
  const order = useWidget<OrderDetail>(`/dashboard/orders/${orderNumber}`);
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  const canDownload =
    Boolean(order.data) && !order.loading && !order.error && !downloading;

  const handleDownload = async () => {
    if (!order.data || !invoiceRef.current || downloading) return;

    setDownloading(true);
    setDownloadError(false);

    try {
      await downloadInvoicePdf(
        invoiceRef.current,
        `${order.data.orderNumber}.pdf`,
      );
    } catch {
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-popover/95 px-4 py-3 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
            <ReceiptText className="h-4 w-4 text-foreground" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-sm font-semibold text-foreground">
              Invoice preview
            </DialogTitle>
            <DialogDescription className="truncate font-mono text-[10px]">
              {orderNumber}
            </DialogDescription>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            onClick={handleDownload}
            disabled={!canDownload}
          >
            {downloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {downloading ? "Preparing..." : "Download PDF"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close invoice preview"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="bg-muted/40 p-3 sm:p-6">
        {order.loading ? (
          <InvoiceSkeleton />
        ) : order.error || !order.data ? (
          <div className="mx-auto w-full max-w-md rounded-xl border border-border bg-card p-6">
            <WidgetError label="invoice" onRetry={order.retry} />
          </div>
        ) : (
          <>
            {downloadError && (
              <p
                role="alert"
                className="mx-auto mb-3 w-full max-w-[210mm] rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[11px] text-destructive"
              >
                Could not create the PDF. Please try again.
              </p>
            )}
            <div ref={invoiceRef} className="mx-auto w-full max-w-[210mm]">
              <OrderInvoice data={order.data} />
            </div>
          </>
        )}
      </div>
    </>
  );
}

export function OrderInvoiceDialog({
  orderNumber,
  open,
  onOpenChange,
}: {
  orderNumber: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[92vh] gap-0 overflow-y-auto p-0 sm:max-w-[1080px]"
      >
        {open && orderNumber ? (
          <InvoicePreview
            orderNumber={orderNumber}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
