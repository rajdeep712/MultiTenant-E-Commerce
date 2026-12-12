"use client";

import { useState } from "react";
import {
  BadgeIndianRupee,
  ChevronRight,
  Clock3,
  Info,
  RotateCcw,
  Wallet,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/components/seller/dashboard/stats-card";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { SettlementDetailDialog } from "@/components/seller/dashboard/settlement-detail-dialog";
import { useWidget } from "@/hooks/use-widget";
import { formatCurrency, formatDate, titleCase } from "@/lib/format";
import type { SettlementPage } from "@/lib/dashboard-types";

const STATUSES = ["all", "PENDING", "SUCCESS", "CANCELLED", "REVERSED"] as const;

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  SUCCESS: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  CANCELLED: "bg-muted text-muted-foreground",
  REVERSED: "bg-destructive/15 text-destructive",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Awaiting return window",
  SUCCESS: "Settled",
  CANCELLED: "Cancelled",
  REVERSED: "Reversed",
};

export function SettlementsPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("all");
  const [selectedSettlementId, setSelectedSettlementId] = useState<
    string | null
  >(null);

  const query = `/dashboard/settlements?page=${page}&limit=${limit}${
    status !== "all" ? `&status=${status}` : ""
  }`;
  const settlements = useWidget<SettlementPage>(query);

  const data = settlements.data;
  const rows = data?.settlements ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Settlements</h1>
        <p className="text-sm text-muted-foreground">
          Seller earnings become eligible after the return window ends.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/30 px-3.5 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <p>
          Settlements are simulated in the dashboard ledger — no Cashfree
          on-demand payout is triggered in test mode. A daily sweep runs at
          11:00 AM IST and settles each order only after delivery and its
          longest product return window has closed. Cancellations and refunds
          reverse the matching settlement.
        </p>
      </div>

      {settlements.loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : settlements.error || !data ? (
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <WidgetError label="settlements" onRetry={settlements.retry} />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatsCard
            label="Pending"
            value={formatCurrency(data.summary.pendingAmount)}
            icon={Clock3}
          />
          <StatsCard
            label="Settled"
            value={formatCurrency(data.summary.successAmount)}
            icon={BadgeIndianRupee}
          />
          <StatsCard
            label="Reversed / cancelled"
            value={formatCurrency(data.summary.cancelledAmount)}
            icon={RotateCcw}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {STATUSES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setStatus(item);
              setPage(1);
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              status === item
                ? "bg-foreground text-background"
                : "border border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {item === "all"
              ? "All"
              : (STATUS_LABELS[item] ?? titleCase(item))}
          </button>
        ))}
      </div>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          {settlements.loading ? (
            <div className="space-y-2 p-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : settlements.error || !data ? (
            <WidgetError label="settlements" onRetry={settlements.retry} />
          ) : rows.length === 0 ? (
            <EmptyState
              title="No settlements yet"
              description="A settlement is created for each paid store order."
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
                      Amount
                    </th>
                    <th className="p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Status
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
                      Eligible on
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                      Settled on
                    </th>
                    <th className="hidden p-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:table-cell">
                      Reference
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
                      aria-label={`View settlement breakdown for ${row.orderNumber}`}
                      onClick={() => setSelectedSettlementId(row.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedSettlementId(row.id);
                        }
                      }}
                      className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <td className="p-3">
                        <p className="text-xs font-semibold text-foreground">
                          {row.orderNumber}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {row.buyerName} · {titleCase(row.orderStatus)}
                        </p>
                      </td>
                      <td className="p-3 text-xs font-semibold text-foreground">
                        <p>{formatCurrency(row.amount)}</p>
                        {row.refundedAmount > 0 && (
                          <p className="text-[10px] font-medium text-sky-700 dark:text-sky-300">
                            − {formatCurrency(row.refundedAmount)} refunded
                          </p>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            STATUS_STYLES[row.status] ??
                            "bg-muted text-muted-foreground"
                          }`}
                        >
                          {STATUS_LABELS[row.status] ?? titleCase(row.status)}
                        </span>
                      </td>
                      <td className="hidden p-3 text-xs text-muted-foreground sm:table-cell">
                        {row.amount <= 0
                          ? "-"
                          : row.deliveredAt
                            ? formatDate(row.eligibleAt)
                            : "Awaiting delivery"}
                      </td>
                      <td className="hidden p-3 text-xs text-muted-foreground lg:table-cell">
                        {row.settledAt ? (
                          <>
                            <p className="text-foreground">
                              {formatDate(row.settledAt)}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {row.bankLast4
                                ? `A/C •••• ${row.bankLast4}`
                                : "Bank account unavailable"}
                            </p>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="hidden p-3 font-mono text-[10px] text-muted-foreground lg:table-cell">
                        {row.reference ?? "—"}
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
              label="settlements"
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

      {data && rows.length > 0 && data.summary.pendingCount > 0 && (
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <Wallet className="h-3.5 w-3.5" />
          {data.summary.pendingCount} settlement
          {data.summary.pendingCount === 1 ? "" : "s"} waiting for delivery or
          the return window.
        </div>
      )}

      {selectedSettlementId && (
        <SettlementDetailDialog
          settlementId={selectedSettlementId}
          open={Boolean(selectedSettlementId)}
          onOpenChange={(open) => {
            if (!open) setSelectedSettlementId(null);
          }}
        />
      )}
    </div>
  );
}
