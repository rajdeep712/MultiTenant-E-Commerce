import {
  dashboardStorePathMatcher,
  type DashboardParams,
} from "@/lib/dashboard-cache";
import type { SizeChart, SizeChartContext } from "@/lib/dashboard-types";

export interface SizeChartListData {
  charts: SizeChart[];
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface SizeChartWriteInput {
  name: string;
  description?: string | null;
  categorySlug?: string | null;
  templateKey: string;
  sizeSystem: string;
  subtype?: string | null;
  brand?: string | null;
  fit?: string | null;
  market?: string | null;
  basis?: string;
  unit?: string;
  notes?: string | null;
  status?: "ACTIVE" | "ARCHIVED";
  sourceLabel?: string | null;
  sourceUrl?: string | null;
  fields: Array<{
    key: string;
    label: string;
    unit?: string | null;
    basis?: string;
    fieldType?: "NUMBER" | "TEXT";
    required?: boolean;
    helpText?: string | null;
    sortOrder?: number;
  }>;
  rows: Array<{
    label: string;
    values: Record<string, string>;
    isFreeSize?: boolean;
    sortOrder?: number;
  }>;
}

interface SizeChartListQuery {
  scope: "all" | "mine" | "platform";
  search?: string;
  categorySlug?: string;
  status?: "ACTIVE" | "ARCHIVED";
  page: number;
  limit?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

const optionalString = (value: unknown) =>
  typeof value === "string" ? value : null;

export function sizeChartInputFromImport(
  value: unknown,
): SizeChartWriteInput | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.templateKey !== "string" ||
    !value.templateKey.trim() ||
    typeof value.sizeSystem !== "string" ||
    !value.sizeSystem.trim() ||
    !Array.isArray(value.fields) ||
    value.fields.length === 0 ||
    !Array.isArray(value.rows) ||
    value.rows.length === 0
  ) {
    return null;
  }

  const fields: SizeChartWriteInput["fields"] = [];
  for (const entry of value.fields) {
    if (
      !isRecord(entry) ||
      typeof entry.key !== "string" ||
      typeof entry.label !== "string"
    ) {
      return null;
    }
    fields.push({
      key: entry.key,
      label: entry.label,
      unit: optionalString(entry.unit),
      basis: optionalString(entry.basis) ?? undefined,
      fieldType: entry.fieldType === "TEXT" ? "TEXT" : "NUMBER",
      required: typeof entry.required === "boolean" ? entry.required : true,
      helpText: optionalString(entry.helpText),
      sortOrder:
        typeof entry.sortOrder === "number" ? entry.sortOrder : undefined,
    });
  }

  const rows: SizeChartWriteInput["rows"] = [];
  for (const entry of value.rows) {
    if (!isRecord(entry) || typeof entry.label !== "string") return null;
    const rawValues = isRecord(entry.values) ? entry.values : {};
    const values: Record<string, string> = {};
    for (const [key, raw] of Object.entries(rawValues)) {
      if (typeof raw === "string" || typeof raw === "number") {
        values[key] = String(raw);
      }
    }
    rows.push({
      label: entry.label,
      values,
      isFreeSize:
        typeof entry.isFreeSize === "boolean" ? entry.isFreeSize : false,
      sortOrder:
        typeof entry.sortOrder === "number" ? entry.sortOrder : undefined,
    });
  }

  return {
    name:
      typeof value.name === "string" && value.name.trim()
        ? value.name
        : "Imported size chart",
    description: optionalString(value.description),
    categorySlug: optionalString(value.categorySlug),
    templateKey: value.templateKey,
    sizeSystem: value.sizeSystem,
    subtype: optionalString(value.subtype),
    brand: optionalString(value.brand),
    fit: optionalString(value.fit),
    market: optionalString(value.market) ?? "IN",
    basis: optionalString(value.basis) ?? "BODY",
    unit: optionalString(value.unit) ?? "cm",
    notes: optionalString(value.notes),
    sourceLabel: optionalString(value.sourceLabel),
    sourceUrl: optionalString(value.sourceUrl),
    fields,
    rows,
  };
}

let temporarySequence = 0;

export function temporarySizeChartId() {
  temporarySequence += 1;
  return `optimistic-size-chart-${Date.now()}-${temporarySequence}`;
}

export function isTemporarySizeChartId(id: string) {
  return id.startsWith("optimistic-size-chart-");
}

