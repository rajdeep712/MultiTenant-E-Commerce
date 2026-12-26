"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import useSWR from "swr";
import {
  AlertTriangle,
  BookOpen,
  Copy,
  Download,
  Eye,
  FileJson,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Ruler,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationBar } from "@/components/seller/dashboard/pagination-bar";
import {
  SizeChartMeta,
  SizeChartPreview,
  SizeChartTable,
  SizeChartVerificationBadge,
} from "@/components/seller/dashboard/size-chart/size-chart-preview";
import {
  SizeChartBuilder,
  chartToDraft,
  newChartDraft,
  type ChartDraft,
} from "@/components/seller/dashboard/size-chart/size-chart-builder";
import { api } from "@/lib/api";
import { dashboardStoreKey, fetchDashboard } from "@/lib/dashboard-cache";
import { useOptimisticMutation } from "@/lib/optimistic";
import {
  buildOptimisticSizeChart,
  buildOptimisticSizeChartCopy,
  isTemporarySizeChartId,
  removeSizeChartFromContext,
  removeSizeChartFromList,
  sizeChartContextMatcher,
  sizeChartInputFromImport,
  sizeChartListMatcher,
  sizeChartListParams,
  upsertSizeChartInContext,
  upsertSizeChartInList,
  type SizeChartListData,
} from "@/lib/size-chart-cache";
import { cn } from "@/lib/utils";
import { useDashboard } from "@/stores/dashboard-store";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type {
  SizeChart,
  SizeChartCatalogMetadata,
  SizeChartContext,
} from "@/lib/dashboard-types";

const emptyCharts: SizeChart[] = [];

const inputClass =
  "h-9 w-full rounded-lg border border-border bg-background px-3 text-xs text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15";

const fieldKeyPattern = /^[a-zA-Z][a-zA-Z0-9_]*$/;

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
    const errors = error.response?.data?.errors as
      | Record<string, string>
      | undefined;
    if (errors) {
      const first = Object.values(errors)[0];
      if (first) return first;
    }
  }
  return fallback;
};

const validateDraft = (
  draft: ChartDraft,
  catalog: SizeChartCatalogMetadata | null,
): string | null => {
  if (!draft.name.trim()) return "Add a chart name.";
  if (!draft.templateKey) return "Select a chart template.";
  if (!draft.sizeSystem) return "Select a size system.";
  if (draft.fields.length === 0) {
    return "Add at least one measurement field.";
  }
  if (draft.rows.length === 0) {
    return "Add at least one size row.";
  }

  const keys = new Set<string>();
  for (const field of draft.fields) {
    const key = field.key.trim();
    if (!key) return "Every measurement field needs a key.";
    if (!fieldKeyPattern.test(key)) {
      return `Field key "${key}" must start with a letter and use only letters, numbers and underscores.`;
    }
    if (keys.has(key)) return `Field key "${key}" is used more than once.`;
    keys.add(key);
    if (!field.label.trim()) return "Every measurement field needs a label.";
  }

  const labels = new Set<string>();
  for (const row of draft.rows) {
    const label = row.label.trim();
    if (!label) return "Every size row needs a label.";
    if (labels.has(label.toLowerCase())) {
      return `Size label "${label}" is used more than once.`;
    }
    labels.add(label.toLowerCase());
    for (const field of draft.fields) {
      const value = (row.values[field.key] ?? "").trim();
      if (field.required && value === "") {
        return `Row "${label}": ${field.label || field.key} is required.`;
      }
      if (
        value !== "" &&
        field.fieldType === "NUMBER" &&
        !Number.isFinite(Number(value))
      ) {
        return `Row "${label}": ${field.label || field.key} must be a number.`;
      }
    }
  }

  const config = draft.categorySlug
    ? catalog?.categories.find(
        (entry) => entry.categorySlug === draft.categorySlug,
      )
    : undefined;
  if (config?.subtypeOptions.length && !draft.subtype.trim()) {
    return "Select a garment type for this category.";
  }

  if (draft.sourceUrl.trim()) {
    try {
      const url = new URL(draft.sourceUrl.trim());
      if (!["http:", "https:"].includes(url.protocol)) {
        return "Source URL must start with http or https.";
      }
    } catch {
      return "Enter a valid source URL.";
    }
  }

  return null;
};

