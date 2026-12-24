"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  GripVertical,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  SizeChart,
  SizeChartCatalogMetadata,
  SizeChartField,
  SizeChartTemplate,
} from "@/lib/dashboard-types";
import { SizeChartTable } from "./size-chart-preview";

export interface ChartDraftField {
  id: string;
  key: string;
  label: string;
  unit: string;
  basis: string;
  fieldType: "NUMBER" | "TEXT";
  required: boolean;
  helpText: string;
}

export interface ChartDraftRow {
  id: string;
  label: string;
  values: Record<string, string>;
  isFreeSize: boolean;
}

export interface ChartDraft {
  id?: string;
  name: string;
  description: string;
  categorySlug: string;
  templateKey: string;
  sizeSystem: string;
  subtype: string;
  brand: string;
  fit: string;
  market: string;
  basis: string;
  unit: string;
  notes: string;
  status: "ACTIVE" | "ARCHIVED";
  sourceLabel: string;
  sourceUrl: string;
  fields: ChartDraftField[];
  rows: ChartDraftRow[];
}

const uid = () => Math.random().toString(36).slice(2, 10);

const bases = [
  { value: "BODY", label: "Body measurements" },
  { value: "GARMENT", label: "Garment measurements" },
  { value: "PRODUCT_DIMENSIONS", label: "Product dimensions" },
];

const fits = ["REGULAR", "SLIM", "RELAXED", "OVERSIZED"];
const markets = ["IN", "US", "UK", "EU", "GLOBAL"];

const inputClass =
  "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/15";

const miniInputClass =
  "h-8 w-full min-w-0 rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15";

const templateToFields = (template: SizeChartTemplate): ChartDraftField[] =>
  template.fields.map((field) => ({
    id: uid(),
    key: field.key,
    label: field.label,
    unit: field.unit ?? "",
    basis: field.basis ?? template.basis,
    fieldType: field.fieldType ?? "NUMBER",
    required: field.required ?? true,
    helpText: field.helpText ?? "",
  }));

const templateToRows = (
  template: SizeChartTemplate | undefined,
  fields: ChartDraftField[],
  exampleSizes?: string[],
): ChartDraftRow[] => {
  const exampleRows = template?.exampleRows ?? [];
  if (exampleRows.length > 0) {
    return exampleRows.map((row) => ({
      id: uid(),
      label: row.label,
      values: Object.fromEntries(
        fields.map((field) => [field.key, row.values[field.key] ?? ""]),
      ),
      isFreeSize: row.isFreeSize,
    }));
  }
  const labels =
    exampleSizes && exampleSizes.length > 0 ? exampleSizes : ["S", "M", "L"];
  return labels.map((label) => ({
    id: uid(),
    label,
    values: Object.fromEntries(fields.map((field) => [field.key, ""])),
    isFreeSize: /free\s*size|one\s*size/i.test(label),
  }));
};

const findCategory = (catalog: SizeChartCatalogMetadata | null, slug: string) =>
  catalog?.categories.find((entry) => entry.categorySlug === slug);

const findTemplate = (
  catalog: SizeChartCatalogMetadata | null,
  key: string,
) => catalog?.templates.find((template) => template.key === key);

export const newChartDraft = (
  catalog: SizeChartCatalogMetadata | null,
  options?: { categorySlug?: string; brand?: string },
): ChartDraft => {
  const categorySlug = options?.categorySlug ?? "";
  const config = findCategory(catalog, categorySlug);
  const templateKey = config?.templateKey ?? catalog?.templates[0]?.key ?? "APPAREL_ALPHA";
  const template = findTemplate(catalog, templateKey);
  const fields = template ? templateToFields(template) : [];
  const sizeSystem = config?.defaultSizeSystem ?? catalog?.sizeSystems[0]?.key ?? "ALPHA";
  const exampleSizes = catalog?.sizeSystems.find(
    (system) => system.key === sizeSystem,
  )?.exampleSizes;
  const subtype = config?.subtypeOptions?.[0]?.value ?? "";
  return {
    name: "",
    description: "",
    categorySlug,
    templateKey,
    sizeSystem,
    subtype,
    brand: options?.brand ?? "",
    fit: "REGULAR",
    market: "IN",
    basis: template?.basis ?? "BODY",
    unit: template?.defaultUnit ?? "cm",
    notes: "",
    status: "ACTIVE",
    sourceLabel: "",
    sourceUrl: "",
    fields,
    rows: template ? templateToRows(template, fields, exampleSizes) : [],
  };
};

