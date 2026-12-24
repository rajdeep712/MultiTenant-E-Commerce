"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  ExternalLink,
  Loader2,
  RefreshCw,
  Ruler,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type {
  ProductSizeGuide,
  ProductSizeGuideChart,
  ProductSizeGuideVariant,
  ProductSizeGuideVariantSize,
} from "@/lib/marketplace-types";

const humanize = (value: string): string =>
  value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b[a-z]/g, (char) => char.toUpperCase());

const SOURCE_TYPE_LABELS: Record<string, string> = {
  BRAND_OFFICIAL: "Brand official",
  PLATFORM_STANDARD: "Platform baseline",
  PUBLIC_REFERENCE: "Public reference",
  ADMIN_IMPORTED: "Admin imported",
  DEVELOPMENT_EXAMPLE: "Development example",
  CUSTOM: "Store custom",
};

const BASIS_LABELS: Record<string, string> = {
  BODY: "Body measurements",
  GARMENT: "Garment measurements",
  PRODUCT_DIMENSIONS: "Product dimensions",
};

export function useSizeGuideSelection(
  guide: ProductSizeGuide | null,
  activeVariantId?: string | null,
) {
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const variant = useMemo<ProductSizeGuideVariant | null>(() => {
    if (!guide) return null;
    const candidate =
      guide.variants.find((entry) => entry.id === activeVariantId) ??
      (guide.variants.length === 1 ? guide.variants[0] : null);
    return candidate?.nestedSizeEnabled ? candidate : null;
  }, [guide, activeVariantId]);

  const selectedStock = useMemo<ProductSizeGuideVariantSize | null>(() => {
    if (!variant || !selectedSize) return null;
    return (
      variant.sizes.find((size) => size.label === selectedSize) ?? null
    );
  }, [variant, selectedSize]);

  const sizesKey =
    variant?.sizes.map((size) => `${size.label}:${size.quantity}`).join("|") ??
    "";

  useEffect(() => {
    if (!variant) {
      setSelectedSize(null);
      return;
    }
    setSelectedSize((previous) => {
      if (previous) {
        const existing = variant.sizes.find(
          (size) => size.label === previous && size.available,
        );
        if (existing) return previous;
      }
      return variant.sizes.find((size) => size.available)?.label ?? null;
    });
  }, [variant, sizesKey]);

  const selectSize = (label: string) => {
    if (!variant) return;
    const stock = variant.sizes.find((size) => size.label === label);
    if (stock?.available) setSelectedSize(label);
  };

  return {
    nestedEnabled: Boolean(variant?.nestedSizeEnabled),
    variant,
    sizes: variant?.sizes ?? [],
    selectedSize,
    selectedStock,
    selectSize,
  };
}

export function sizeAvailabilityLabel(
  stock: ProductSizeGuideVariantSize,
): string {
  if (!stock.available) return "Out of stock";
  if (stock.lowStock) {
    return `Only ${stock.quantity} left`;
  }
  return "In stock";
}

function VerificationBadge({ chart }: { chart: ProductSizeGuideChart }) {
  if (chart.verification === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
        <BadgeCheck className="h-3.5 w-3.5" />
        Verified source
      </span>
    );
  }
  if (chart.verification === "REJECTED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-700 dark:text-red-400">
        <ShieldAlert className="h-3.5 w-3.5" />
        Source rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:text-amber-300">
      <ShieldAlert className="h-3.5 w-3.5" />
      Unverified measurements
    </span>
  );
}

function MetaItem({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="truncate text-xs text-foreground/90">{value}</dd>
    </div>
  );
}

