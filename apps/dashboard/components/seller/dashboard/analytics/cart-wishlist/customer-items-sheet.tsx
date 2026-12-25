"use client";

import { useEffect, useState } from "react";
import { Heart, PackageSearch } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
  getInitials,
} from "@/lib/format";
import type {
  CustomerEngagementItemsResponse,
  CustomerEngagementRow,
  EngagementChannel,
  EngagementChannelFilter,
  EngagementItemRow,
} from "@/lib/cart-wishlist-analytics-types";

const CHANNEL_META: Record<
  EngagementChannel,
  { label: string; shortLabel: string; color: string }
> = {
  MARKETPLACE: {
    label: "Marketplace cart",
    shortLabel: "Marketplace",
    color: "var(--chart-1)",
  },
  STOREFRONT: {
    label: "Storefront cart",
    shortLabel: "Storefront",
    color: "var(--chart-2)",
  },
  WISHLIST: {
    label: "Wishlist",
    shortLabel: "Wishlist",
    color: "var(--chart-3)",
  },
};

const CHANNEL_FILTERS: Array<{
  key: EngagementChannelFilter;
  label: string;
}> = [
  { key: "ALL", label: "All" },
  { key: "MARKETPLACE", label: "Marketplace cart" },
  { key: "STOREFRONT", label: "Storefront cart" },
  { key: "WISHLIST", label: "Wishlist" },
];

function SummaryTile({
  label,
  value,
  title,
}: {
  label: string;
  value: string;
  title?: string;
}) {
  return (
    <div
      title={title}
      className="rounded-lg border border-border/70 bg-muted/30 px-2.5 py-2"
    >
      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 truncate text-sm font-semibold tabular-nums text-foreground">
        {value}
      </p>
    </div>
  );
}

