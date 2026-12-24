"use client";

import { ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { SizeChart } from "@/lib/dashboard-types";

const sourceLabels: Record<string, string> = {
  BRAND_OFFICIAL: "Brand official",
  PLATFORM_STANDARD: "Platform standard",
  PUBLIC_REFERENCE: "Public reference",
  ADMIN_IMPORTED: "Admin imported",
  DEVELOPMENT_EXAMPLE: "Reference template",
  CUSTOM: "Store chart",
};

export function SizeChartVerificationBadge({
  chart,
}: {
  chart: Pick<SizeChart, "verification" | "sourceType" | "isPlatform">;
}) {
  const verified = chart.verification === "VERIFIED";
  return (
    <Badge
      variant="secondary"
      className={cn(
        "gap-1 text-[10px] font-medium",
        verified
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-amber-500/10 text-amber-700 dark:text-amber-400",
      )}
    >
      {verified ? (
        <ShieldCheck className="h-3 w-3" />
      ) : (
        <ShieldAlert className="h-3 w-3" />
      )}
      {verified ? "Verified" : "Reference"}
      {chart.isPlatform ? " · Platform" : ""}
    </Badge>
  );
}

export function SizeChartMeta({
  chart,
  showVerification = true,
}: {
  chart: SizeChart;
  showVerification?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
      {showVerification && <SizeChartVerificationBadge chart={chart} />}
      <Badge variant="outline" className="text-[10px] font-normal">
        {sourceLabels[chart.sourceType] ?? chart.sourceType}
      </Badge>
      <Badge variant="outline" className="text-[10px] font-normal">
        {chart.basis === "BODY"
          ? "Body measurements"
          : chart.basis === "GARMENT"
            ? "Garment measurements"
            : "Product dimensions"}
      </Badge>
      <Badge variant="outline" className="text-[10px] font-normal">
        {chart.unit}
      </Badge>
      <Badge variant="outline" className="text-[10px] font-normal">
        Market {chart.market}
      </Badge>
      <Badge variant="outline" className="text-[10px] font-normal">
        v{chart.version}
      </Badge>
    </div>
  );
}

export function SizeChartTable({
  chart,
  selectedSizes,
  className,
}: {
  chart: Pick<SizeChart, "fields" | "rows" | "unit">;
  selectedSizes?: string[];
  className?: string;
}) {
  const visibleFields = [...chart.fields].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  const visibleRows = [...chart.rows]
    .filter((row) => !selectedSizes || selectedSizes.includes(row.label))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (visibleFields.length === 0 || visibleRows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
        No measurements have been added to this chart yet.
      </div>
    );
  }

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-xl border border-border bg-card",
        className,
      )}
    >
      <table className="w-full min-w-[520px] border-collapse text-left text-xs">
        <thead>
          <tr className="bg-muted/50">
            <th className="sticky left-0 z-10 border-b border-r border-border bg-muted/80 px-3 py-2.5 text-[11px] font-semibold text-foreground backdrop-blur">
              Size
            </th>
            {visibleFields.map((field) => (
              <th
                key={field.key}
                className="whitespace-nowrap border-b border-border px-3 py-2.5 text-[11px] font-semibold text-foreground"
              >
                {field.label}
                {field.unit ? (
                  <span className="ml-1 font-normal text-muted-foreground">
                    ({field.unit})
                  </span>
                ) : null}
                {!field.required ? (
                  <span className="ml-1 text-[9px] font-normal text-muted-foreground">
                    Optional
                  </span>
                ) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibleRows.map((row) => (
            <tr key={row.label} className="odd:bg-card even:bg-muted/20">
              <td className="sticky left-0 z-10 border-b border-r border-border bg-card px-3 py-2.5 font-semibold text-foreground">
                {row.label}
                {row.isFreeSize && (
                  <span className="ml-1 text-[9px] font-normal text-muted-foreground">
                    Free size
                  </span>
                )}
              </td>
              {visibleFields.map((field) => (
                <td
                  key={field.key}
                  className="whitespace-nowrap border-b border-border px-3 py-2.5 text-foreground/90"
                >
                  {row.values[field.key] || (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SizeChartPreview({
  chart,
  selectedSizes,
  compact = false,
}: {
  chart: SizeChart;
  selectedSizes?: string[];
  compact?: boolean;
}) {
  const rows = selectedSizes
    ? chart.rows.filter((row) => selectedSizes.includes(row.label))
    : chart.rows;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{chart.name}</p>
          {chart.brand && (
            <p className="text-[11px] text-muted-foreground">
              {chart.brand}
              {chart.fit ? ` · ${chart.fit} fit` : ""}
              {chart.subtype ? ` · ${chart.subtype}` : ""}
            </p>
          )}
        </div>
        <SizeChartMeta chart={chart} />
      </div>
      {chart.description && !compact && (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {chart.description}
        </p>
      )}
      <SizeChartTable
        chart={{ fields: chart.fields, rows, unit: chart.unit }}
        className={compact ? "max-h-56 overflow-y-auto" : undefined}
      />
      {(chart.sourceLabel || chart.sourceUrl) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
          {chart.sourceLabel && <span>Source: {chart.sourceLabel}</span>}
          {chart.sourceUrl && (
            <a
              href={chart.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex cursor-pointer items-center text-accent underline-offset-2 hover:underline"
            >
              View source
            </a>
          )}
        </div>
      )}
      {chart.verification !== "VERIFIED" && chart.verificationNotes && (
        <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-[10px] leading-relaxed text-amber-800 dark:text-amber-300">
          {chart.verificationNotes}
        </p>
      )}
    </div>
  );
}
