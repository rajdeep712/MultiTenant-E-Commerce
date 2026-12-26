"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import useSWR from "swr";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Library,
  Loader2,
  Plus,
  Ruler,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type {
  ProductSizeConfigChart,
  SizeChart,
  SizeChartCatalogMetadata,
  SizeChartContext,
} from "@/lib/dashboard-types";
import { api } from "@/lib/api";
import { dashboardStoreKey, fetchDashboard } from "@/lib/dashboard-cache";
import { useOptimisticMutation } from "@/lib/optimistic";
import {
  buildOptimisticSizeChart,
  sizeChartContextMatcher,
  sizeChartListMatcher,
  upsertSizeChartInContext,
  upsertSizeChartInList,
  type SizeChartListData,
} from "@/lib/size-chart-cache";
import { useDashboard } from "@/stores/dashboard-store";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  SizeChartBuilder,
  chartDraftToPayload,
  newChartDraft,
  validateChartDraft,
  type ChartDraft,
} from "./size-chart-builder";
import { SizeChartPreview } from "./size-chart-preview";

export interface ProductSizeConfigValue {
  useSizeChart: boolean;
  chartId: string;
  selectedSizes: string[];
  subtype: string;
}

export const isSizeVariantType = (
  variantType?: string | null,
): boolean => (variantType ?? "").trim().toLowerCase() === "size";

export const emptyProductSizeConfig: ProductSizeConfigValue = {
  useSizeChart: false,
  chartId: "",
  selectedSizes: [],
  subtype: "",
};

interface ProductSizeChartSectionProps {
  categoryId: string;
  categoryLabel?: string;
  brand: string;
  value: ProductSizeConfigValue;
  onChange: (patch: Partial<ProductSizeConfigValue>) => void;
  nestedSizeEnabled: boolean;
  onNestedSizeEnabledChange: (enabled: boolean) => void;
  variantType?: string;
  savedChart?: ProductSizeConfigChart | null;
}

const chartFromSnapshot = (snapshot: ProductSizeConfigChart): SizeChart => ({
  id: snapshot.chartId,
  storeId: null,
  isPlatform: snapshot.sourceType === "PLATFORM_STANDARD",
  isOwned: true,
  canManage: false,
  seedKey: null,
  name: snapshot.name,
  description: snapshot.description,
  categorySlug: snapshot.categorySlug,
  templateKey: snapshot.templateKey,
  sizeSystem: snapshot.sizeSystem,
  subtype: snapshot.subtype,
  brand: snapshot.brand,
  fit: snapshot.fit,
  market: snapshot.market,
  sourceType: snapshot.sourceType,
  sourceUrl: snapshot.sourceUrl,
  sourceLabel: snapshot.sourceLabel,
  verification: snapshot.verification,
  verificationNotes: snapshot.verificationNotes,
  verifiedAt: null,
  basis: snapshot.basis,
  unit: snapshot.unit,
  version: snapshot.version,
  status: "ACTIVE",
  notes: snapshot.notes,
  usedByProducts: 0,
  createdAt: "",
  updatedAt: "",
  fields: snapshot.fields.map((field) => ({
    ...field,
    fieldType: field.fieldType === "TEXT" ? "TEXT" : "NUMBER",
  })),
  rows: snapshot.rows,
});

const sourceTag = (isPlatform: boolean, brand: string | null, isOwned: boolean) => {
  if (brand) return "Brand specific";
  if (isOwned) return "Saved chart";
  if (isPlatform) return "Platform baseline";
  return "Reference";
};

interface ChartOption {
  value: string;
  label: string;
  description?: string;
  meta?: string;
}