const draftToPayload = (draft: ChartDraft) => {
  const fields = draft.fields.map((field, index) => ({
    key: field.key.trim(),
    label: field.label.trim(),
    unit: field.unit.trim() || null,
    basis: field.basis,
    fieldType: field.fieldType,
    required: field.required,
    helpText: field.helpText.trim() || null,
    sortOrder: index,
  }));

  const rows = draft.rows.map((row, index) => {
    const values: Record<string, string> = {};
    for (const field of draft.fields) {
      values[field.key.trim()] = (row.values[field.key] ?? "").trim();
    }
    return {
      label: row.label.trim(),
      values,
      isFreeSize: row.isFreeSize,
      sortOrder: index,
    };
  });

  return {
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    categorySlug: draft.categorySlug || null,
    templateKey: draft.templateKey,
    sizeSystem: draft.sizeSystem,
    subtype: draft.subtype.trim() ? draft.subtype.trim().toUpperCase() : null,
    brand: draft.brand.trim() || null,
    fit: draft.fit.trim().toUpperCase() || "REGULAR",
    market: draft.market.trim().toUpperCase() || "IN",
    basis: draft.basis,
    unit: draft.unit,
    notes: draft.notes.trim() || null,
    status: draft.status,
    sourceLabel: draft.sourceLabel.trim() || null,
    sourceUrl: draft.sourceUrl.trim() || null,
    fields,
    rows,
  };
};

const downloadJson = (filename: string, data: unknown) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function ChartCardSkeleton() {
  return (
    <Card className="border-border shadow-sm">
      <CardContent className="space-y-3 p-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-12 rounded-full" />
        </div>
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-20 rounded-lg" />
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>
      </CardContent>
    </Card>
  );
}