export function sizeChartListParams(
  scope: "all" | "mine" | "platform",
  filters: {
    search?: string;
    categorySlug?: string;
    status?: "" | "ACTIVE" | "ARCHIVED";
    page?: number;
    limit?: number;
  } = {},
): DashboardParams {
  return {
    scope,
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.categorySlug ? { categorySlug: filters.categorySlug } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.page ? { page: filters.page } : {}),
    ...(filters.limit ? { limit: filters.limit } : {}),
  };
}

export function sizeChartListMatcher(storeId: string) {
  return dashboardStorePathMatcher(storeId, "/dashboard/size-charts");
}

function queryParams(key: string) {
  const queryIndex = key.indexOf("?");
  return new URLSearchParams(queryIndex === -1 ? "" : key.slice(queryIndex + 1));
}

function parseListQuery(key: string): SizeChartListQuery {
  const params = queryParams(key);
  const scopeValue = params.get("scope");
  const scope =
    scopeValue === "mine" || scopeValue === "platform"
      ? scopeValue
      : "all";
  const statusValue = params.get("status");
  const status =
    statusValue === "ACTIVE" || statusValue === "ARCHIVED"
      ? statusValue
      : undefined;
  const search = params.get("search")?.trim().toLowerCase();
  const categorySlug = params.get("categorySlug")?.trim().toLowerCase();
  const rawPage = Number(params.get("page"));
  const rawLimit = Number(params.get("limit"));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0 ? rawLimit : undefined;

  return {
    scope,
    page,
    ...(limit ? { limit } : {}),
    ...(search ? { search } : {}),
    ...(categorySlug ? { categorySlug } : {}),
    ...(status ? { status } : {}),
  };
}

function matchesListQuery(
  chart: SizeChart,
  query: SizeChartListQuery,
  storeId: string,
) {
  const inScope =
    query.scope === "mine"
      ? chart.storeId === storeId && !chart.isPlatform
      : query.scope === "platform"
        ? chart.isPlatform
        : (chart.storeId === storeId && !chart.isPlatform) ||
          (chart.isPlatform && chart.status === "ACTIVE");
  if (!inScope) return false;

  if (query.status) {
    if (chart.status !== query.status) return false;
  } else if (
    query.scope !== "mine" &&
    !(
      chart.status === "ACTIVE" ||
      (chart.storeId === storeId && !chart.isPlatform)
    )
  ) {
    return false;
  }

  if (query.categorySlug && chart.categorySlug !== query.categorySlug) {
    return false;
  }

  if (query.search) {
    const haystack = [
      chart.name,
      chart.brand ?? "",
      chart.description ?? "",
      chart.sourceLabel ?? "",
    ]
      .join("\n")
      .toLowerCase();
    if (!haystack.includes(query.search)) return false;
  }

  return true;
}