export const chartToDraft = (chart: SizeChart): ChartDraft => ({
  id: chart.id,
  name: chart.name,
  description: chart.description ?? "",
  categorySlug: chart.categorySlug ?? "",
  templateKey: chart.templateKey,
  sizeSystem: chart.sizeSystem,
  subtype: chart.subtype ?? "",
  brand: chart.brand ?? "",
  fit: chart.fit ?? "REGULAR",
  market: chart.market,
  basis: chart.basis,
  unit: chart.unit,
  notes: chart.notes ?? "",
  status: chart.status,
  sourceLabel: chart.sourceLabel ?? "",
  sourceUrl: chart.sourceUrl ?? "",
  fields: [...chart.fields]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((field: SizeChartField) => ({
      id: uid(),
      key: field.key,
      label: field.label,
      unit: field.unit ?? "",
      basis: field.basis ?? chart.basis,
      fieldType: field.fieldType === "TEXT" ? "TEXT" : "NUMBER",
      required: field.required,
      helpText: field.helpText ?? "",
    })),
  rows: [...chart.rows]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((row) => ({
      id: uid(),
      label: row.label,
      values: { ...(row.values ?? {}) },
      isFreeSize: row.isFreeSize,
    })),
});

const fieldKeyPattern = /^[a-zA-Z][a-zA-Z0-9_]*$/;