export function SizeChartsPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 300);
  const [scope, setScope] = useState<"all" | "mine" | "platform">("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "ACTIVE" | "ARCHIVED">(
    "",
  );
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  const [draft, setDraft] = useState<ChartDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<
    "duplicate" | "export" | null
  >(null);
  const [loadingChartId, setLoadingChartId] = useState<string | null>(null);
  const [preview, setPreview] = useState<SizeChart | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SizeChart | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const prefilled = useRef(false);

  const catalogKey = activeStore
    ? dashboardStoreKey(activeStore, "/dashboard/size-charts/catalog")
    : null;
  const {
    data: catalogData,
    error: catalogQueryError,
    isLoading: catalogIsLoading,
    mutate: mutateCatalog,
  } = useSWR<SizeChartCatalogMetadata>(catalogKey, () =>
    fetchDashboard<SizeChartCatalogMetadata>(
      "/dashboard/size-charts/catalog",
      { storeId: activeStore },
    ),
  );
  const catalog = catalogData ?? null;
  const catalogLoading = !catalogKey || catalogIsLoading;
  const catalogError = Boolean(catalogQueryError) && !catalog;

  const listParams = useMemo(
    () =>
      sizeChartListParams(scope, {
        search,
        categorySlug: categoryFilter,
        status: statusFilter,
        page,
        limit,
      }),
    [scope, search, categoryFilter, statusFilter, page, limit],
  );
  const listKey = activeStore
    ? dashboardStoreKey(activeStore, "/dashboard/size-charts", listParams)
    : null;
  const {
    data: listData,
    error: listQueryError,
    isLoading: listIsLoading,
    mutate: mutateList,
  } = useSWR<SizeChartListData>(listKey, () =>
    fetchDashboard<SizeChartListData>("/dashboard/size-charts", {
      storeId: activeStore,
      params: listParams,
    }),
  );
  const charts = listData?.charts ?? emptyCharts;
  const total = listData?.total ?? 0;
  const totalPages =
    listData?.totalPages ?? Math.max(1, Math.ceil(total / limit));
  const listLoading = Boolean(activeStore) && listIsLoading;
  const listError = Boolean(listQueryError) && !listData;

  useEffect(() => {
    setPage(1);
  }, [scope, search, categoryFilter, statusFilter]);

  useEffect(() => {
    if (!listData) return;
    const lastPage = Math.max(1, listData.totalPages ?? totalPages);
    if (page > lastPage) setPage(lastPage);
  }, [listData, page, totalPages]);

  const runOptimisticMutation = useOptimisticMutation();

  const chartCachePatches = (optimisticChart: SizeChart | null) => [
    {
      match: sizeChartListMatcher(activeStore),
      optimisticData: (
        current: SizeChartListData | undefined,
        key: string,
      ) =>
        optimisticChart
          ? upsertSizeChartInList(
              key,
              current,
              activeStore,
              optimisticChart,
            )
          : current ?? { charts: [], total: 0 },
      reconcile: (
        current: SizeChartListData | undefined,
        result: { chart: SizeChart },
        key: string,
      ) =>
        upsertSizeChartInList(
          key,
          current,
          activeStore,
          result.chart,
        ),
    },
    {
      match: sizeChartContextMatcher(activeStore),
      optimisticData: (
        current: SizeChartContext | undefined,
        key: string,
      ) =>
        optimisticChart
          ? upsertSizeChartInContext(
              key,
              current,
              activeStore,
              optimisticChart,
            )
          : current,
      reconcile: (
        current: SizeChartContext | undefined,
        result: { chart: SizeChart },
        key: string,
      ) =>
        upsertSizeChartInContext(
          key,
          current,
          activeStore,
          result.chart,
        ),
    },
  ];

  useEffect(() => {
    if (!catalog || prefilled.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("create") !== "1") return;
    prefilled.current = true;
    setEditingId(null);
    setDraft(
      newChartDraft(catalog, {
        categorySlug: params.get("categorySlug") ?? "",
        brand: params.get("brand") ?? "",
      }),
    );
  }, [catalog]);

  const categoryLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const category of catalog?.categories ?? []) {
      labels.set(category.categorySlug, category.displayName);
    }
    return labels;
  }, [catalog]);

  const templateLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const template of catalog?.templates ?? []) {
      labels.set(template.key, template.label);
    }
    return labels;
  }, [catalog]);

  const systemLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const system of catalog?.sizeSystems ?? []) {
      labels.set(system.key, system.label);
    }
    return labels;
  }, [catalog]);

  const filtersActive = Boolean(
    searchInput || categoryFilter || statusFilter || scope !== "all",
  );

  const resetFilters = () => {
    setSearchInput("");
    setCategoryFilter("");
    setStatusFilter("");
    setScope("all");
  };

  const openCreate = () => {
    if (!catalog) {
      toast.error(
        catalogError
          ? "The size chart catalog could not be loaded. Retry first."
          : "The size chart catalog is still loading.",
      );
      return;
    }
    setEditingId(null);
    setDraft(newChartDraft(catalog));
  };

  const openEdit = (chart: SizeChart) => {
    if (isTemporarySizeChartId(chart.id)) return;
    if (!chart.canManage) {
      toast.info(
        "Platform charts are read-only. Duplicate this chart to customise it for your store.",
      );
      return;
    }
    setEditingId(chart.id);
    setDraft(chartToDraft(chart));
  };

  const loadFullChart = async (chart: SizeChart) => {
    if (isTemporarySizeChartId(chart.id)) return chart;
    const response = await api.get(`/dashboard/size-charts/${chart.id}`);
    return response.data.data.chart as SizeChart;
  };

  const handlePreview = async (chart: SizeChart) => {
    if (loadingChartId) return;
    if (isTemporarySizeChartId(chart.id)) {
      setPreview(chart);
      return;
    }
    setLoadingChartId(chart.id);
    try {
      setPreview(await loadFullChart(chart));
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not load the size chart preview."),
      );
    } finally {
      setLoadingChartId(null);
    }
  };

  const handleEditFromList = async (chart: SizeChart) => {
    if (loadingChartId || isTemporarySizeChartId(chart.id)) return;
    if (!chart.canManage) {
      openEdit(chart);
      return;
    }
    setLoadingChartId(chart.id);
    try {
      openEdit(await loadFullChart(chart));
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not load the size chart for editing."),
      );
    } finally {
      setLoadingChartId(null);
    }
  };

  const handleSave = async () => {
    if (!draft || saving || !activeStore) return;
    const validation = validateDraft(draft, catalog);
    if (validation) {
      toast.error(validation);
      return;
    }

    const draftToSave = draft;
    const editing = editingId;
    const payload = draftToPayload(draftToSave);
    const existingChart = editing
      ? charts.find((chart) => chart.id === editing)
      : undefined;
    const optimisticChart = buildOptimisticSizeChart(payload, {
      storeId: activeStore,
      existing: existingChart,
    });

    setSaving(true);
    setDraft(null);
    setEditingId(null);
    try {
      const result = await runOptimisticMutation<
        { chart: SizeChart; snapshotProtectedProducts?: number },
        SizeChartListData
      >({
        request: async () => {
          const response = editing
            ? await api.patch(
                `/dashboard/size-charts/${editing}`,
                payload,
              )
            : await api.post("/dashboard/size-charts", payload);
          return response.data.data as {
            chart: SizeChart;
            snapshotProtectedProducts?: number;
          };
        },
        patches: chartCachePatches(optimisticChart),
      });

      if (editing) {
        const protectedCount = result.snapshotProtectedProducts ?? 0;
        toast.success(
          protectedCount > 0
            ? `New chart version saved. ${protectedCount} product${protectedCount === 1 ? "" : "s"} keep their existing snapshot until updated.`
            : "New chart version saved.",
        );
      } else {
        toast.success("Size chart saved to your library.");
      }
    } catch (error) {
      setDraft((current) => current ?? draftToSave);
      setEditingId((current) => current ?? editing);
      toast.error(
        getErrorMessage(error, "Could not save the size chart. Try again."),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (chart: SizeChart) => {
    if (busyId || !activeStore || isTemporarySizeChartId(chart.id)) return;
    const optimisticCopy = buildOptimisticSizeChartCopy(chart, {
      storeId: activeStore,
    });
    setBusyId(chart.id);
    setBusyAction("duplicate");
    try {
      const result = await runOptimisticMutation<
        { chart: SizeChart },
        SizeChartListData
      >({
        request: async () => {
          const response = await api.post(
            `/dashboard/size-charts/${chart.id}/duplicate`,
          );
          return response.data.data as { chart: SizeChart };
        },
        patches: chartCachePatches(optimisticCopy),
      });
      const copy = result.chart;
      toast.success("Copy created. You can edit it now.");
      setPreview(null);
      setEditingId(copy.id);
      setDraft(chartToDraft(copy));
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not duplicate the size chart."),
      );
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  };

  const handleExport = async (chart: SizeChart) => {
    if (busyId || isTemporarySizeChartId(chart.id)) return;
    setBusyId(chart.id);
    setBusyAction("export");
    try {
      const response = await api.get(
        `/dashboard/size-charts/${chart.id}/export`,
      );
      const filename = `${chart.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "size-chart"}.json`;
      downloadJson(filename, response.data.data);
      toast.success("Size chart JSON export downloaded.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not export the size chart."));
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  };

  const handleDelete = async () => {
    if (
      !deleteTarget ||
      deleting ||
      !activeStore ||
      isTemporarySizeChartId(deleteTarget.id)
    ) {
      return;
    }
    const target = deleteTarget;
    const patches = [
      {
        match: sizeChartListMatcher(activeStore),
        optimisticData: (
          current: SizeChartListData | undefined,
          _key: string,
        ) => removeSizeChartFromList(current, target.id),
        reconcile: (
          current: SizeChartListData | undefined,
          result: { id: string },
          _key: string,
        ) => removeSizeChartFromList(current, result.id),
      },
      {
        match: sizeChartContextMatcher(activeStore),
        optimisticData: (
          current: SizeChartContext | undefined,
          key: string,
        ) => removeSizeChartFromContext(current, key, target.id),
        reconcile: (
          current: SizeChartContext | undefined,
          result: { id: string },
          key: string,
        ) => removeSizeChartFromContext(current, key, result.id),
      },
    ];

    setDeleting(true);
    setDeleteTarget(null);
    if (preview?.id === target.id) setPreview(null);
    try {
      await runOptimisticMutation<{ id: string }, SizeChartListData>({
        request: async () => {
          const response = await api.delete(
            `/dashboard/size-charts/${target.id}`,
          );
          return response.data.data as { id: string };
        },
        patches,
      });
      toast.success("Size chart deleted.");
    } catch (error) {
      setDeleteTarget(target);
      toast.error(
        getErrorMessage(error, "Could not delete the size chart."),
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      setImportText(text);
      toast.success(`${file.name} loaded. Review the JSON and import it.`);
    } catch {
      toast.error("Could not read that file.");
    }
  };

  const handleImport = async () => {
    if (!importText.trim()) {
      toast.error("Paste chart JSON or choose a JSON file first.");
      return;
    }
    if (!activeStore) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(importText);
    } catch {
      toast.error("That is not valid JSON. Check the file or pasted text.");
      return;
    }

    const input = sizeChartInputFromImport(parsed);
    const optimisticChart = input
      ? buildOptimisticSizeChart(input, { storeId: activeStore })
      : null;
    const originalText = importText;

    setImporting(true);
    setImportOpen(false);
    setImportText("");
    try {
      await runOptimisticMutation<{ chart: SizeChart }, SizeChartListData>({
        request: async () => {
          const response = await api.post(
            "/dashboard/size-charts/import",
            parsed,
          );
          return response.data.data as { chart: SizeChart };
        },
        patches: chartCachePatches(optimisticChart),
      });
      toast.success("Size chart imported to your library.");
    } catch (error) {
      setImportOpen(true);
      setImportText(originalText);
      toast.error(
        getErrorMessage(error, "Could not import the size chart JSON."),
      );
    } finally {
      setImporting(false);
    }
  };

  if (draft) {
    return (
      <SizeChartBuilder
        draft={draft}
        onChange={setDraft}
        catalog={catalog}
        onCancel={() => {
          setDraft(null);
          setEditingId(null);
        }}
        onSave={handleSave}
        saving={saving}
        isEditing={Boolean(editingId)}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Ruler className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Size Charts</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {listLoading && charts.length === 0
              ? "Loading size charts..."
              : `${total} chart${total === 1 ? "" : "s"} available for this store`}
            {listLoading && charts.length > 0 && (
              <Loader2 className="ml-2 inline h-3 w-3 animate-spin align-middle" />
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:bg-muted"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={openCreate}
            disabled={catalogLoading}
            aria-busy={catalogLoading}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {catalogLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            {catalogLoading ? "Loading..." : "New size chart"}
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Platform reference charts provide standard measurement templates.
          Create or import your own charts to match your brand&apos;s sizing and
          keep your listings consistent.
        </span>
      </div>

      {catalogError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Could not load chart templates and categories.
          </span>
          <button
            type="button"
            onClick={() => void mutateCatalog()}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-destructive/30 bg-card px-2.5 py-1.5 text-[11px] font-medium text-destructive transition hover:bg-destructive/10"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}

      <Card className="border-border shadow-sm">
        <CardContent className="flex flex-col gap-3 p-3.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search charts by name, brand or source..."
              className={cn(inputClass, "pl-9")}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-3 lg:w-auto lg:grid-cols-3">
            <select
              value={scope}
              onChange={(event) =>
                setScope(event.target.value as "all" | "mine" | "platform")
              }
              aria-label="Chart scope"
              className={cn(inputClass, "cursor-pointer sm:min-w-[145px]")}
            >
              <option value="all">All charts</option>
              <option value="mine">My charts</option>
              <option value="platform">Platform baselines</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
              className={cn(inputClass, "cursor-pointer sm:min-w-[190px]")}
            >
              <option value="">All categories</option>
              {(catalog?.categories ?? []).map((category) => (
                <option
                  key={category.categorySlug}
                  value={category.categorySlug}
                >
                  {category.displayName}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as "" | "ACTIVE" | "ARCHIVED",
                )
              }
              aria-label="Filter by status"
              className={cn(inputClass, "cursor-pointer sm:min-w-[125px]")}
            >
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
          {filtersActive && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center gap-1 self-start text-[11px] font-medium text-primary hover:underline lg:self-center"
            >
              Clear filters
            </button>
          )}
        </CardContent>
      </Card>

      {listError && charts.length === 0 ? (
        <Card className="border-border shadow-sm">
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
            <AlertTriangle className="h-6 w-6 text-destructive" />
            <p className="text-sm font-medium text-foreground">
              Could not load size charts
            </p>
            <p className="text-xs text-muted-foreground">
              Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => void mutateList()}
              className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium transition hover:bg-muted"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </button>
          </CardContent>
        </Card>
      ) : listLoading && charts.length === 0 ? (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <ChartCardSkeleton key={index} />
          ))}
        </div>
      ) : charts.length === 0 ? (
        <Card className="border-border shadow-sm">
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
            <BookOpen className="h-6 w-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              {filtersActive ? "No matching size charts" : "No size charts yet"}
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              {filtersActive
                ? "Try a different search, category or scope. Filters only show charts active in this store."
                : "Create a reusable chart for your products or import an exported JSON chart."}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              {filtersActive ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium transition hover:bg-muted"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreate}
                  disabled={catalogLoading}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create size chart
                </button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="relative" aria-busy={listLoading}>
          {listLoading && (
            <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-medium text-muted-foreground shadow-sm">
                <Loader2 className="h-3 w-3 animate-spin" />
                Refreshing charts...
              </span>
            </div>
          )}
        <div
          className={cn(
            "grid gap-4 lg:grid-cols-2 2xl:grid-cols-3",
            listLoading && "pointer-events-none opacity-60",
          )}
        >
          {charts.map((chart) => {
            const rowsPreview = [...chart.rows]
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .slice(0, 4);
            const totalRows = chart.rowsTotal ?? chart.rows.length;
            const pending = isTemporarySizeChartId(chart.id);
            return (
              <Card
                key={chart.id}
                className="flex min-w-0 flex-col overflow-hidden border-border shadow-sm"
              >
                <div className="border-b border-border/60 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-foreground">
                        {chart.name}
                      </h3>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        {[
                          chart.brand || "General reference",
                          categoryLabels.get(chart.categorySlug ?? "") ??
                            (chart.categorySlug
                              ? chart.categorySlug
                              : "No category"),
                        ].join(" · ")}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1">
                      {chart.isOwned && (
                        <Badge
                          variant="secondary"
                          className="bg-primary/10 text-[9px] font-medium text-primary"
                        >
                          My chart
                        </Badge>
                      )}
                      {chart.isPlatform && (
                        <Badge
                          variant="secondary"
                          className="bg-muted text-[9px] font-medium text-muted-foreground"
                        >
                          Platform
                        </Badge>
                      )}
                      {chart.status === "ARCHIVED" && (
                        <Badge
                          variant="secondary"
                          className="bg-amber-500/10 text-[9px] font-medium text-amber-700 dark:text-amber-400"
                        >
                          Archived
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="mt-2">
                    <SizeChartMeta chart={chart} />
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 p-4">
                  {chart.description && (
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                      {chart.description}
                    </p>
                  )}
                  <SizeChartTable
                    chart={{
                      fields: chart.fields,
                      rows: rowsPreview,
                      unit: chart.unit,
                    }}
                    className="max-h-44 overflow-y-auto"
                  />
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                    <span>
                      {totalRows} size{totalRows === 1 ? "" : "s"}
                    </span>
                    <span>
                      {templateLabels.get(chart.templateKey) ??
                        chart.templateKey.replaceAll("_", " ")}
                    </span>
                    {systemLabels.get(chart.sizeSystem) && (
                      <span>{systemLabels.get(chart.sizeSystem)}</span>
                    )}
                    {totalRows > 4 && (
                      <span>Showing 4 of {totalRows} rows</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-3 py-2">
                  <div className="text-[10px] text-muted-foreground">
                    v{chart.version} · Updated {formatDate(chart.updatedAt)}
                    {chart.usedByProducts > 0
                      ? ` · Used by ${chart.usedByProducts} product${chart.usedByProducts === 1 ? "" : "s"}`
                      : " · Not used yet"}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1 border-t border-border/60 p-2.5">
                  <button
                    type="button"
                    onClick={() => void handlePreview(chart)}
                    disabled={loadingChartId !== null}
                    aria-busy={loadingChartId === chart.id}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loadingChartId === chart.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                    View
                  </button>
                  {chart.canManage && (
                    <button
                      type="button"
                      onClick={() => void handleEditFromList(chart)}
                      disabled={pending || loadingChartId !== null}
                      aria-busy={loadingChartId === chart.id}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loadingChartId === chart.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Pencil className="h-3.5 w-3.5" />
                      )}
                      Edit
                    </button>
                  )}
                    <button
                      type="button"
                      onClick={() => handleDuplicate(chart)}
                      disabled={busyId !== null || pending}
                      aria-busy={
                      busyId === chart.id && busyAction === "duplicate"
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busyId === chart.id && busyAction === "duplicate" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {chart.canManage ? "Duplicate" : "Customise"}
                  </button>
                    <button
                      type="button"
                      onClick={() => handleExport(chart)}
                      disabled={busyId !== null || pending}
                      aria-busy={busyId === chart.id && busyAction === "export"}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busyId === chart.id && busyAction === "export" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    Export
                  </button>
                  {chart.canManage && !chart.isPlatform && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(chart)}
                      disabled={busyId !== null || pending}
                      className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-destructive transition hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
        {listData && listData.total > 0 && (
          <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
            <PaginationBar
              label="size charts"
              page={listData.page ?? page}
              limit={listData.limit ?? limit}
              total={listData.total}
              totalPages={listData.totalPages ?? totalPages}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </div>
        )}
        </div>
      )}

      <Dialog
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-3xl">
          {preview && (
            <>
              <DialogHeader>
                <DialogTitle className="pr-8 text-base font-bold">
                  {preview.name}
                </DialogTitle>
                <DialogDescription>
                  {preview.isPlatform
                    ? "Platform reference chart. Read-only; duplicate it to make your own copy."
                    : preview.canManage
                      ? "Chart saved in your store, ready to use on your products."
                      : "Reference chart available to your store."}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <SizeChartPreview chart={preview} />
                <div className="grid gap-2 rounded-xl border border-border bg-muted/20 p-3 text-[11px] text-muted-foreground sm:grid-cols-2">
                  <p>
                    Category:{" "}
                    <span className="font-medium text-foreground">
                      {categoryLabels.get(preview.categorySlug ?? "") ??
                        preview.categorySlug ??
                        "General"}
                    </span>
                  </p>
                  <p>
                    Template:{" "}
                    <span className="font-medium text-foreground">
                      {templateLabels.get(preview.templateKey) ??
                        preview.templateKey}
                    </span>
                  </p>
                  <p>
                    Size system:{" "}
                    <span className="font-medium text-foreground">
                      {systemLabels.get(preview.sizeSystem) ??
                        preview.sizeSystem}
                    </span>
                  </p>
                  <p>
                    Fit / subtype:{" "}
                    <span className="font-medium text-foreground">
                      {[preview.fit, preview.subtype]
                        .filter(Boolean)
                        .join(" · ") || "Not specified"}
                    </span>
                  </p>
                  <p>
                    Used by:{" "}
                    <span className="font-medium text-foreground">
                      {preview.usedByProducts} product
                      {preview.usedByProducts === 1 ? "" : "s"}
                    </span>
                  </p>
                  <p>
                    Updated:{" "}
                    <span className="font-medium text-foreground">
                      {formatDate(preview.updatedAt)}
                    </span>
                  </p>
                </div>
                {preview.status === "ARCHIVED" && (
                  <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
                    This chart is archived. Products already using a saved
                    snapshot keep working, but new products should not select
                    it.
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    className="cursor-pointer rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium transition hover:bg-muted"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport(preview)}
                    disabled={
                      busyId === preview.id ||
                      isTemporarySizeChartId(preview.id)
                    }
                    aria-busy={busyId === preview.id && busyAction === "export"}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busyId === preview.id && busyAction === "export" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(preview)}
                    disabled={
                      busyId === preview.id ||
                      isTemporarySizeChartId(preview.id)
                    }
                    aria-busy={
                      busyId === preview.id && busyAction === "duplicate"
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busyId === preview.id && busyAction === "duplicate" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {preview.canManage ? "Duplicate" : "Customise copy"}
                  </button>
                  {preview.canManage &&
                    !isTemporarySizeChartId(preview.id) && (
                    <button
                      type="button"
                      onClick={() => {
                        const chart = preview;
                        setPreview(null);
                        openEdit(chart);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit chart
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={importOpen}
        onOpenChange={(open) => {
          if (!importing) setImportOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <FileJson className="h-4 w-4 text-primary" />
              Import size chart JSON
            </DialogTitle>
            <DialogDescription>
              Paste an exported chart JSON file or choose a .json file. The
              chart is saved privately to your store.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-muted/20 px-3 py-2.5">
              <span className="text-xs text-muted-foreground">
                Choose a JSON file from your device
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-medium text-foreground">
                <Upload className="h-3.5 w-3.5" />
                Browse
              </span>
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(event) => {
                  void handleImportFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            <textarea
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              rows={12}
              spellCheck={false}
              placeholder="Paste size chart JSON here..."
              className="w-full rounded-xl border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Imported files must include a template key, size system,
              measurement fields and size rows. Category must be one that
              supports size charts.
            </p>
          </div>
          <DialogFooter>
            <button
              type="button"
              disabled={importing}
              onClick={() => {
                setImportOpen(false);
                setImportText("");
              }}
              className="cursor-pointer rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium transition hover:bg-muted disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={importing}
              onClick={handleImport}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
            >
              {importing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileJson className="h-3.5 w-3.5" />
              )}
              {importing ? "Importing..." : "Import chart"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <Trash2 className="h-4 w-4 text-destructive" />
              Delete size chart?
            </DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `"${deleteTarget.name}" will be removed from your library. Products that already saved a snapshot keep their measurements, but this chart can no longer be selected.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="cursor-pointer rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium transition hover:bg-muted disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-destructive px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {deleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              {deleting ? "Deleting..." : "Delete chart"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