export function upsertSizeChartInList(
  key: string,
  current: SizeChartListData | undefined,
  storeId: string,
  chart: SizeChart,
): SizeChartListData {
  const query = parseListQuery(key);
  const base: SizeChartListData = current ?? {
    charts: [],
    total: 0,
    page: query.page,
    limit: query.limit ?? 15,
    totalPages: 0,
  };
  const limit = query.limit ?? base.limit ?? 15;
  const page = base.page ?? query.page;
  const exists = base.charts.some((entry) => entry.id === chart.id);
  const matches = matchesListQuery(chart, query, storeId);

  if (!matches) {
    if (!exists) return base;
    const charts = base.charts.filter((entry) => entry.id !== chart.id);
    const total = Math.max(0, base.total - 1);
    return {
      ...base,
      charts,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  if (!exists && page !== 1) return base;

  const charts = [
    chart,
    ...base.charts.filter((entry) => entry.id !== chart.id),
  ].slice(0, limit);
  const total = exists ? base.total : base.total + 1;
  return {
    ...base,
    charts,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export function removeSizeChartFromList(
  current: SizeChartListData | undefined,
  chartId: string,
): SizeChartListData {
  if (!current) return { charts: [], total: 0 };
  if (!current.charts.some((entry) => entry.id === chartId)) return current;
  const charts = current.charts.filter((entry) => entry.id !== chartId);
  const total = Math.max(0, current.total - 1);
  const limit = current.limit ?? 15;
  return {
    ...current,
    charts,
    total,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export function sizeChartContextMatcher(storeId: string) {
  return dashboardStorePathMatcher(storeId, "/dashboard/size-charts/context");
}

function matchesContextQuery(
  context: SizeChartContext,
  queryBrand: string,
  storeId: string,
  chart: SizeChart,
) {
  if (!context.supported || !context.config) return false;
  if (chart.status !== "ACTIVE" || chart.verification === "REJECTED") {
    return false;
  }
  if (chart.isPlatform) {
    if (chart.storeId !== null) return false;
  } else if (chart.storeId !== storeId) {
    return false;
  }

  const contextSlug = (
    context.config.categorySlug || context.category.slug
  )
    .trim()
    .toLowerCase();
  const chartSlug = chart.categorySlug?.trim().toLowerCase() || null;
  const belongsToCategory =
    chartSlug === contextSlug ||
    (!chart.isPlatform && chart.storeId === storeId && chartSlug === null);
  if (!belongsToCategory) return false;

  const chartSubtype = chart.subtype?.trim().toUpperCase() || null;
  const selectedSubtype = context.selectedSubtype?.trim().toUpperCase() || null;
  if (context.requiresSubtype) {
    if (!selectedSubtype) return false;
    if (chart.isPlatform) {
      if (chartSubtype !== selectedSubtype) return false;
    } else if (chartSubtype && chartSubtype !== selectedSubtype) {
      return false;
    }
  } else if (chartSubtype) {
    return false;
  }

  const chartBrand = chart.brand?.trim() ?? "";
  if (
    chartBrand &&
    (!queryBrand ||
      chartBrand.toLowerCase() !== queryBrand.trim().toLowerCase())
  ) {
    return false;
  }

  return true;
}

function deriveContext(
  current: SizeChartContext,
  charts: SizeChart[],
  queryBrand: string,
): SizeChartContext {
  const brandCharts = charts.filter((chart) => Boolean(chart.brand));
  const platformDefaultCharts = charts.filter(
    (chart) => !chart.brand && chart.isPlatform,
  );
  const savedCharts = charts.filter((chart) => chart.isOwned);
  const brandChartAvailable = Boolean(queryBrand) && brandCharts.length > 0;
  const showingGeneralBaseline =
    Boolean(queryBrand) &&
    !brandChartAvailable &&
    platformDefaultCharts.length > 0;
  let recommendationNotice: string | null = null;
  if (showingGeneralBaseline) {
    recommendationNotice = `No brand-specific chart for ${queryBrand} is available for this category yet. Showing general platform baseline guides—these are not ${queryBrand}-official measurements.`;
  } else if (
    brandCharts.length > 0 &&
    !brandCharts.some((chart) => chart.verification === "VERIFIED")
  ) {
    recommendationNotice = `Brand-specific charts for ${queryBrand} are available but unverified. Confirm the source before saving.`;
  } else if (brandCharts.length > 0) {
    recommendationNotice = `Showing brand-specific options for ${queryBrand}. Check the source details before saving to this product.`;
  }

  return {
    ...current,
    charts,
    brandCharts,
    platformDefaultCharts,
    savedCharts,
    brandChartAvailable,
    showingGeneralBaseline,
    recommendationNotice,
  };
}

export function upsertSizeChartInContext(
  key: string,
  current: SizeChartContext | undefined,
  storeId: string,
  chart: SizeChart,
): SizeChartContext | undefined {
  if (!current) return current;
  const queryBrand = queryParams(key).get("brand")?.trim() ?? "";
  const eligible = matchesContextQuery(current, queryBrand, storeId, chart);
  const exists = current.charts.some((entry) => entry.id === chart.id);
  if (!eligible && !exists) return current;
  const remaining = current.charts.filter((entry) => entry.id !== chart.id);
  return deriveContext(
    current,
    eligible ? [chart, ...remaining] : remaining,
    queryBrand,
  );
}

export function removeSizeChartFromContext(
  current: SizeChartContext | undefined,
  key: string,
  chartId: string,
): SizeChartContext | undefined {
  if (!current) return current;
  if (!current.charts.some((entry) => entry.id === chartId)) return current;
  const queryBrand = queryParams(key).get("brand")?.trim() ?? "";
  const charts = current.charts.filter((entry) => entry.id !== chartId);
  return deriveContext(current, charts, queryBrand);
}

function normalizeFields(
  input: SizeChartWriteInput,
  fallbackBasis: string,
) {
  return input.fields.map((field, index) => ({
    key: field.key.trim(),
    label: field.label.trim(),
    unit: field.unit?.trim() || null,
    basis: field.basis ?? fallbackBasis,
    fieldType: field.fieldType ?? "NUMBER",
    required: field.required ?? true,
    helpText: field.helpText?.trim() || null,
    sortOrder: field.sortOrder ?? index,
  }));
}

function normalizeRows(
  input: SizeChartWriteInput,
  fields: Array<{ key: string }>,
) {
  return input.rows.map((row, index) => {
    const values: Record<string, string> = {};
    for (const field of fields) {
      const raw = row.values[field.key];
      values[field.key] =
        raw === undefined || raw === null ? "" : String(raw).trim();
    }
    return {
      label: row.label.trim(),
      values,
      isFreeSize: row.isFreeSize ?? false,
      sortOrder: row.sortOrder ?? index,
    };
  });
}

export function buildOptimisticSizeChart(
  input: SizeChartWriteInput,
  options: {
    storeId: string;
    existing?: SizeChart;
    now?: string;
    id?: string;
  },
): SizeChart {
  const now = options.now ?? new Date().toISOString();
  const existing = options.existing;
  const basis = input.basis ?? "BODY";
  const fields = normalizeFields(input, basis);
  const rows = normalizeRows(input, fields);

  return {
    id: options.id ?? existing?.id ?? temporarySizeChartId(),
    storeId: options.storeId,
    isPlatform: false,
    isOwned: true,
    canManage: true,
    seedKey: existing?.seedKey ?? null,
    name: input.name.trim() || existing?.name || "Imported size chart",
    description: input.description?.trim() || null,
    categorySlug: input.categorySlug?.trim()
      ? input.categorySlug.trim().toLowerCase()
      : null,
    templateKey: input.templateKey.trim(),
    sizeSystem: input.sizeSystem.trim(),
    subtype: input.subtype?.trim() ? input.subtype.trim().toUpperCase() : null,
    brand: input.brand?.trim() || null,
    fit: input.fit?.trim().toUpperCase() || "REGULAR",
    market: input.market?.trim().toUpperCase() || "IN",
    sourceType: "CUSTOM",
    sourceUrl: input.sourceUrl?.trim() || null,
    sourceLabel: input.sourceLabel?.trim() || null,
    verification: "UNVERIFIED",
    verificationNotes: null,
    verifiedAt: null,
    basis,
    unit: input.unit?.trim() || "cm",
    version: existing ? existing.version + 1 : 1,
    status: input.status ?? "ACTIVE",
    notes: input.notes?.trim() || null,
    usedByProducts: existing?.usedByProducts ?? 0,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    fields,
    rows,
  };
}

export function buildOptimisticSizeChartCopy(
  source: SizeChart,
  options: { storeId: string; now?: string; id?: string },
): SizeChart {
  const now = options.now ?? new Date().toISOString();
  return {
    id: options.id ?? temporarySizeChartId(),
    storeId: options.storeId,
    isPlatform: false,
    isOwned: true,
    canManage: true,
    seedKey: null,
    name: `${source.name} (Copy)`.slice(0, 180),
    description: source.description,
    categorySlug: source.categorySlug,
    templateKey: source.templateKey,
    sizeSystem: source.sizeSystem,
    subtype: source.subtype,
    brand: source.brand,
    fit: source.fit,
    market: source.market,
    sourceType: "CUSTOM",
    sourceUrl: null,
    sourceLabel: source.sourceLabel
      ? `Copied from ${source.sourceLabel}`
      : null,
    verification: "UNVERIFIED",
    verificationNotes: null,
    verifiedAt: null,
    basis: source.basis,
    unit: source.unit,
    version: 1,
    status: "ACTIVE",
    notes: source.notes,
    usedByProducts: 0,
    createdAt: now,
    updatedAt: now,
    fields: source.fields.map((field) => ({
      key: field.key,
      label: field.label,
      unit: field.unit,
      basis: field.basis,
      fieldType: field.fieldType,
      required: field.required,
      helpText: field.helpText,
      sortOrder: field.sortOrder,
    })),
    rows: source.rows.map((row) => ({
      label: row.label,
      values: { ...row.values },
      isFreeSize: row.isFreeSize,
      sortOrder: row.sortOrder,
    })),
  };
}