function ChartSelect({
  value,
  options,
  onChange,
  disabled,
  placeholder,
  searchPlaceholder,
  emptyMessage,
}: {
  value: string;
  options: ChartOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder: string;
  searchPlaceholder: string;
  emptyMessage: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const selected = options.find((option) => option.value === value);
  const query = search.trim().toLowerCase();
  const filtered = query
    ? options.filter((option) =>
        [option.label, option.description, option.meta]
          .filter(Boolean)
          .some((text) => String(text).toLowerCase().includes(query)),
      )
    : options;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-label="Select size chart"
        onClick={() => !disabled && setOpen((current) => !current)}
        disabled={disabled}
        className={cn(
          "flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 text-left text-sm text-foreground outline-none transition hover:bg-muted/30 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-60",
          open && "border-accent ring-2 ring-accent/15",
        )}
      >
        <span
          className={cn("truncate", selected ? "text-foreground" : "text-muted-foreground")}
        >
          {selected?.label || placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 flex max-h-80 w-full flex-col overflow-hidden rounded-xl border border-border bg-popover shadow-xl shadow-black/5 dark:shadow-black/30">
          <div className="flex items-center gap-2 border-b border-border bg-muted/30 px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchPlaceholder}
              autoFocus
              className="w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                {emptyMessage}
              </p>
            ) : (
              filtered.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-start gap-1.5 px-3 py-2 text-left text-xs transition",
                    value === option.value
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  {value === option.value && (
                    <Check className="mt-0.5 h-3 w-3 shrink-0" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate">{option.label}</span>
                      {option.meta && (
                        <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
                          {option.meta}
                        </span>
                      )}
                    </span>
                    {option.description && (
                      <span className="mt-0.5 block line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                        {option.description}
                      </span>
                    )}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ProductSizeChartSection({
  categoryId,
  categoryLabel,
  brand,
  value,
  onChange,
  nestedSizeEnabled,
  onNestedSizeEnabledChange,
  variantType,
  savedChart = null,
}: ProductSizeChartSectionProps) {
  const activeStore = useDashboard((state) => state.activeStore);
  const debouncedBrand = useDebouncedValue(brand.trim(), 300);
  const debouncedSubtype = useDebouncedValue(value.subtype, 300);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createDraft, setCreateDraft] = useState<ChartDraft | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdChart, setCreatedChart] = useState<SizeChart | null>(null);
  const runOptimisticMutation = useOptimisticMutation();

  const contextParams = useMemo(
    () => ({
      categoryId,
      ...(debouncedBrand ? { brand: debouncedBrand } : {}),
      ...(debouncedSubtype ? { subtype: debouncedSubtype } : {}),
    }),
    [categoryId, debouncedBrand, debouncedSubtype],
  );
  const contextKey =
    activeStore && categoryId
      ? dashboardStoreKey(activeStore, "/dashboard/size-charts/context", contextParams)
      : null;
  const {
    data: contextData,
    error: contextQueryError,
    isLoading: contextIsLoading,
  } = useSWR<SizeChartContext>(contextKey, () =>
    fetchDashboard<SizeChartContext>("/dashboard/size-charts/context", {
      storeId: activeStore,
      params: contextParams,
    }),
  );
  const context =
    !categoryId || contextQueryError ? null : contextData ?? null;
  const loading = Boolean(contextKey) && contextIsLoading;
  const error = !categoryId
    ? null
    : contextQueryError
      ? "Could not load size charts for this category."
      : catalogError;

  const createCatalogKey =
    createOpen && activeStore
      ? dashboardStoreKey(activeStore, "/dashboard/size-charts/catalog")
      : null;
  const {
    data: createCatalogData,
    error: createCatalogQueryError,
    isLoading: createCatalogIsLoading,
  } = useSWR<SizeChartCatalogMetadata>(createCatalogKey, () =>
    fetchDashboard<SizeChartCatalogMetadata>("/dashboard/size-charts/catalog", {
      storeId: activeStore,
    }),
  );
  const createCatalog = createCatalogData ?? null;
  const createCatalogLoading =
    Boolean(createOpen && createCatalogKey) &&
    !createCatalogQueryError &&
    (createCatalogIsLoading || !createCatalog);

  useEffect(() => {
    if (!createOpen || createDraft || !createCatalog) return;
    setCreateDraft(
      newChartDraft(createCatalog, {
        categorySlug: context?.config?.categorySlug ?? "",
        brand,
      }),
    );
  }, [createOpen, createDraft, createCatalog, context?.config?.categorySlug, brand]);

  useEffect(() => {
    if (!createOpen || !createCatalogQueryError) return;
    setCreateOpen(false);
    setCreateDraft(null);
    setCatalogError("Could not load the size chart catalog.");
  }, [createOpen, createCatalogQueryError]);

  const openCreateChart = () => {
    setCreateOpen(true);
    setCreateError(null);
    setCatalogError(null);
    if (createCatalog) {
      setCreateDraft(
        newChartDraft(createCatalog, {
          categorySlug: context?.config?.categorySlug ?? "",
          brand,
        }),
      );
      return;
    }
    setCreateDraft(null);
  };

  const closeCreateChart = () => {
    if (creating) return;
    setCreateOpen(false);
    setCreateDraft(null);
    setCreateError(null);
  };

  const chartCachePatches = (optimisticChart: SizeChart) => [
    {
      match: sizeChartListMatcher(activeStore),
      optimisticData: (
        current: SizeChartListData | undefined,
        key: string,
      ) => upsertSizeChartInList(key, current, activeStore, optimisticChart),
      reconcile: (
        current: SizeChartListData | undefined,
        result: { chart: SizeChart },
        key: string,
      ) => upsertSizeChartInList(key, current, activeStore, result.chart),
    },
    {
      match: sizeChartContextMatcher(activeStore),
      optimisticData: (
        current: SizeChartContext | undefined,
        key: string,
      ) =>
        upsertSizeChartInContext(key, current, activeStore, optimisticChart),
      reconcile: (
        current: SizeChartContext | undefined,
        result: { chart: SizeChart },
        key: string,
      ) =>
        upsertSizeChartInContext(key, current, activeStore, result.chart),
    },
  ];

  const saveCreatedChart = async () => {
    if (!createDraft || creating || !activeStore) return;
    const draftToSave = createDraft;
    const validation = validateChartDraft(draftToSave, createCatalog);
    if (validation) {
      setCreateError(validation);
      return;
    }
    const payload = chartDraftToPayload(draftToSave);
    const optimisticChart = buildOptimisticSizeChart(payload, {
      storeId: activeStore,
    });
    const previous = {
      useSizeChart: value.useSizeChart,
      chartId: value.chartId,
      selectedSizes: [...value.selectedSizes],
      nestedSizeEnabled,
      createdChart,
    };
    setCreating(true);
    setCreateOpen(false);
    setCreateDraft(null);
    setCreateError(null);
    setCreatedChart(optimisticChart);
    onChange({
      useSizeChart: true,
      chartId: optimisticChart.id,
      selectedSizes: optimisticChart.rows.map((row) => row.label),
    });
    onNestedSizeEnabledChange(false);
    try {
      const result = await runOptimisticMutation<
        { chart: SizeChart },
        SizeChartListData
      >({
        request: async () => {
          const response = await api.post("/dashboard/size-charts", payload);
          return response.data.data as { chart: SizeChart };
        },
        patches: chartCachePatches(optimisticChart),
      });
      const created = result.chart;
      setCreatedChart(created);
      onChange({
        useSizeChart: true,
        chartId: created.id,
        selectedSizes: created.rows.map((row) => row.label),
      });
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? ((err.response?.data as { message?: string } | undefined)?.message ??
          "Could not save the size chart.")
        : "Could not save the size chart.";
      setCreatedChart(previous.createdChart);
      onChange({
        useSizeChart: previous.useSizeChart,
        chartId: previous.chartId,
        selectedSizes: previous.selectedSizes,
      });
      onNestedSizeEnabledChange(previous.nestedSizeEnabled);
      setCreateOpen(true);
      setCreateDraft(draftToSave);
      setCreateError(message);
    } finally {
      setCreating(false);
    }
  };

  const liveCharts = useMemo(() => context?.charts ?? [], [context?.charts]);
  const charts = useMemo(() => {
    const base =
      !savedChart ||
      savedChart.chartId !== value.chartId ||
      liveCharts.some((chart) => chart.id === savedChart.chartId)
        ? liveCharts
        : [chartFromSnapshot(savedChart), ...liveCharts];
    if (createdChart && !base.some((chart) => chart.id === createdChart.id)) {
      return [createdChart, ...base];
    }
    return base;
  }, [liveCharts, savedChart, value.chartId, createdChart]);
  const savedChartOnly = Boolean(
    value.chartId &&
      savedChart?.chartId === value.chartId &&
      !liveCharts.some((chart) => chart.id === value.chartId),
  );

  useEffect(() => {
    if (!context) return;
    if (value.chartId && !charts.some((chart) => chart.id === value.chartId)) {
      onChange({
        chartId: "",
        selectedSizes: [],
      });
      onNestedSizeEnabledChange(false);
    }
  }, [context, charts, value.chartId, onChange, onNestedSizeEnabledChange]);

  const selectedChart = useMemo(
    () => charts.find((chart) => chart.id === value.chartId) ?? null,
    [charts, value.chartId],
  );

  const nestedAllowed = Boolean(
    context?.supportsNestedSizes &&
      selectedChart &&
      selectedChart.basis !== "PRODUCT_DIMENSIONS",
  );
  const chartUnsupported = Boolean(context && !context.supported);
  const chartNotApplicable = isSizeVariantType(variantType);
  const chartToggleDisabled = chartNotApplicable || chartUnsupported;
  const nestedDisabled =
    !value.useSizeChart || value.selectedSizes.length === 0;

  const disableChart = () => {
    onChange({
      useSizeChart: false,
      chartId: "",
      selectedSizes: [],
    });
    onNestedSizeEnabledChange(false);
  };

  useEffect(() => {
    if (chartToggleDisabled && value.useSizeChart) {
      disableChart();
    }
  }, [chartToggleDisabled, value.useSizeChart]);

  const requestNestedSizeChange = (enabled: boolean) => {
    if (!enabled) {
      onNestedSizeEnabledChange(false);
      return;
    }
    if (nestedDisabled || !nestedAllowed) {
      onNestedSizeEnabledChange(false);
      return;
    }
    onNestedSizeEnabledChange(true);
  };

  const chartOptions = useMemo(
    () =>
      charts.map((chart) => ({
        value: chart.id,
        label: chart.name,
        description: [
          chart.brand || "General reference",
          chart.subtype || chart.sizeSystem.replaceAll("_", " "),
          chart.description || "",
        ]
          .filter(Boolean)
          .join(" · "),
        meta:
          chart.verification === "VERIFIED"
            ? `${sourceTag(chart.isPlatform, chart.brand, chart.isOwned)} · Verified`
            : sourceTag(chart.isPlatform, chart.brand, chart.isOwned),
      })),
    [charts],
  );

  const selectChart = (chartId: string) => {
    const chart = charts.find((entry) => entry.id === chartId);
    const nextNestedAllowed = Boolean(
      context?.supportsNestedSizes &&
        chart &&
        chart.basis !== "PRODUCT_DIMENSIONS",
    );
    onChange({
      chartId,
      selectedSizes: chart ? chart.rows.map((row) => row.label) : [],
    });
    if (nestedSizeEnabled && (!chart || !nextNestedAllowed)) {
      onNestedSizeEnabledChange(false);
    }
  };

  const toggleSize = (label: string) => {
    const next = value.selectedSizes.includes(label)
      ? value.selectedSizes.filter((entry) => entry !== label)
      : [...value.selectedSizes, label];
    const ordered = selectedChart
      ? selectedChart.rows
          .map((row) => row.label)
          .filter((entry) => next.includes(entry))
      : next;
    onChange({ selectedSizes: ordered });
    if (ordered.length === 0 && nestedSizeEnabled) {
      onNestedSizeEnabledChange(false);
    }
  };

  const allSelected = Boolean(
    selectedChart &&
      selectedChart.rows.length > 0 &&
      selectedChart.rows.every((row) => value.selectedSizes.includes(row.label)),
  );

  const toggleAllSizes = () => {
    if (!selectedChart) return;
    if (allSelected) {
      onChange({ selectedSizes: [] });
      if (nestedSizeEnabled) onNestedSizeEnabledChange(false);
    } else {
      onChange({
        selectedSizes: selectedChart.rows.map((row) => row.label),
      });
    }
  };

  if (!categoryId) {
    return (
      <Card className="border-border shadow-sm">
        <CardHeader className="border-b border-border/60 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Ruler className="h-4 w-4" />
            </div>
            <CardTitle className="text-sm font-semibold">Size Chart</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          <p className="text-xs text-muted-foreground">
            Select a category first. Compatible size guides appear once the
            category is chosen.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className="overflow-visible border-border shadow-sm"
      data-invalid={undefined}
    >
      <CardHeader className="border-b border-border/60 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Ruler className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold">Size Chart</CardTitle>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Optional guide for {categoryLabel || "this category"}. Charts
                appear only after category and brand are known.
              </p>
            </div>
          </div>
          <div
            className={cn(
              "flex items-center gap-2",
              chartToggleDisabled && "cursor-not-allowed",
            )}
            title={
              chartNotApplicable
                ? "Size charts cannot be used when the variant type is Size."
                : chartUnsupported
                  ? "Size charts are not available for this category."
                  : undefined
            }
          >
            <span className="text-[11px] font-medium text-muted-foreground">
              {value.useSizeChart ? "Use chart" : "No chart"}
            </span>
            <Switch
              checked={value.useSizeChart}
              disabled={chartToggleDisabled}
              onCheckedChange={(checked) => {
                if (chartToggleDisabled) return;
                if (checked) {
                  onChange({ useSizeChart: true });
                } else {
                  disableChart();
                }
              }}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4">
        {!brand.trim() && (
          <p className="rounded-xl bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
            Add a brand above to find brand-specific charts. Without a brand,
            only general reference charts are considered.
          </p>
        )}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading size guidance…
          </div>
        )}

        {error && !loading && (
          <div className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertTriangle className="h-3.5 w-3.5" />
            {error}
          </div>
        )}

        {context && !loading && !context.supported && (
          <p className="rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
            {context.recommendationNotice ||
              "Size charts are not available for this category."}
          </p>
        )}

        {context?.supported && !loading && (
          <>
            {context.category && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary" className="text-[10px]">
                  {context.category.parentName
                    ? `${context.category.parentName} › ${context.category.name}`
                    : context.category.name}
                </Badge>
                {context.config?.templateKey && (
                  <Badge variant="outline" className="text-[10px]">
                    {context.template?.label || context.config.templateKey}
                  </Badge>
                )}
                {context.sizeSystems.map((system) => (
                  <Badge
                    key={system.key}
                    variant="outline"
                    className={cn(
                      "text-[10px]",
                      selectedChart?.sizeSystem === system.key &&
                        "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {system.label}
                  </Badge>
                ))}
              </div>
            )}

            {context.requiresSubtype && (
              <div className="space-y-2">
                <p className="text-[11px] font-medium text-foreground">
                  Garment type
                </p>
                <div className="flex flex-wrap gap-2">
                  {context.subtypes.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      disabled={!value.useSizeChart}
                      onClick={() => {
                        onChange({
                          subtype: option.value,
                          chartId: "",
                          selectedSizes: [],
                        });
                        onNestedSizeEnabledChange(false);
                      }}
                      className={cn(
                        "cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
                        value.subtype === option.value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:bg-muted",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {value.useSizeChart && (
              <>
                {context.requiresSubtype && !value.subtype ? (
                  <p className="rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                    Choose the garment type to see its compatible charts.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium text-foreground">
                        Size chart
                      </p>
                      <button
                        type="button"
                        onClick={openCreateChart}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-[10px] font-medium text-foreground transition hover:bg-muted"
                      >
                        <Plus className="h-3 w-3" />
                        New chart
                      </button>
                    </div>
                    <ChartSelect
                      value={value.chartId}
                      onChange={selectChart}
                      options={chartOptions}
                      placeholder={
                        charts.length
                          ? "Select size chart"
                          : "No compatible charts found"
                      }
                      searchPlaceholder="Search charts by name, brand or system."
                      emptyMessage="No compatible size charts found."
                      disabled={charts.length === 0}
                    />
                    {savedChartOnly && (
                      <p className="rounded-xl bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
                        Showing the size chart saved on this product. Choose
                        another compatible chart to replace it.
                      </p>
                    )}
                    {context.recommendationNotice && (
                      <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{context.recommendationNotice}</span>
                      </div>
                    )}
                    {charts.length === 0 && (
                      <p className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Library className="h-3.5 w-3.5" />
                        No chart is available yet. You can create one under
                        Products → Size Charts and return here.
                      </p>
                    )}
                  </div>
                )}

                {selectedChart && (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-medium text-foreground">
                          Available sizes
                        </p>
                        <button
                          type="button"
                          onClick={toggleAllSizes}
                          className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
                        >
                          {allSelected ? "Deselect all" : "Select all"}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {selectedChart.rows.map((row) => {
                          const active = value.selectedSizes.includes(row.label);
                          return (
                            <button
                              key={row.label}
                              type="button"
                              onClick={() => toggleSize(row.label)}
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                                active
                                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                  : "border-border bg-card text-foreground hover:bg-muted",
                              )}
                            >
                              {active ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <span className="h-3 w-3 rounded-full border border-current opacity-40" />
                              )}
                              {row.label}
                            </button>
                          );
                        })}
                      </div>
                      {value.selectedSizes.length === 0 && (
                        <p className="text-[11px] text-destructive">
                          Select at least one available size.
                        </p>
                      )}
                    </div>

                    <div
                      className={cn(
                        "rounded-xl border p-3",
                        nestedAllowed && !nestedDisabled
                          ? "border-border bg-muted/20"
                          : "border-border/60 bg-muted/30 opacity-70",
                        nestedDisabled && "cursor-not-allowed",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                            <Sparkles className="h-3.5 w-3.5 text-primary" />
                            Size-level stock
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                            {nestedAllowed
                              ? "Track quantity and low-stock status for each selected size on this variant. Other variants can be configured separately."
                              : context.supportsNestedSizes
                                ? "Size-level stock is not available for a dimensions-only chart."
                                : "This category does not support size-level stock variations."}
                          </p>
                        </div>
                        <Switch
                          checked={nestedSizeEnabled && !nestedDisabled}
                          disabled={nestedDisabled || !nestedAllowed}
                          onCheckedChange={requestNestedSizeChange}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] font-medium text-foreground">
                        Preview
                      </p>
                      <SizeChartPreview
                        chart={selectedChart}
                        selectedSizes={value.selectedSizes}
                        compact
                      />
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </CardContent>

      <Dialog open={createOpen} onOpenChange={(open) => {
        if (!open) closeCreateChart();
      }}>
        <DialogContent className="max-h-[92vh] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-6xl">
          <DialogHeader>
            <DialogTitle>Create a size chart</DialogTitle>
            <DialogDescription>
              The chart is saved to your store and selected for this product as
              soon as you save it.
            </DialogDescription>
          </DialogHeader>
          {createError && (
            <div className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertTriangle className="h-3.5 w-3.5" />
              {createError}
            </div>
          )}
          {createCatalogLoading || !createDraft ? (
            <div className="flex items-center gap-2 py-8 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading the size chart catalog.
            </div>
          ) : (
            <SizeChartBuilder
              draft={createDraft}
              onChange={setCreateDraft}
              catalog={createCatalog}
              onCancel={closeCreateChart}
              onSave={saveCreatedChart}
              saving={creating}
              isEditing={false}
            />
          )}
          <DialogFooter>
            <button
              type="button"
              onClick={closeCreateChart}
              disabled={creating}
              className="inline-flex cursor-pointer items-center rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveCreatedChart}
              disabled={creating || !createDraft}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {creating ? "Saving..." : "Save chart"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