export const validateChartDraft = (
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

export const chartDraftToPayload = (draft: ChartDraft) => {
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

const uniqueFieldKey = (fields: ChartDraftField[]) => {
  let index = fields.length + 1;
  while (fields.some((field) => field.key === `field${index}`)) index += 1;
  return `field${index}`;
};

const uniqueRowLabel = (rows: ChartDraftRow[], base?: string) => {
  const candidate = base ?? `Size ${rows.length + 1}`;
  if (!rows.some((row) => row.label.toLowerCase() === candidate.toLowerCase())) {
    return candidate;
  }
  let suffix = 2;
  while (
    rows.some(
      (row) => row.label.toLowerCase() === `${candidate} ${suffix}`.toLowerCase(),
    )
  ) {
    suffix += 1;
  }
  return `${candidate} ${suffix}`;
};

export function SizeChartBuilder({
  draft,
  onChange,
  catalog,
  onCancel,
  onSave,
  saving,
  isEditing,
}: {
  draft: ChartDraft;
  onChange: (next: ChartDraft) => void;
  catalog: SizeChartCatalogMetadata | null;
  onCancel: () => void;
  onSave: () => void;
  saving: boolean;
  isEditing: boolean;
}) {
  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const patch = (next: Partial<ChartDraft>) =>
    onChange({ ...draft, ...next });

  const selectedConfig = findCategory(catalog, draft.categorySlug);
  const subtypeOptions = selectedConfig?.subtypeOptions ?? [];
  const totalColumns = draft.fields.length + 1;

  const focusCell = (rowIndex: number, columnIndex: number) => {
    const target = cellRefs.current[`${rowIndex}:${columnIndex}`];
    if (!target) return;
    target.focus();
    if (target.type !== "checkbox") target.select();
  };

  const moveCell = (
    event: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number,
    columnIndex: number,
  ) => {
    if (
      event.key !== "Enter" &&
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Tab"
    ) {
      return;
    }
    let nextRow = rowIndex;
    let nextColumn = columnIndex;

    if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "Enter") {
      nextRow =
        event.key === "ArrowUp"
          ? rowIndex - 1
          : rowIndex + 1;
    } else {
      const direction = event.shiftKey ? -1 : 1;
      const flat = rowIndex * totalColumns + columnIndex;
      const nextFlat = flat + direction;
      if (nextFlat < 0 || nextFlat >= draft.rows.length * totalColumns) return;
      nextRow = Math.floor(nextFlat / totalColumns);
      nextColumn = nextFlat % totalColumns;
    }

    if (nextRow < 0 || nextRow >= draft.rows.length) return;
    event.preventDefault();
    focusCell(nextRow, nextColumn);
  };

  const applyCategory = (categorySlug: string) => {
    const config = findCategory(catalog, categorySlug);
    if (!config) {
      patch({ categorySlug });
      return;
    }
    const templateKey = config.templateKey;
    const template = findTemplate(catalog, templateKey);
    const fields = template ? templateToFields(template) : draft.fields;
    const sizeSystem = config.defaultSizeSystem;
    const exampleSizes = catalog?.sizeSystems.find(
      (system) => system.key === sizeSystem,
    )?.exampleSizes;
    patch({
      categorySlug,
      templateKey,
      sizeSystem,
      subtype: config.subtypeOptions?.[0]?.value ?? "",
      basis: template?.basis ?? draft.basis,
      unit: template?.defaultUnit ?? draft.unit,
      fields,
      rows: template ? templateToRows(template, fields, exampleSizes) : draft.rows,
    });
  };

  const applySubtype = (subtype: string) => {
    const option = subtypeOptions.find((entry) => entry.value === subtype);
    const templateKey = option?.templateKey ?? selectedConfig?.templateKey;
    if (!templateKey) {
      patch({ subtype });
      return;
    }
    const template = findTemplate(catalog, templateKey);
    const fields = template ? templateToFields(template) : draft.fields;
    const exampleSizes = catalog?.sizeSystems.find(
      (system) => system.key === draft.sizeSystem,
    )?.exampleSizes;
    patch({
      subtype,
      templateKey,
      basis: template?.basis ?? draft.basis,
      unit: template?.defaultUnit ?? draft.unit,
      fields,
      rows: template ? templateToRows(template, fields, exampleSizes) : draft.rows,
    });
  };

  const applyTemplate = (templateKey: string) => {
    const template = findTemplate(catalog, templateKey);
    if (!template) {
      patch({ templateKey });
      return;
    }
    const fields = templateToFields(template);
    const rows =
      draft.rows.length > 0
        ? draft.rows.map((row) => ({
            ...row,
            values: Object.fromEntries(
              fields.map((field) => [field.key, row.values[field.key] ?? ""]),
            ),
          }))
        : templateToRows(template, fields);
    patch({
      templateKey,
      basis: template.basis,
      unit: template.defaultUnit,
      fields,
      rows,
    });
  };

  const addField = () => {
    const key = uniqueFieldKey(draft.fields);
    const nextField: ChartDraftField = {
      id: uid(),
      key,
      label: "New measurement",
      unit: "",
      basis: draft.basis,
      fieldType: "NUMBER",
      required: true,
      helpText: "",
    };
    patch({
      fields: [...draft.fields, nextField],
      rows: draft.rows.map((row) => ({
        ...row,
        values: { ...row.values, [key]: "" },
      })),
    });
  };

  const updateField = (id: string, next: Partial<ChartDraftField>) => {
    patch({
      fields: draft.fields.map((field) =>
        field.id === id ? { ...field, ...next } : field,
      ),
    });
  };

  const changeFieldKey = (id: string, key: string) => {
    const current = draft.fields.find((field) => field.id === id);
    if (!current) return;
    const oldKey = current.key;
    patch({
      fields: draft.fields.map((field) =>
        field.id === id ? { ...field, key } : field,
      ),
      rows:
        oldKey === key
          ? draft.rows
          : draft.rows.map((row) => {
              const values = { ...row.values };
              const value = values[oldKey] ?? "";
              delete values[oldKey];
              values[key] = value;
              return { ...row, values };
            }),
    });
  };

  const removeField = (id: string) => {
    const field = draft.fields.find((entry) => entry.id === id);
    if (!field) return;
    patch({
      fields: draft.fields.filter((entry) => entry.id !== id),
      rows: draft.rows.map((row) => {
        const values = { ...row.values };
        delete values[field.key];
        return { ...row, values };
      }),
    });
  };

  const addRow = () => {
    const label = uniqueRowLabel(draft.rows);
    const nextRow: ChartDraftRow = {
      id: uid(),
      label,
      values: Object.fromEntries(draft.fields.map((field) => [field.key, ""])),
      isFreeSize: /free\s*size|one\s*size/i.test(label),
    };
    patch({ rows: [...draft.rows, nextRow] });
  };

  const duplicateRow = (index: number) => {
    const source = draft.rows[index];
    if (!source) return;
    const copy: ChartDraftRow = {
      ...source,
      id: uid(),
      label: uniqueRowLabel(draft.rows, `${source.label} copy`),
      values: { ...source.values },
    };
    const rows = [...draft.rows];
    rows.splice(index + 1, 0, copy);
    patch({ rows });
  };

  const removeRow = (index: number) => {
    patch({ rows: draft.rows.filter((_, rowIndex) => rowIndex !== index) });
  };

  const updateRowValue = (
    rowIndex: number,
    key: string,
    value: string,
  ) => {
    patch({
      rows: draft.rows.map((row, index) =>
        index === rowIndex
          ? { ...row, values: { ...row.values, [key]: value } }
          : row,
      ),
    });
  };

  const previewChart = useMemo(
    () => ({
      fields: draft.fields.map((field, index) => ({
        ...field,
        id: field.id,
        unit: field.unit || null,
        helpText: field.helpText || null,
        sortOrder: index,
      })),
      rows: draft.rows.map((row, index) => ({
        ...row,
        id: row.id,
        sortOrder: index,
      })),
      unit: draft.unit,
    }),
    [draft.fields, draft.rows, draft.unit],
  );

  useEffect(() => {
    cellRefs.current = {};
  }, [draft.id]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label="Back to size charts"
          >
            <X className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {isEditing ? "Edit size chart" : "New size chart"}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isEditing
                ? "Saving creates a new chart version. Products using the old version keep their saved snapshot."
                  : "Saved privately to your store. Only you can see and use it."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="cursor-pointer rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : isEditing ? "Save new version" : "Save chart"}
          </button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="border-border shadow-sm">
            <CardHeader className="border-b border-border/60 pb-3">
              <CardTitle className="text-sm font-semibold">
                Chart setup
              </CardTitle>
              <p className="text-[11px] text-muted-foreground">
                Describe what this chart measures and where it applies.
              </p>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Chart name <span className="text-destructive">*</span>
                  </span>
                  <input
                    value={draft.name}
                    onChange={(event) => patch({ name: event.target.value })}
                    placeholder="e.g. Nike Men's T-Shirts — Regular Fit"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Brand
                  </span>
                  <input
                    value={draft.brand}
                    onChange={(event) => patch({ brand: event.target.value })}
                    list="size-chart-builder-brands"
                    placeholder="Leave blank for a general reference chart"
                    className={inputClass}
                  />
                  <datalist id="size-chart-builder-brands">
                    {(catalog?.popularBrands ?? []).map((brand) => (
                      <option key={brand} value={brand} />
                    ))}
                  </datalist>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Category
                  </span>
                  <select
                    value={draft.categorySlug}
                    onChange={(event) => applyCategory(event.target.value)}
                    className={cn(inputClass, "cursor-pointer")}
                  >
                    <option value="">General / no category</option>
                    {(catalog?.categories ?? []).map((category) => (
                      <option
                        key={category.categorySlug}
                        value={category.categorySlug}
                      >
                        {category.displayName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Template
                  </span>
                  <select
                    value={draft.templateKey}
                    onChange={(event) => applyTemplate(event.target.value)}
                    className={cn(inputClass, "cursor-pointer")}
                  >
                    {(catalog?.templates ?? []).map((template) => (
                      <option key={template.key} value={template.key}>
                        {template.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Size system
                  </span>
                  <select
                    value={draft.sizeSystem}
                    onChange={(event) => patch({ sizeSystem: event.target.value })}
                    className={cn(inputClass, "cursor-pointer")}
                  >
                    {(catalog?.sizeSystems ?? []).map((system) => (
                      <option key={system.key} value={system.key}>
                        {system.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Garment type
                  </span>
                  {subtypeOptions.length > 0 ? (
                    <select
                      value={draft.subtype}
                      onChange={(event) => applySubtype(event.target.value)}
                      className={cn(inputClass, "cursor-pointer")}
                    >
                      {subtypeOptions.some(
                        (option) => option.value === draft.subtype,
                      ) ? null : (
                        <option value={draft.subtype}>
                          {draft.subtype || "Select garment type"}
                        </option>
                      )}
                      {subtypeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={draft.subtype}
                      onChange={(event) => patch({ subtype: event.target.value })}
                      placeholder="Optional"
                      className={inputClass}
                    />
                  )}
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Fit
                  </span>
                  <select
                    value={draft.fit}
                    onChange={(event) => patch({ fit: event.target.value })}
                    className={cn(inputClass, "cursor-pointer")}
                  >
                    {fits.map((fit) => (
                      <option key={fit} value={fit}>
                        {fit.charAt(0) + fit.slice(1).toLowerCase()}
                      </option>
                    ))}
                    {fits.includes(draft.fit) ? null : (
                      <option value={draft.fit}>{draft.fit}</option>
                    )}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Market
                  </span>
                  <select
                    value={draft.market}
                    onChange={(event) => patch({ market: event.target.value })}
                    className={cn(inputClass, "cursor-pointer")}
                  >
                    {markets.map((market) => (
                      <option key={market} value={market}>
                        {market}
                      </option>
                    ))}
                    {markets.includes(draft.market) ? null : (
                      <option value={draft.market}>{draft.market}</option>
                    )}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Chart status
                  </span>
                  <select
                    value={draft.status}
                    onChange={(event) =>
                      patch({
                        status: event.target.value === "ARCHIVED" ? "ARCHIVED" : "ACTIVE",
                      })
                    }
                    className={cn(inputClass, "cursor-pointer")}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Measurement basis
                  </span>
                  <select
                    value={draft.basis}
                    onChange={(event) => patch({ basis: event.target.value })}
                    className={cn(inputClass, "cursor-pointer")}
                  >
                    {bases.map((basis) => (
                      <option key={basis.value} value={basis.value}>
                        {basis.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Unit
                  </span>
                  <select
                    value={draft.unit}
                    onChange={(event) => patch({ unit: event.target.value })}
                    className={cn(inputClass, "cursor-pointer")}
                  >
                    <option value="cm">Centimetres (cm)</option>
                    <option value="in">Inches (in)</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Source label
                  </span>
                  <input
                    value={draft.sourceLabel}
                    onChange={(event) =>
                      patch({ sourceLabel: event.target.value })
                    }
                    placeholder="e.g. Brand size guide, team measurement sheet"
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Source URL
                  </span>
                  <input
                    value={draft.sourceUrl}
                    onChange={(event) => patch({ sourceUrl: event.target.value })}
                    placeholder="https://…"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-medium text-foreground">
                    Description
                  </span>
                  <input
                    value={draft.description}
                    onChange={(event) =>
                      patch({ description: event.target.value })
                    }
                    placeholder="Short description shown with the chart"
                    className={inputClass}
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-foreground">
                  Internal notes
                </span>
                <textarea
                  value={draft.notes}
                  onChange={(event) => patch({ notes: event.target.value })}
                  rows={2}
                  placeholder="Optional notes about how these measurements were collected"
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </label>

              <div className="rounded-xl border border-border bg-muted/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                Charts saved here belong to your store. You can edit or archive
                them at any time from your size chart library.
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader className="border-b border-border/60 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    Measurement fields
                  </CardTitle>
                  <p className="text-[11px] text-muted-foreground">
                    Columns buyers will see in the size table. Keys are used
                    internally and must be unique.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addField}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-medium text-foreground transition hover:bg-muted"
                >
                  <Plus className="h-3 w-3" />
                  Add field
                </button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {draft.fields.length === 0 ? (
                <p className="p-6 text-center text-xs text-muted-foreground">
                  No measurement fields yet. Add a field to start building the
                  chart.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[880px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wide text-muted-foreground">
                        <th className="px-3 py-2 font-semibold">Label</th>
                        <th className="px-2 py-2 font-semibold">Key</th>
                        <th className="px-2 py-2 font-semibold">Unit</th>
                        <th className="px-2 py-2 font-semibold">Input</th>
                        <th className="px-2 py-2 font-semibold">Basis</th>
                        <th className="px-2 py-2 text-center font-semibold">
                          Required
                        </th>
                        <th className="px-2 py-2 font-semibold">Help text</th>
                        <th className="w-10 px-2 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {draft.fields.map((field) => (
                        <tr
                          key={field.id}
                          className="border-b border-border/60 last:border-b-0"
                        >
                          <td className="min-w-[180px] px-3 py-2">
                            <input
                              value={field.label}
                              onChange={(event) =>
                                updateField(field.id, {
                                  label: event.target.value,
                                })
                              }
                              placeholder="e.g. Chest"
                              className={miniInputClass}
                            />
                          </td>
                          <td className="min-w-[130px] px-2 py-2">
                            <input
                              value={field.key}
                              onChange={(event) =>
                                changeFieldKey(field.id, event.target.value)
                              }
                              placeholder="chest"
                              className={cn(miniInputClass, "font-mono")}
                            />
                          </td>
                          <td className="min-w-[76px] px-2 py-2">
                            <input
                              value={field.unit}
                              onChange={(event) =>
                                updateField(field.id, {
                                  unit: event.target.value,
                                })
                              }
                              placeholder={draft.unit}
                              className={miniInputClass}
                            />
                          </td>
                          <td className="min-w-[108px] px-2 py-2">
                            <select
                              value={field.fieldType}
                              onChange={(event) =>
                                updateField(field.id, {
                                  fieldType:
                                    event.target.value === "TEXT"
                                      ? "TEXT"
                                      : "NUMBER",
                                })
                              }
                              className={cn(miniInputClass, "cursor-pointer")}
                            >
                              <option value="NUMBER">Number</option>
                              <option value="TEXT">Text</option>
                            </select>
                          </td>
                          <td className="min-w-[135px] px-2 py-2">
                            <select
                              value={field.basis}
                              onChange={(event) =>
                                updateField(field.id, {
                                  basis: event.target.value,
                                })
                              }
                              className={cn(miniInputClass, "cursor-pointer")}
                            >
                              {bases.map((basis) => (
                                <option key={basis.value} value={basis.value}>
                                  {basis.value === "BODY"
                                    ? "Body"
                                    : basis.value === "GARMENT"
                                      ? "Garment"
                                      : "Dimensions"}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(event) =>
                                updateField(field.id, {
                                  required: event.target.checked,
                                })
                              }
                              aria-label={`${field.label || field.key} required`}
                              className="h-3.5 w-3.5 cursor-pointer accent-primary"
                            />
                          </td>
                          <td className="min-w-[180px] px-2 py-2">
                            <input
                              value={field.helpText}
                              onChange={(event) =>
                                updateField(field.id, {
                                  helpText: event.target.value,
                                })
                              }
                              placeholder="Optional"
                              className={miniInputClass}
                            />
                          </td>
                          <td className="px-2 py-2">
                            <button
                              type="button"
                              aria-label={`Remove ${field.label || field.key}`}
                              onClick={() => removeField(field.id)}
                              className="cursor-pointer rounded-lg p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader className="border-b border-border/60 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    Size rows
                    <Badge
                      variant="secondary"
                      className="bg-primary/10 text-[9px] font-semibold uppercase tracking-wide text-primary"
                    >
                      Spreadsheet
                    </Badge>
                  </CardTitle>
                  <p className="text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 align-middle">
                      <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[9px]">
                        Enter
                      </kbd>
                      <ArrowDown className="h-3 w-3" />
                      <ArrowUp className="h-3 w-3" />
                      <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[9px]">
                        Tab
                      </kbd>
                    </span>{" "}
                    move between cells. Each row becomes one selectable size.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-[11px] font-medium text-background transition hover:opacity-90"
                >
                  <Plus className="h-3 w-3" />
                  Add size row
                </button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {draft.rows.length === 0 || draft.fields.length === 0 ? (
                <p className="p-6 text-center text-xs text-muted-foreground">
                  {draft.fields.length === 0
                    ? "Add at least one measurement field above before adding sizes."
                    : "No size rows yet. Add a size row to start entering measurements."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-max border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        <th className="sticky left-0 z-10 min-w-[150px] border-r border-border bg-muted/70 px-3 py-2.5 text-[11px] font-semibold text-foreground backdrop-blur">
                          Size label
                        </th>
                        {draft.fields.map((field) => (
                          <th
                            key={field.id}
                            className="min-w-[124px] border-r border-border/60 px-2.5 py-2.5 text-[11px] font-semibold text-foreground"
                          >
                            <span className="block truncate">
                              {field.label || field.key}
                            </span>
                            <span className="block text-[9px] font-normal text-muted-foreground">
                              {field.unit || draft.unit}
                              {field.required ? "" : " · optional"}
                            </span>
                          </th>
                        ))}
                        <th className="min-w-[86px] px-2.5 py-2.5 text-center text-[11px] font-semibold text-foreground">
                          Free size
                        </th>
                        <th className="w-20 px-2 py-2.5" />
                      </tr>
                    </thead>
                    <tbody>
                      {draft.rows.map((row, rowIndex) => (
                        <tr
                          key={row.id}
                          className="border-b border-border/60 last:border-b-0 even:bg-muted/20"
                        >
                          <td className="sticky left-0 z-10 border-r border-border bg-card p-1.5">
                            <input
                              ref={(element) => {
                                cellRefs.current[`${rowIndex}:0`] = element;
                              }}
                              value={row.label}
                              onChange={(event) =>
                                patch({
                                  rows: draft.rows.map((entry, index) =>
                                    index === rowIndex
                                      ? { ...entry, label: event.target.value }
                                      : entry,
                                  ),
                                })
                              }
                              onKeyDown={(event) =>
                                moveCell(event, rowIndex, 0)
                              }
                              placeholder="e.g. M"
                              aria-label={`Row ${rowIndex + 1} size label`}
                              className={cn(miniInputClass, "font-semibold")}
                            />
                          </td>
                          {draft.fields.map((field, fieldIndex) => (
                            <td
                              key={field.id}
                              className="border-r border-border/50 p-1.5"
                            >
                              <input
                                ref={(element) => {
                                  cellRefs.current[`${rowIndex}:${fieldIndex + 1}`] =
                                    element;
                                }}
                                value={row.values[field.key] ?? ""}
                                onChange={(event) =>
                                  updateRowValue(
                                    rowIndex,
                                    field.key,
                                    event.target.value,
                                  )
                                }
                                onKeyDown={(event) =>
                                  moveCell(event, rowIndex, fieldIndex + 1)
                                }
                                inputMode={
                                  field.fieldType === "NUMBER"
                                    ? "decimal"
                                    : "text"
                                }
                                placeholder={
                                  field.fieldType === "NUMBER" ? "0" : "—"
                                }
                                aria-label={`${row.label || `Row ${rowIndex + 1}`} ${field.label || field.key}`}
                                className={miniInputClass}
                              />
                            </td>
                          ))}
                          <td className="px-2.5 py-1.5 text-center">
                            <input
                              type="checkbox"
                              checked={row.isFreeSize}
                              onChange={(event) =>
                                patch({
                                  rows: draft.rows.map((entry, index) =>
                                    index === rowIndex
                                      ? {
                                          ...entry,
                                          isFreeSize: event.target.checked,
                                        }
                                      : entry,
                                  ),
                                })
                              }
                              aria-label={`${row.label || `Row ${rowIndex + 1}`} is free size`}
                              className="h-3.5 w-3.5 cursor-pointer accent-primary"
                            />
                          </td>
                          <td className="px-1.5 py-1.5">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                aria-label={`Duplicate ${row.label || "size row"}`}
                                onClick={() => duplicateRow(rowIndex)}
                                className="cursor-pointer rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Remove ${row.label || "size row"}`}
                                onClick={() => removeRow(rowIndex)}
                                className="cursor-pointer rounded-md p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-3">
                <button
                  type="button"
                  onClick={addRow}
                  disabled={draft.fields.length === 0}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-border px-3 py-1.5 text-[11px] font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-3 w-3" />
                  Add size row
                </button>
                <span className="text-[11px] text-muted-foreground">
                  {draft.rows.length} size{draft.rows.length === 1 ? "" : "s"} ·{" "}
                  {draft.fields.length} measurement
                  {draft.fields.length === 1 ? "" : "s"}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0">
          <div className="sticky top-4 space-y-3">
            <Card className="border-border shadow-sm">
              <CardHeader className="border-b border-border/60 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-semibold">
                    Live preview
                  </CardTitle>
                  <Badge
                    variant="secondary"
                    className="bg-primary/10 text-[9px] font-semibold uppercase tracking-wide text-primary"
                  >
                    {draft.unit}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 p-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {draft.name.trim() || "Untitled size chart"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {[
                      draft.brand.trim(),
                      draft.subtype || undefined,
                      draft.fit,
                      `Market ${draft.market}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {draft.description.trim() && (
                    <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                      {draft.description}
                    </p>
                  )}
                </div>
                <SizeChartTable chart={previewChart} />
                <div className="rounded-xl bg-muted/40 px-3 py-2 text-[10px] leading-relaxed text-muted-foreground">
                  Draft chart · Review the measurements before publishing.
                  {draft.sourceLabel.trim()
                    ? ` Source: ${draft.sourceLabel.trim()}`
                    : ""}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                  <GripVertical className="h-3 w-3" />
                  {selectedConfig?.displayName ?? "General chart"}
                  {draft.status === "ARCHIVED" && (
                    <Badge
                      variant="outline"
                      className="text-[9px] text-amber-600"
                    >
                      Archived
                    </Badge>
                  )}
                </div>
                {subtypeOptions.length > 0 && !draft.subtype && (
                  <p className="flex items-center gap-1.5 rounded-lg bg-destructive/10 px-2.5 py-2 text-[10px] text-destructive">
                    <ChevronDown className="h-3 w-3" />
                    Select a garment type so this chart can be recommended for
                    products.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