function ChartTableView({
  chart,
  selectedSize,
}: {
  chart: ProductSizeGuideChart;
  selectedSize?: string | null;
}) {
  const sortedFields = useMemo(
    () => [...chart.fields].sort((a, b) => a.sortOrder - b.sortOrder),
    [chart.fields],
  );
  const sortedRows = useMemo(
    () => [...chart.rows].sort((a, b) => a.sortOrder - b.sortOrder),
    [chart.rows],
  );

  if (sortedFields.length === 0 || sortedRows.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground">
        Measurement details are not available for this chart.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="max-h-[46vh] overflow-auto">
        <table className="w-full min-w-max border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-20 min-w-[90px] border-b border-r border-border bg-muted px-3 py-2.5 text-[11px] font-semibold text-foreground"
              >
                Size
              </th>
              {sortedFields.map((field) => (
                <th
                  key={field.key}
                  scope="col"
                  className="min-w-[112px] border-b border-border px-3 py-2.5 align-bottom font-semibold text-foreground"
                >
                  <span className="block whitespace-normal leading-snug">
                    {field.label || humanize(field.key)}
                  </span>
                  <span className="mt-0.5 block text-[10px] font-normal text-muted-foreground">
                    {[field.unit || chart.unit, humanize(field.basis)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => {
              const isSelected = Boolean(
                selectedSize && row.label === selectedSize,
              );
              return (
                <tr
                  key={row.label}
                  className={cn(
                    "border-b border-border/60 last:border-b-0",
                    isSelected ? "bg-primary/[0.07]" : "bg-card",
                  )}
                >
                  <th
                    scope="row"
                    className={cn(
                      "sticky left-0 z-[5] border-r border-border px-3 py-2.5 text-left font-semibold whitespace-nowrap",
                      isSelected ? "bg-primary/[0.07]" : "bg-card",
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {row.label}
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-primary" />
                      )}
                    </span>
                    {row.isFreeSize && (
                      <span className="mt-0.5 block text-[10px] font-normal text-muted-foreground">
                        Free size
                      </span>
                    )}
                  </th>
                  {sortedFields.map((field) => {
                    const value = row.values[field.key];
                    return (
                      <td
                        key={field.key}
                        className={cn(
                          "px-3 py-2.5 whitespace-nowrap tabular-nums",
                          value === undefined || value === ""
                            ? "text-muted-foreground/60"
                            : "text-foreground/90",
                        )}
                      >
                        {value === undefined || value === "" ? "—" : value}
                        {value !== undefined && value !== "" && field.unit
                          ? ` ${field.unit}`
                          : ""}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export interface SizeGuideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guide: ProductSizeGuide | null;
  loading: boolean;
  error: string | null;
  notFound?: boolean;
  onRetry?: () => void;
  activeVariantId?: string | null;
  selectedSize?: string | null;
  onSelectSize?: (size: string) => void;
}

export function SizeGuideDialog({
  open,
  onOpenChange,
  guide,
  loading,
  error,
  onRetry,
  activeVariantId,
  selectedSize = null,
  onSelectSize,
}: SizeGuideDialogProps) {
  const chart = guide?.chart ?? null;
  const activeVariant = useMemo(() => {
    if (!guide) return null;
    const candidate =
      guide.variants.find((variant) => variant.id === activeVariantId) ??
      (guide.variants.length === 1 ? guide.variants[0] : null);
    return candidate?.nestedSizeEnabled ? candidate : null;
  }, [guide, activeVariantId]);
  const hasNestedVariants = Boolean(
    guide?.variants.some((variant) => variant.nestedSizeEnabled),
  );

  const selectedStock = useMemo(() => {
    if (!activeVariant || !selectedSize) return null;
    return (
      activeVariant.sizes.find((size) => size.label === selectedSize) ?? null
    );
  }, [activeVariant, selectedSize]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto p-0 sm:max-w-3xl">
        <div className="border-b border-border px-5 pb-4 pt-5 sm:px-6">
          <DialogHeader>
            <div className="flex items-start gap-3 pr-7">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Ruler className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-lg font-bold tracking-tight">
                  Size Guide
                </DialogTitle>
                <DialogDescription className="mt-1 text-xs leading-relaxed">
                  {guide
                    ? `${guide.productTitle} · ${guide.brand}`
                    : "Find the right fit with product measurements and size availability."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {guide && chart && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <VerificationBadge chart={chart} />
              <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                {SOURCE_TYPE_LABELS[chart.sourceType] ??
                  humanize(chart.sourceType)}
              </span>
              {chart.brand && (
                <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  {chart.brand}
                </span>
              )}
              {chart.fit && (
                <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  {humanize(chart.fit)} fit
                </span>
              )}
            </div>
          )}
        </div>

        <div className="space-y-5 px-5 py-5 sm:px-6">
          {loading && !guide && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading measurements…
              </div>
              <div className="animate-pulse space-y-2">
                <div className="h-8 w-2/3 rounded-lg bg-muted" />
                <div className="h-36 w-full rounded-xl bg-muted" />
                <div className="h-4 w-1/2 rounded bg-muted" />
              </div>
            </div>
          )}

          {!loading && !guide && !error && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-10 text-center">
              <Ruler className="h-7 w-7 text-muted-foreground/60" />
              <p className="text-sm font-semibold text-foreground">
                No size guide available
              </p>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                This product does not have a size chart yet. Check the product
                description or contact the seller for measurements.
              </p>
            </div>
          )}

          {!loading && error && !guide && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-8 text-center">
              <AlertTriangle className="h-6 w-6 text-destructive" />
              <p className="text-sm font-semibold text-foreground">
                Could not load the size guide
              </p>
              <p className="text-xs text-muted-foreground">{error}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try again
                </button>
              )}
            </div>
          )}

          {guide && chart && (
            <>
              {chart.verification === "UNVERIFIED" && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2.5 text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    These measurements are not verified as official brand data.
                    {" "}
                    {chart.verificationNotes?.trim() ||
                      "Use them as a general reference and confirm with the seller when precise fitting matters."}
                  </span>
                </div>
              )}

              {chart.verification === "VERIFIED" && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-2.5 text-[11px] leading-relaxed text-emerald-900 dark:text-emerald-200">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    Source verified
                    {chart.verificationNotes?.trim()
                      ? `: ${chart.verificationNotes.trim()}`
                      : "."}
                  </span>
                </div>
              )}

              {hasNestedVariants && (
                <section className="rounded-xl border border-border bg-muted/20 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Select your size
                      </h3>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {activeVariant
                          ? `Availability for ${activeVariant.name}${activeVariant.variantValue ? ` (${activeVariant.variantValue})` : ""}. Stock is tracked separately for each size.`
                          : "Choose a product option above to check size-level stock."}
                      </p>
                    </div>
                    {selectedStock && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium",
                          selectedStock.available
                            ? selectedStock.lowStock
                              ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                              : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-red-500/10 text-red-700 dark:text-red-400",
                        )}
                      >
                        {selectedStock.label}:{" "}
                        {sizeAvailabilityLabel(selectedStock)}
                      </span>
                    )}
                  </div>

                  {activeVariant ? (
                    activeVariant.sizes.length > 0 ? (
                      <>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {activeVariant.sizes.map((size) => {
                            const selected = size.label === selectedSize;
                            return (
                              <button
                                key={size.label}
                                type="button"
                                disabled={!size.available || !onSelectSize}
                                onClick={() => onSelectSize?.(size.label)}
                                aria-pressed={selected}
                                title={`${size.label}: ${sizeAvailabilityLabel(size)}`}
                                className={cn(
                                  "min-w-[62px] cursor-pointer rounded-lg border px-3 py-2 text-left transition disabled:cursor-not-allowed",
                                  selected
                                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                    : size.available
                                      ? "border-border bg-card text-foreground hover:border-primary/50"
                                      : "border-border/60 bg-muted/40 text-muted-foreground/60",
                                )}
                              >
                                <span
                                  className={cn(
                                    "block text-xs font-semibold",
                                    !size.available && "line-through",
                                  )}
                                >
                                  {size.label}
                                </span>
                                <span
                                  className={cn(
                                    "mt-0.5 block text-[10px] font-normal",
                                    selected
                                      ? "text-primary-foreground/80"
                                      : !size.available
                                        ? "text-muted-foreground/70"
                                        : size.lowStock
                                          ? "text-amber-700 dark:text-amber-400"
                                          : "text-emerald-700 dark:text-emerald-500",
                                  )}
                                >
                                  {size.available
                                    ? size.lowStock
                                      ? `${size.quantity} left`
                                      : "Available"
                                    : "Out of stock"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {!activeVariant.sizes.some((size) => size.available) && (
                          <p className="mt-3 text-xs font-medium text-red-600 dark:text-red-400">
                            This option is currently out of stock in every size.
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="mt-3 text-xs text-muted-foreground">
                        No size-level stock information is available for this
                        option.
                      </p>
                    )
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">
                      Only sizes available for the selected product option are
                      shown. Select an option on the product page and reopen
                      this guide.
                    </p>
                  )}
                </section>
              )}

              <section className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {chart.name}
                    </h3>
                    {chart.description && (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                        {chart.description}
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    Version {chart.version}
                  </span>
                </div>

                <ChartTableView chart={chart} selectedSize={selectedSize} />

                <p className="text-[11px] text-muted-foreground">
                  All values in{" "}
                  <span className="font-medium text-foreground/80">
                    {chart.unit}
                  </span>
                  {chart.basis === "BODY"
                    ? " · measured on the body"
                    : chart.basis === "GARMENT"
                      ? " · measured on the garment"
                      : " · product dimensions"}
                  . Allow a small tolerance (±1–2 cm / ±0.5 in) for manual
                  measurement.
                </p>
              </section>

              {chart.notes && (
                <div className="rounded-xl border border-border bg-muted/20 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
                  <span className="font-semibold text-foreground/80">
                    Notes:{" "}
                  </span>
                  {chart.notes}
                </div>
              )}

              <section className="rounded-xl border border-border p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Chart details
                </h3>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                  <MetaItem
                    label="Category"
                    value={
                      guide.category?.name || humanize(chart.categorySlug ?? "")
                    }
                  />
                  <MetaItem
                    label="Template"
                    value={humanize(chart.templateKey)}
                  />
                  <MetaItem
                    label="Size system"
                    value={humanize(chart.sizeSystem)}
                  />
                  <MetaItem
                    label="Garment type"
                    value={chart.subtype ? humanize(chart.subtype) : null}
                  />
                  <MetaItem
                    label="Brand"
                    value={chart.brand || "General reference"}
                  />
                  <MetaItem label="Fit" value={humanize(chart.fit ?? "")} />
                  <MetaItem
                    label="Market"
                    value={chart.market || null}
                  />
                  <MetaItem
                    label="Measurement basis"
                    value={
                      BASIS_LABELS[chart.basis] ?? humanize(chart.basis)
                    }
                  />
                  <MetaItem
                    label="Source"
                    value={
                      chart.sourceLabel ||
                      SOURCE_TYPE_LABELS[chart.sourceType] ||
                      humanize(chart.sourceType)
                    }
                  />
                </dl>
                {chart.sourceUrl && (
                  <a
                    href={chart.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    View original source
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </section>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