function ItemCard({ item }: { item: EngagementItemRow }) {
  const meta = CHANNEL_META[item.channel];
  const isWishlist = item.channel === "WISHLIST";
  const isStale = item.daysStored >= 15;
  const quantityLabel = isWishlist
    ? item.quantity === 1
      ? "save"
      : "saves"
    : item.quantity === 1
      ? "unit"
      : "units";

  return (
    <div className="rounded-xl border border-border p-3 transition hover:border-border hover:shadow-sm">
      <div className="flex gap-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted">
          {item.image ? (
            <img
              src={item.image}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : isWishlist ? (
            <Heart className="h-5 w-5 text-muted-foreground" />
          ) : (
            <PackageSearch className="h-5 w-5 text-muted-foreground" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p
                title={item.productTitle}
                className="line-clamp-2 text-xs font-semibold leading-snug text-foreground"
              >
                {item.productTitle}
              </p>
              {item.productBrand && (
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {item.productBrand}
                </p>
              )}
            </div>
            <span
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
              title={meta.label}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: meta.color }}
              />
              {meta.shortLabel}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {item.variantName && (
              <span className="max-w-full truncate rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                {item.variantName}
              </span>
            )}
            {item.sizeLabel && (
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                Size: {item.sizeLabel}
              </span>
            )}
            {item.sku && (
              <span
                title={item.sku}
                className="max-w-full truncate rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
              >
                {item.sku}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tabular-nums text-foreground">
                {formatCurrency(item.value)}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {isWishlist
                  ? `${formatCurrency(item.unitPrice)} current starting price`
                  : `${formatCurrency(item.unitPrice)} each`}{" "}
                · {formatNumber(item.quantity)} {quantityLabel}
              </p>
            </div>
            <span
              className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                isStale
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-border bg-muted/40 text-muted-foreground"
              }`}
            >
              {formatNumber(item.daysStored)}{" "}
              {item.daysStored === 1 ? "day" : "days"} held
            </span>
          </div>

          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
            Added {formatDateTime(item.addedAt)}
            {!isWishlist &&
            item.updatedAt &&
            new Date(item.updatedAt).getTime() !==
              new Date(item.addedAt).getTime()
              ? ` · Updated ${formatDateTime(item.updatedAt)}`
              : ""}
          </p>
        </div>
      </div>
    </div>
  );
}

function ItemsSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="rounded-xl border border-border p-3">
          <div className="flex gap-3">
            <Skeleton className="h-16 w-16 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <div className="flex justify-between gap-4">
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-4 w-20 rounded-full" />
              </div>
              <Skeleton className="h-2.5 w-24" />
              <Skeleton className="h-4 w-36" />
              <div className="flex justify-between gap-4">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-4 w-20 rounded-full" />
              </div>
              <Skeleton className="h-2.5 w-44" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

interface CustomerItemsSheetProps {
  customer: CustomerEngagementRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
}

export function CustomerItemsSheet({
  customer,
  open,
  onOpenChange,
  query,
}: CustomerItemsSheetProps) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [channel, setChannel] = useState<EngagementChannelFilter>("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [data, setData] = useState<CustomerEngagementItemsResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const customerId = customer?.id ?? null;

  useEffect(() => {
    setPage(1);
    setChannel("ALL");
    setData(null);
    setLoading(true);
    setError(false);
  }, [customerId]);

  useEffect(() => {
    setPage(1);
  }, [channel, query]);

  useEffect(() => {
    if (!open || !customerId) return;
    if (!activeStore) {
      setData(null);
      setLoading(false);
      setError(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(false);

    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      channel,
    });
    const endpoint = `/dashboard/analytics/cart-wishlist/customers/${encodeURIComponent(
      customerId,
    )}/items?${params.toString()}${query ? `&${query.slice(1)}` : ""}`;

    api
      .get(endpoint)
      .then((res) => {
        if (!active) return;
        const next = res.data.data as CustomerEngagementItemsResponse;
        if (next.total > 0 && page > next.totalPages) {
          setPage(next.totalPages);
          return;
        }
        setData(next);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    open,
    customerId,
    activeStore,
    channel,
    page,
    limit,
    query,
    refreshKey,
  ]);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const isEmpty = !loading && !error && items.length === 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-hidden p-0 sm:max-w-[48rem]"
      >
        {customer && (
          <>
            <SheetHeader className="shrink-0 border-b border-border p-4 pr-12">
              <div className="flex items-center gap-3">
                <Avatar className="h-11 w-11 shrink-0">
                  {customer.avatar && (
                    <AvatarImage src={customer.avatar} alt={customer.name} />
                  )}
                  <AvatarFallback className="text-xs font-semibold">
                    {getInitials(customer.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <SheetTitle className="truncate text-base font-semibold text-foreground">
                    {customer.name}
                  </SheetTitle>
                  <SheetDescription className="truncate text-xs text-muted-foreground">
                    {customer.email}
                  </SheetDescription>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <SummaryTile
                  label="Cart lines"
                  value={formatNumber(customer.total.cartEntries)}
                  title={`${formatNumber(customer.total.cartUnits)} cart units`}
                />
                <SummaryTile
                  label="Cart value"
                  value={formatCurrency(customer.total.cartValue)}
                />
                <SummaryTile
                  label="Wishlist saves"
                  value={formatNumber(customer.total.wishlistSaves)}
                  title={`Wishlist value ${formatCurrency(customer.total.wishlistValue)} at current starting prices`}
                />
                <SummaryTile
                  label="Longest held"
                  value={`${formatNumber(customer.total.maxDays)} ${
                    customer.total.maxDays === 1 ? "day" : "days"
                  }`}
                />
              </div>
            </SheetHeader>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border px-4 py-2.5">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Channel
              </span>
              {CHANNEL_FILTERS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setChannel(option.key)}
                  aria-pressed={channel === option.key}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    channel === option.key
                      ? "border-foreground/20 bg-foreground text-background"
                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {option.label}
                </button>
              ))}
              {!loading && !error && data && (
                <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
                  {formatNumber(total)} {total === 1 ? "entry" : "entries"}
                </span>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {error ? (
                <WidgetError
                  label={`${customer.name}'s cart and wishlist items`}
                  onRetry={() => setRefreshKey((key) => key + 1)}
                />
              ) : !activeStore ? (
                <EmptyState
                  icon={PackageSearch}
                  title="No active store selected"
                  description="Select a store to see this customer's cart and wishlist activity."
                />
              ) : loading ? (
                <ItemsSkeleton />
              ) : isEmpty ? (
                <EmptyState
                  icon={channel === "WISHLIST" ? Heart : PackageSearch}
                  title={
                    channel === "ALL"
                      ? "No cart or wishlist items"
                      : `No ${CHANNEL_FILTERS.find(
                          (option) => option.key === channel,
                        )?.label.toLowerCase()} items`
                  }
                  description="This customer has no matching entries in the selected date range."
                  action={
                    channel !== "ALL" ? (
                      <button
                        type="button"
                        onClick={() => setChannel("ALL")}
                        className="cursor-pointer text-xs font-medium text-accent hover:underline"
                      >
                        Show all channels
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <ItemCard
                      key={`${item.channel}-${item.id}-${item.sizeLabel ?? ""}`}
                      item={item}
                    />
                  ))}
                </div>
              )}
            </div>

            {!loading && !error && data && total > 0 && (
              <div className="shrink-0">
                <PaginationBar
                  label="entries"
                  page={page}
                  limit={limit}
                  total={total}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  onLimitChange={(nextLimit) => {
                    setLimit(nextLimit);
                    setPage(1);
                  }}
                />
              </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
