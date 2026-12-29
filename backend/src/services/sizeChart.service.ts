import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { deriveStockStatus } from "../utils/stockStatus.js";
import { effectiveSizePrices, isSizeVariantType } from "../utils/sizePricing.js";
import {
  CATEGORY_SIZE_CONFIGS,
  POPULAR_BRANDS,
  SIZE_SYSTEMS,
  SIZE_TEMPLATES,
  buildDefaultRows,
  defaultLabelsForSystem,
  getCategorySizeConfig,
  getSizeSystem,
  getTemplateForConfig,
  normalizeCategorySlug,
  serializeTemplate,
  type SizeTemplateDefinition,
  type SubtypeSizeOption,
} from "../config/sizeChartCatalog.js";
import type {
  ProductSizeConfigInput,
  SizeChartImportInput,
  SizeChartInput,
} from "../utils/sizeChartSchema.js";

const chartInclude = {
  fields: {
    orderBy: [{ sortOrder: "asc" as const }],
  },
  rows: {
    orderBy: [{ sortOrder: "asc" as const }],
  },
  _count: { select: { productConfigs: true } },
} satisfies Prisma.SizeChartInclude;

type ChartWithRelations = Prisma.SizeChartGetPayload<{ include: typeof chartInclude }>;
type ChartListWithRelations = Omit<ChartWithRelations, "_count"> & {
  _count: { productConfigs: number; rows: number };
};

export interface SizeChartSnapshot {
  chartId: string;
  name: string;
  description: string | null;
  categorySlug: string | null;
  templateKey: string;
  sizeSystem: string;
  subtype: string | null;
  brand: string | null;
  fit: string | null;
  market: string;
  sourceType: string;
  sourceLabel: string | null;
  sourceUrl: string | null;
  verification: string;
  verificationNotes: string | null;
  basis: string;
  unit: string;
  version: number;
  notes: string | null;
  fields: Array<{
    key: string;
    label: string;
    unit: string | null;
    basis: string;
    fieldType: string;
    required: boolean;
    helpText: string | null;
    sortOrder: number;
  }>;
  rows: Array<{
    label: string;
    values: Record<string, string>;
    isFreeSize: boolean;
    sortOrder: number;
  }>;
}

export interface ResolvedProductSizeConfig {
  useSizeChart: boolean;
  chartId: string | null;
  chartVersion: number | null;
  templateKey: string;
  sizeSystem: string;
  subtype: string | null;
  selectedSizes: string[];
  nestedSizeEnabled: boolean;
  nestedSizeAllowed: boolean;
  chartSnapshot: Prisma.InputJsonValue | typeof Prisma.JsonNull;
}

const normalizeText = (value: string | null | undefined) => (value ?? "").trim();
const normalizeKey = (value: string | null | undefined) => normalizeText(value).toLowerCase();

const serializeChart = (
  chart: ChartWithRelations,
  context?: { storeId?: string; isAdmin?: boolean },
  extra?: Record<string, unknown>,
) => ({
  id: chart.id,
  storeId: chart.storeId,
  isPlatform: chart.isPlatform,
  isOwned: Boolean(context?.storeId && chart.storeId === context.storeId),
  canManage: Boolean(context?.isAdmin || (context?.storeId && chart.storeId === context.storeId)),
  seedKey: chart.seedKey,
  name: chart.name,
  description: chart.description,
  categorySlug: chart.categorySlug,
  templateKey: chart.templateKey,
  sizeSystem: chart.sizeSystem,
  subtype: chart.subtype,
  brand: chart.brand,
  fit: chart.fit,
  market: chart.market,
  sourceType: chart.sourceType,
  sourceUrl: chart.sourceUrl,
  sourceLabel: chart.sourceLabel,
  verification: chart.verification,
  verificationNotes: chart.verificationNotes,
  verifiedAt: chart.verifiedAt,
  basis: chart.basis,
  unit: chart.unit,
  version: chart.version,
  status: chart.status,
  notes: chart.notes,
  usedByProducts: chart._count.productConfigs,
  createdAt: chart.createdAt,
  updatedAt: chart.updatedAt,
  fields: chart.fields.map((field) => ({
      id: field.id,
      key: field.key,
      label: field.label,
      unit: field.unit,
      basis: field.basis,
      fieldType: field.fieldType,
      required: field.required,
      helpText: field.helpText,
      sortOrder: field.sortOrder,
    })),
  rows: chart.rows.map((row) => ({
      id: row.id,
      label: row.label,
      values: row.values as Record<string, string>,
      isFreeSize: row.isFreeSize,
      sortOrder: row.sortOrder,
    })),
  rowsTotal: chart.rows.length,
  ...extra,
});

const buildChartSnapshot = (chart: ChartWithRelations): SizeChartSnapshot => ({
  chartId: chart.id,
  name: chart.name,
  description: chart.description,
  categorySlug: chart.categorySlug,
  templateKey: chart.templateKey,
  sizeSystem: chart.sizeSystem,
  subtype: chart.subtype,
  brand: chart.brand,
  fit: chart.fit,
  market: chart.market,
  sourceType: chart.sourceType,
  sourceLabel: chart.sourceLabel,
  sourceUrl: chart.sourceUrl,
  verification: chart.verification,
  verificationNotes: chart.verificationNotes,
  basis: chart.basis,
  unit: chart.unit,
  version: chart.version,
  notes: chart.notes,
  fields: chart.fields.map((field) => ({
      key: field.key,
      label: field.label,
      unit: field.unit,
      basis: field.basis,
      fieldType: field.fieldType,
      required: field.required,
      helpText: field.helpText,
      sortOrder: field.sortOrder,
    })),
  rows: chart.rows.map((row) => ({
      label: row.label,
      values: (row.values ?? {}) as Record<string, string>,
      isFreeSize: row.isFreeSize,
      sortOrder: row.sortOrder,
    })),
});

const pickFieldInput = (
  field: SizeTemplateDefinition["fields"][number],
  index: number,
  template: SizeTemplateDefinition,
) => ({
  key: field.key,
  label: field.label,
  unit: field.unit ?? null,
  basis: field.basis ?? template.basis,
  fieldType: field.fieldType,
  required: field.required ?? true,
  helpText: field.helpText ?? null,
  sortOrder: index,
});

const seedEligibleSystems = (templateKey: string, systems: string[]) => {
  switch (templateKey) {
    case "BRA":
      return systems.includes("BRA_BAND_CUP") ? ["BRA_BAND_CUP"] : [];
    case "PANTY":
      return systems.filter((system) => system !== "BRA_BAND_CUP");
    case "WALLETS":
      return ["DIMENSION"];
    case "BELTS":
      return systems.filter((system) => system !== "DIMENSION");
    case "FURNITURE_DIMENSIONS":
      return ["DIMENSION"];
    default:
      return systems.filter((system) => system !== "DIMENSION");
  }
};

interface SeedChartDefinition {
  seedKey: string;
  name: string;
  description: string;
  categorySlug: string;
  templateKey: string;
  sizeSystem: string;
  subtype: string | null;
  basis: SizeTemplateDefinition["basis"];
  unit: string;
  notes: string;
  fields: Array<ReturnType<typeof pickFieldInput>>;
  rows: Array<{
    label: string;
    values: Record<string, string>;
    isFreeSize: boolean;
    sortOrder: number;
  }>;
}

const buildPlatformSeedDefinitions = (): SeedChartDefinition[] => {
  const definitions: SeedChartDefinition[] = [];

  for (const configEntry of Object.values(CATEGORY_SIZE_CONFIGS)) {
    const subtypeVariants: Array<Pick<SubtypeSizeOption, "value" | "label" | "templateKey"> | null> =
      configEntry.subtypeOptions?.length ? configEntry.subtypeOptions : [null];

    for (const subtypeOption of subtypeVariants) {
      const subtype = subtypeOption?.value ?? null;
      const templateKey = subtypeOption?.templateKey ?? configEntry.templateKey;
      const definition = SIZE_TEMPLATES[templateKey];
      if (!definition) continue;

      for (const system of seedEligibleSystems(templateKey, configEntry.sizeSystems)) {
        const systemDefinition = getSizeSystem(system);
        if (!systemDefinition) continue;

        const labels =
          definition.key === "WALLETS"
            ? ["One Size"]
            : defaultLabelsForSystem(system, definition.key);
        const rows = buildDefaultRows(definition, labels, system);

        definitions.push({
          seedKey: `platform:${configEntry.categorySlug}:${subtype ?? "base"}:${system}:${templateKey}`,
          name: `${configEntry.displayName}${subtypeOption ? ` · ${subtypeOption.label}` : ""} (${systemDefinition.label})`,
          description: `Marketly baseline ${definition.label.toLowerCase()} guide. These are starter reference measurements, not verified measurements from a specific brand. ${configEntry.notes}`,
          categorySlug: configEntry.categorySlug,
          templateKey,
          sizeSystem: system,
          subtype,
          basis: definition.basis,
          unit: definition.defaultUnit,
          notes: configEntry.notes,
          fields: definition.fields.map((field, index) =>
            pickFieldInput(field, index, definition),
          ),
          rows: rows.map((row, index) => ({
            label: row.label,
            values: row.values,
            isFreeSize: row.isFreeSize,
            sortOrder: index,
          })),
        });
      }
    }
  }

  return definitions;
};

let platformSeeded = false;

export const ensurePlatformSizeCharts = async () => {
  if (platformSeeded) return;
  const definitions = buildPlatformSeedDefinitions();
  const existing = await prisma.sizeChart.findMany({
    where: { seedKey: { in: definitions.map((definition) => definition.seedKey) } },
    select: { seedKey: true },
  });
  const existingKeys = new Set(existing.map((entry) => entry.seedKey));

  for (const definition of definitions) {
    if (existingKeys.has(definition.seedKey)) continue;
    try {
      await prisma.sizeChart.create({
        data: {
          seedKey: definition.seedKey,
          name: definition.name,
          description: definition.description,
          categorySlug: definition.categorySlug,
          templateKey: definition.templateKey,
          sizeSystem: definition.sizeSystem,
          subtype: definition.subtype,
          brand: null,
          fit: "REGULAR",
          market: "IN",
          sourceType: "PLATFORM_STANDARD",
          sourceLabel: "Marketly baseline guide (development example)",
          sourceUrl: null,
          verification: "UNVERIFIED",
          verificationNotes:
            "Starter reference values only. Confirm the brand's official size chart before relying on these measurements.",
          basis: definition.basis,
          unit: definition.unit,
          version: 1,
          status: "ACTIVE",
          isPlatform: true,
          storeId: null,
          notes: definition.notes,
          fields: { create: definition.fields },
          rows: { create: definition.rows },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        continue;
      }
      throw error;
    }
  }

  platformSeeded = true;
};

const normalizeChartInput = (
  input: SizeChartInput | SizeChartImportInput,
  options: { storeId?: string; isAdmin?: boolean; existingName?: string },
) => {
  const template = SIZE_TEMPLATES[input.templateKey];
  if (!template) {
    throw new AppError("Unknown size chart template.", "SIZE_CHART_TEMPLATE_INVALID", 400);
  }
  const sizeSystem = getSizeSystem(input.sizeSystem);
  if (!sizeSystem) {
    throw new AppError("Unknown size system.", "SIZE_CHART_SYSTEM_INVALID", 400);
  }

  const categorySlug = input.categorySlug
    ? normalizeCategorySlug(input.categorySlug)
    : null;
  if (categorySlug && !getCategorySizeConfig(categorySlug)) {
    throw new AppError("This category is not supported by size charts.", "SIZE_CHART_CATEGORY_INVALID", 400);
  }

  const subtype = input.subtype ? input.subtype.trim().toUpperCase() : null;
  const fields = input.fields.map((field, index) => ({
    key: field.key,
    label: field.label,
    unit: field.unit?.trim() || null,
    basis: field.basis ?? input.basis,
    fieldType: field.fieldType ?? "NUMBER",
    required: field.required ?? true,
    helpText: field.helpText?.trim() || null,
    sortOrder: field.sortOrder ?? index,
  }));
  const fieldMap = new Map(fields.map((field) => [field.key, field]));

  const rows = input.rows.map((row, index) => {
    const values: Record<string, string> = {};
    for (const field of fields) {
      const rawValue = row.values[field.key];
      const value = rawValue === undefined || rawValue === null ? "" : String(rawValue).trim();
      if (field.required && value === "") {
        throw new AppError(
          `Row "${row.label}": ${field.label} is required.`,
          "SIZE_CHART_VALIDATION_ERROR",
          400,
        );
      }
      if (value !== "" && field.fieldType === "NUMBER" && !Number.isFinite(Number(value))) {
        throw new AppError(
          `Row "${row.label}": ${field.label} must be a number.`,
          "SIZE_CHART_VALIDATION_ERROR",
          400,
        );
      }
      values[field.key] = value;
    }
    for (const key of Object.keys(values)) {
      if (!fieldMap.has(key)) delete values[key];
    }
    return {
      label: row.label,
      values,
      isFreeSize:
        row.isFreeSize ?? /free\s*size|one\s*size/i.test(row.label),
      sortOrder: row.sortOrder ?? index,
    };
  });

  const baseData = {
    name: normalizeText(input.name) || options.existingName || "Imported size chart",
    description: input.description?.trim() || null,
    categorySlug,
    templateKey: template.key,
    sizeSystem: sizeSystem.key,
    subtype,
    brand: input.brand?.trim() || null,
    fit: input.fit?.trim().toUpperCase() || "REGULAR",
    market: input.market?.trim().toUpperCase() || "IN",
    basis: input.basis ?? template.basis,
    unit: input.unit ?? (template.defaultUnit as "cm" | "in"),
    notes: input.notes?.trim() || null,
    fields,
    rows,
  };

  if (options.isAdmin) {
    const sourceType = "sourceType" in input ? (input.sourceType ?? "ADMIN_IMPORTED") : "ADMIN_IMPORTED";
    const verification = "verification" in input ? (input.verification ?? "UNVERIFIED") : "UNVERIFIED";
    return {
      ...baseData,
      storeId: null,
      isPlatform: false,
      sourceType,
      sourceUrl: "sourceUrl" in input ? input.sourceUrl?.trim() || null : null,
      sourceLabel: "sourceLabel" in input ? input.sourceLabel?.trim() || null : null,
      verification,
      verificationNotes:
        "verificationNotes" in input ? input.verificationNotes?.trim() || null : null,
      verifiedAt: verification === "VERIFIED" ? new Date() : null,
      status: ("status" in input && input.status) || "ACTIVE",
    };
  }

  if (!options.storeId) {
    throw new AppError("Store context is required.", "STORE_REQUIRED", 400);
  }

  return {
    ...baseData,
    storeId: options.storeId,
    isPlatform: false,
    sourceType: "CUSTOM" as const,
    sourceUrl: "sourceUrl" in input ? input.sourceUrl?.trim() || null : null,
    sourceLabel: "sourceLabel" in input ? input.sourceLabel?.trim() || null : null,
    verification: "UNVERIFIED" as const,
    verificationNotes: null,
    verifiedAt: null,
    status: ("status" in input && input.status) || "ACTIVE",
  };
};

const chartDataToPrisma = (data: ReturnType<typeof normalizeChartInput>) => ({
  storeId: data.storeId,
  isPlatform: data.isPlatform,
  name: data.name,
  description: data.description,
  categorySlug: data.categorySlug,
  templateKey: data.templateKey,
  sizeSystem: data.sizeSystem,
  subtype: data.subtype,
  brand: data.brand,
  fit: data.fit,
  market: data.market,
  sourceType: data.sourceType,
  sourceUrl: data.sourceUrl,
  sourceLabel: data.sourceLabel,
  verification: data.verification,
  verificationNotes: data.verificationNotes,
  verifiedAt: data.verifiedAt,
  basis: data.basis,
  unit: data.unit,
  notes: data.notes,
  status: data.status,
  fields: {
    create: data.fields.map((field) => ({
      key: field.key,
      label: field.label,
      unit: field.unit,
      basis: field.basis,
      fieldType: field.fieldType,
      required: field.required,
      helpText: field.helpText,
      sortOrder: field.sortOrder,
    })),
  },
  rows: {
    create: data.rows.map((row) => ({
      label: row.label,
      values: row.values as Prisma.InputJsonValue,
      isFreeSize: row.isFreeSize,
      sortOrder: row.sortOrder,
    })),
  },
});

export const listSizeCharts = async (
  storeId: string,
  params: {
    scope?: "all" | "mine" | "platform";
    search?: string;
    categorySlug?: string;
    status?: "ACTIVE" | "ARCHIVED";
    page?: number;
    limit?: number;
  } = {},
) => {
  await ensurePlatformSizeCharts();
  const scope = params.scope ?? "all";
  const search = normalizeText(params.search);
  const categorySlug = params.categorySlug
    ? normalizeCategorySlug(params.categorySlug)
    : undefined;
  const status = params.status;
  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(48, Math.max(1, Math.floor(params.limit ?? 24)));

  const scopeFragment =
    scope === "mine"
      ? Prisma.sql`sc."storeId" = ${storeId} AND sc."isPlatform" = false`
      : scope === "platform"
        ? Prisma.sql`sc."isPlatform" = true`
        : Prisma.sql`(
            (sc."storeId" = ${storeId} AND sc."isPlatform" = false)
            OR (sc."isPlatform" = true AND sc.status::text = 'ACTIVE')
          )`;

  let whereSql = Prisma.sql`WHERE ${scopeFragment}`;
  if (status) {
    whereSql = Prisma.sql`${whereSql} AND sc.status::text = ${status}`;
  } else if (scope !== "mine") {
    whereSql = Prisma.sql`${whereSql} AND (
      sc.status::text = 'ACTIVE'
      OR (sc."storeId" = ${storeId} AND sc."isPlatform" = false)
    )`;
  }
  if (categorySlug) {
    whereSql = Prisma.sql`${whereSql} AND sc."categorySlug" = ${categorySlug}`;
  }
  if (search) {
    whereSql = Prisma.sql`${whereSql} AND (
      strpos(lower(sc.name), lower(${search})) > 0
      OR strpos(lower(COALESCE(sc.brand, '')), lower(${search})) > 0
      OR strpos(lower(COALESCE(sc.description, '')), lower(${search})) > 0
      OR strpos(lower(COALESCE(sc."sourceLabel", '')), lower(${search})) > 0
    )`;
  }

  const skip = (page - 1) * limit;
  const rows = await prisma.$queryRaw<
    Array<{
      total: number;
      charts:
        | Array<{
            id: string;
            store_id: string | null;
            is_platform: boolean;
            seed_key: string | null;
            name: string;
            description: string | null;
            category_slug: string | null;
            template_key: string;
            size_system: string;
            subtype: string | null;
            brand: string | null;
            fit: string | null;
            market: string;
            source_type: string;
            source_url: string | null;
            source_label: string | null;
            verification: string;
            verification_notes: string | null;
            verified_at: string | null;
            basis: string;
            unit: string;
            version: number;
            status: string;
            notes: string | null;
            created_at: string;
            updated_at: string;
            fields:
              | Array<{
                  id: string;
                  key: string;
                  label: string;
                  unit: string | null;
                  basis: string;
                  field_type: string;
                  required: boolean;
                  help_text: string | null;
                  sort_order: number;
                }>
              | null;
            rows:
              | Array<{
                  id: string;
                  label: string;
                  values: unknown;
                  is_free_size: boolean;
                  sort_order: number;
                }>
              | null;
            used_by_products: number;
            rows_total: number;
          }>
        | null;
    }>
  >(Prisma.sql`
    WITH filtered AS (
      SELECT sc.*
      FROM "SizeChart" sc
      ${whereSql}
    )
    SELECT
      (SELECT count(*)::int FROM filtered) AS total,
      COALESCE((
        SELECT json_agg(
          json_build_object(
            'id', p.id,
            'store_id', p."storeId",
            'is_platform', p."isPlatform",
            'seed_key', p."seedKey",
            'name', p.name,
            'description', p.description,
            'category_slug', p."categorySlug",
            'template_key', p."templateKey",
            'size_system', p."sizeSystem",
            'subtype', p.subtype,
            'brand', p.brand,
            'fit', p.fit,
            'market', p.market,
            'source_type', p."sourceType"::text,
            'source_url', p."sourceUrl",
            'source_label', p."sourceLabel",
            'verification', p.verification::text,
            'verification_notes', p."verificationNotes",
            'verified_at', p."verifiedAt",
            'basis', p.basis::text,
            'unit', p.unit,
            'version', p.version,
            'status', p.status::text,
            'notes', p.notes,
            'created_at', p."createdAt",
            'updated_at', p."updatedAt",
            'used_by_products', (
              SELECT count(*)::int
              FROM "ProductSizeConfig" pc
              WHERE pc."chartId" = p.id
            ),
            'rows_total', (
              SELECT count(*)::int
              FROM "SizeChartRow" total_row
              WHERE total_row."chartId" = p.id
            ),
            'fields', COALESCE((
              SELECT json_agg(
                json_build_object(
                  'id', f.id,
                  'key', f.key,
                  'label', f.label,
                  'unit', f.unit,
                  'basis', f.basis::text,
                  'field_type', f."fieldType"::text,
                  'required', f.required,
                  'help_text', f."helpText",
                  'sort_order', f."sortOrder"
                )
                ORDER BY f."sortOrder" ASC, f.id ASC
              )
              FROM "SizeChartField" f
              WHERE f."chartId" = p.id
            ), '[]'::json),
            'rows', COALESCE((
              SELECT json_agg(
                json_build_object(
                  'id', r.id,
                  'label', r.label,
                  'values', r.values,
                  'is_free_size', r."isFreeSize",
                  'sort_order', r."sortOrder"
                )
                ORDER BY r."sortOrder" ASC, r.id ASC
              )
              FROM (
                SELECT pr.*
                FROM "SizeChartRow" pr
                WHERE pr."chartId" = p.id
                ORDER BY pr."sortOrder" ASC, pr.id ASC
                LIMIT 4
              ) r
            ), '[]'::json)
          )
          ORDER BY p."updatedAt" DESC, p.id DESC
        )
        FROM (
          SELECT f.*
          FROM filtered f
          ORDER BY f."updatedAt" DESC, f.id DESC
          LIMIT ${limit}::int OFFSET ${skip}::int
        ) p
      ), '[]'::json) AS charts
  `);

  const result = rows[0];
  const charts: ChartListWithRelations[] = (result?.charts ?? []).map(
    (row) =>
      ({
        id: row.id,
        storeId: row.store_id,
        isPlatform: row.is_platform,
        seedKey: row.seed_key,
        name: row.name,
        description: row.description,
        categorySlug: row.category_slug,
        templateKey: row.template_key,
        sizeSystem: row.size_system,
        subtype: row.subtype,
        brand: row.brand,
        fit: row.fit,
        market: row.market,
        sourceType: row.source_type,
        sourceUrl: row.source_url,
        sourceLabel: row.source_label,
        verification: row.verification,
        verificationNotes: row.verification_notes,
        verifiedAt: row.verified_at ? new Date(row.verified_at) : null,
        basis: row.basis,
        unit: row.unit,
        version: row.version,
        status: row.status,
        notes: row.notes,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        fields: (row.fields ?? []).map((field) => ({
          id: field.id,
          key: field.key,
          label: field.label,
          unit: field.unit,
          basis: field.basis,
          fieldType: field.field_type,
          required: field.required,
          helpText: field.help_text,
          sortOrder: field.sort_order,
        })),
        rows: (row.rows ?? []).map((chartRow) => ({
          id: chartRow.id,
          label: chartRow.label,
          values: chartRow.values,
          isFreeSize: chartRow.is_free_size,
          sortOrder: chartRow.sort_order,
        })),
        _count: {
          productConfigs: row.used_by_products,
          rows: row.rows_total,
        },
      }) as unknown as ChartListWithRelations,
  );
  const total = result?.total ?? 0;

  return {
    charts: charts.map((chart) =>
      serializeChart(
        chart as unknown as ChartWithRelations,
        { storeId },
        { rowsTotal: chart._count.rows },
      ),
    ),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

export const listAdminSizeCharts = async (
  params: {
    scope?: "all" | "platform" | "imported";
    search?: string;
    categorySlug?: string;
    status?: "ACTIVE" | "ARCHIVED";
  } = {},
) => {
  await ensurePlatformSizeCharts();
  const search = normalizeText(params.search);
  const scope = params.scope ?? "all";
  const andFilters: Prisma.SizeChartWhereInput[] = [];
  if (scope === "platform") andFilters.push({ isPlatform: true });
  if (scope === "imported") andFilters.push({ isPlatform: false });
  if (params.status) andFilters.push({ status: params.status });
  if (params.categorySlug) {
    andFilters.push({ categorySlug: normalizeCategorySlug(params.categorySlug) });
  }
  if (search) {
    andFilters.push({
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { brand: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { sourceLabel: { contains: search, mode: "insensitive" } },
      ],
    });
  }
  const charts = await prisma.sizeChart.findMany({
    where: andFilters.length ? { AND: andFilters } : {},
    include: chartInclude,
    orderBy: [{ isPlatform: "desc" }, { updatedAt: "desc" }],
  });
  return {
    charts: charts.map((chart) => serializeChart(chart, { isAdmin: true })),
    total: charts.length,
  };
};

export const getSizeChartById = async (
  id: string,
  storeId: string,
  options: { isAdmin?: boolean } = {},
) => {
  const chart = await prisma.sizeChart.findUnique({
    where: { id },
    include: chartInclude,
  });
  if (!chart) {
    throw new AppError("Size chart not found.", "SIZE_CHART_NOT_FOUND", 404);
  }
  if (!options.isAdmin && !chart.isPlatform && chart.storeId !== storeId) {
    throw new AppError("Size chart not found.", "SIZE_CHART_NOT_FOUND", 404);
  }
  return serializeChart(chart, { storeId, isAdmin: options.isAdmin });
};

export const createSizeChart = async (
  storeId: string | undefined,
  input: SizeChartInput,
  options: { isAdmin?: boolean } = {},
) => {
  const normalized = normalizeChartInput(input, {
    storeId,
    isAdmin: options.isAdmin,
  });
  const chart = await prisma.sizeChart.create({
    data: chartDataToPrisma(normalized),
    include: chartInclude,
  });
  return serializeChart(chart, { storeId, isAdmin: options.isAdmin });
};

export const updateSizeChart = async (
  id: string,
  storeId: string,
  input: SizeChartInput,
  options: { isAdmin?: boolean } = {},
) => {
  const existing = await prisma.sizeChart.findUnique({
    where: { id },
    include: { _count: { select: { productConfigs: true } } },
  });
  if (!existing) {
    throw new AppError("Size chart not found.", "SIZE_CHART_NOT_FOUND", 404);
  }
  if (!options.isAdmin && (existing.isPlatform || existing.storeId !== storeId)) {
    throw new AppError("You cannot edit this size chart.", "SIZE_CHART_FORBIDDEN", 403);
  }

  const normalized = normalizeChartInput(input, {
    storeId: options.isAdmin ? undefined : storeId,
    isAdmin: options.isAdmin,
  });
  const updateData = chartDataToPrisma(normalized);
  updateData.storeId = existing.storeId;
  updateData.isPlatform = existing.isPlatform;
  if (existing.isPlatform) {
    updateData.sourceType = input.sourceType ?? existing.sourceType;
    updateData.verification = input.verification ?? existing.verification;
    updateData.verifiedAt =
      updateData.verification === "VERIFIED" ? new Date() : null;
    updateData.sourceLabel = input.sourceLabel ?? existing.sourceLabel;
  }

  const chart = await prisma.$transaction(async (tx) => {
    await tx.sizeChartField.deleteMany({ where: { chartId: id } });
    await tx.sizeChartRow.deleteMany({ where: { chartId: id } });
    return tx.sizeChart.update({
      where: { id },
      data: {
        ...updateData,
        version: { increment: 1 },
      },
      include: chartInclude,
    });
  });

  return {
    chart: serializeChart(chart, { storeId, isAdmin: options.isAdmin }),
    previousVersion: existing.version,
    snapshotProtectedProducts: existing._count.productConfigs,
  };
};

export const deleteSizeChart = async (
  id: string,
  storeId: string,
  options: { isAdmin?: boolean } = {},
) => {
  const existing = await prisma.sizeChart.findUnique({
    where: { id },
    select: { id: true, storeId: true, isPlatform: true, seedKey: true, name: true },
  });
  if (!existing) {
    throw new AppError("Size chart not found.", "SIZE_CHART_NOT_FOUND", 404);
  }
  if (!options.isAdmin && (existing.isPlatform || existing.storeId !== storeId)) {
    throw new AppError("You cannot delete this size chart.", "SIZE_CHART_FORBIDDEN", 403);
  }
  if (existing.isPlatform || existing.seedKey) {
    throw new AppError(
      "Platform baseline charts cannot be deleted. Archive the chart instead.",
      "SIZE_CHART_PLATFORM_DELETE_FORBIDDEN",
      400,
    );
  }
  await prisma.sizeChart.delete({ where: { id } });
  return { id: existing.id };
};

export const duplicateSizeChart = async (
  id: string,
  storeId: string,
  options: { isAdmin?: boolean } = {},
) => {
  const source = await prisma.sizeChart.findUnique({
    where: { id },
    include: chartInclude,
  });
  if (!source) {
    throw new AppError("Size chart not found.", "SIZE_CHART_NOT_FOUND", 404);
  }
  if (!options.isAdmin && !source.isPlatform && source.storeId !== storeId) {
    throw new AppError("Size chart not found.", "SIZE_CHART_NOT_FOUND", 404);
  }

  const duplicate = await prisma.sizeChart.create({
    data: {
      storeId: options.isAdmin ? null : storeId,
      isPlatform: false,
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
      sourceType: options.isAdmin ? "ADMIN_IMPORTED" : "CUSTOM",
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
      fields: {
        create: source.fields.map((field) => ({
          key: field.key,
          label: field.label,
          unit: field.unit,
          basis: field.basis,
          fieldType: field.fieldType,
          required: field.required,
          helpText: field.helpText,
          sortOrder: field.sortOrder,
        })),
      },
      rows: {
        create: source.rows.map((row) => ({
          label: row.label,
          values: row.values as Prisma.InputJsonValue,
          isFreeSize: row.isFreeSize,
          sortOrder: row.sortOrder,
        })),
      },
    },
    include: chartInclude,
  });

  return serializeChart(duplicate, { storeId, isAdmin: options.isAdmin });
};

export const exportSizeChart = async (
  id: string,
  storeId: string,
  options: { isAdmin?: boolean } = {},
) => {
  const chart = await prisma.sizeChart.findUnique({
    where: { id },
    include: chartInclude,
  });
  if (!chart) {
    throw new AppError("Size chart not found.", "SIZE_CHART_NOT_FOUND", 404);
  }
  if (!options.isAdmin && !chart.isPlatform && chart.storeId !== storeId) {
    throw new AppError("Size chart not found.", "SIZE_CHART_NOT_FOUND", 404);
  }
  const snapshot = buildChartSnapshot(chart);
  return {
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    name: snapshot.name,
    description: snapshot.description,
    categorySlug: snapshot.categorySlug,
    templateKey: snapshot.templateKey,
    sizeSystem: snapshot.sizeSystem,
    subtype: snapshot.subtype,
    brand: snapshot.brand,
    fit: snapshot.fit,
    market: snapshot.market,
    basis: snapshot.basis,
    unit: snapshot.unit,
    notes: snapshot.notes,
    sourceType: snapshot.sourceType,
    sourceLabel: snapshot.sourceLabel,
    sourceUrl: snapshot.sourceUrl,
    verification: snapshot.verification,
    fields: snapshot.fields,
    rows: snapshot.rows,
  };
};

export const importSizeChart = async (
  storeId: string | undefined,
  input: SizeChartImportInput,
  options: { isAdmin?: boolean } = {},
) => {
  const normalized = normalizeChartInput(
    { ...input, ...(options.isAdmin ? { sourceType: "ADMIN_IMPORTED" } : {}) } as SizeChartInput,
    { storeId, isAdmin: options.isAdmin },
  );
  const chart = await prisma.sizeChart.create({
    data: chartDataToPrisma(normalized),
    include: chartInclude,
  });
  return serializeChart(chart, { storeId, isAdmin: options.isAdmin });
};

const chartScore = (
  chart: ChartWithRelations,
  context: {
    categorySlug: string;
    subtype: string | null;
    brand: string;
    market: string;
    fit: string;
  },
) => {
  let score = 0;
  const reasons: string[] = [];
  if (chart.brand) {
    if (normalizeKey(chart.brand) !== normalizeKey(context.brand)) return null;
    score += 100;
    reasons.push(`Brand-specific chart for ${chart.brand}`);
  } else {
    score += 5;
    reasons.push("General reference");
  }
  if (chart.categorySlug === context.categorySlug) {
    score += 40;
    reasons.push("Category match");
  } else if (!chart.categorySlug && chart.storeId) {
    score += 10;
    reasons.push("Saved custom chart");
  }
  if (context.subtype && chart.subtype === context.subtype) {
    score += 20;
    reasons.push("Garment type match");
  }
  if (chart.market === context.market) {
    score += 10;
    reasons.push("Market match");
  }
  if (chart.fit === context.fit) {
    score += 5;
    reasons.push("Fit match");
  }
  if (chart.isPlatform) score += 8;
  if (chart.storeId) score += 12;
  if (chart.verification === "VERIFIED") {
    score += 25;
    reasons.push("Verified source");
  }
  return { score, reasons };
};

export const getSizeChartContext = async (
  storeId: string,
  params: {
    categoryId?: string;
    categorySlug?: string;
    subtype?: string;
    brand?: string;
    market?: string;
    fit?: string;
  },
) => {
  await ensurePlatformSizeCharts();

  let category:
    | {
        id: string;
        name: string;
        slug: string;
        parentName: string | null;
      }
    | null = null;

  if (params.categoryId) {
    const found = await prisma.category.findUnique({
      where: { id: params.categoryId },
      select: {
        id: true,
        name: true,
        slug: true,
        parent: { select: { name: true } },
      },
    });
    if (!found) {
      throw new AppError("Category not found.", "CATEGORY_NOT_FOUND", 404);
    }
    category = {
      id: found.id,
      name: found.name,
      slug: found.slug,
      parentName: found.parent?.name ?? null,
    };
  } else if (params.categorySlug) {
    const found = await prisma.category.findUnique({
      where: { slug: normalizeCategorySlug(params.categorySlug) },
      select: {
        id: true,
        name: true,
        slug: true,
        parent: { select: { name: true } },
      },
    });
    if (found) {
      category = {
        id: found.id,
        name: found.name,
        slug: found.slug,
        parentName: found.parent?.name ?? null,
      };
    }
  }

  if (!category) {
    throw new AppError("Select a category to see compatible size charts.", "CATEGORY_REQUIRED", 400);
  }

  const configEntry = getCategorySizeConfig(category.slug);
  if (!configEntry) {
    return {
      supported: false,
      category,
      config: null,
      requiresSubtype: false,
      subtypes: [],
      selectedSubtype: null,
      template: null,
      sizeSystems: [],
      supportsNestedSizes: false,
      charts: [],
      brandCharts: [],
      platformDefaultCharts: [],
      savedCharts: [],
      brandChartAvailable: false,
      showingGeneralBaseline: false,
      recommendationNotice: "Size charts are not available for this category.",
    };
  }

  const requiresSubtype = Boolean(configEntry.subtypeOptions?.length);
  const rawSubtype = normalizeText(params.subtype).toUpperCase() || null;
  if (requiresSubtype && rawSubtype) {
    const valid = configEntry.subtypeOptions?.some(
      (option) => option.value === rawSubtype,
    );
    if (!valid) {
      throw new AppError(
        "Choose a valid garment type for this category.",
        "SIZE_CHART_SUBTYPE_INVALID",
        400,
      );
    }
  }
  const selectedSubtype = requiresSubtype ? rawSubtype : null;
  const template =
    requiresSubtype && !selectedSubtype
      ? null
      : getTemplateForConfig(configEntry, selectedSubtype);
  const brand = normalizeText(params.brand);
  const market = normalizeText(params.market).toUpperCase() || "IN";
  const fit = normalizeText(params.fit).toUpperCase() || "REGULAR";

  const categoryCharts = await prisma.sizeChart.findMany({
    where: {
      AND: [
        { status: "ACTIVE" },
        {
          OR: [
            { isPlatform: true, storeId: null },
            { storeId, isPlatform: false },
          ],
        },
        {
          OR: [
            { categorySlug: category.slug },
            { storeId, isPlatform: false, categorySlug: null },
          ],
        },
      ],
    },
    include: chartInclude,
  });

  let eligible = categoryCharts.filter((chart) => {
    if (requiresSubtype) {
      if (!selectedSubtype) return false;
      if (chart.isPlatform) return chart.subtype === selectedSubtype;
      return !chart.subtype || chart.subtype === selectedSubtype;
    }
    if (chart.isPlatform) return !chart.subtype;
    return !chart.subtype || chart.subtype === selectedSubtype;
  });

  eligible = eligible.filter((chart) => {
    if (chart.brand) {
      if (!brand) return false;
      return normalizeKey(chart.brand) === normalizeKey(brand);
    }
    return true;
  });

  const scored = eligible
    .filter((chart) => chart.verification !== "REJECTED")
    .filter((chart) => Boolean(selectedSubtype) || !requiresSubtype)
    .map((chart) => {
      const scoredChart = chartScore(chart, {
        categorySlug: category.slug,
        subtype: selectedSubtype,
        brand,
        market,
        fit,
      });
      if (!scoredChart) return null;
      return { chart, ...scoredChart };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    .sort((a, b) => b.score - a.score || b.chart.version - a.chart.version);

  const charts = scored.map(({ chart, score, reasons }) =>
    serializeChart(chart, { storeId }, { matchScore: score, recommendationReasons: reasons }),
  );
  const brandCharts = charts.filter((chart) => Boolean(chart.brand));
  const platformDefaultCharts = charts.filter(
    (chart) => !chart.brand && chart.isPlatform,
  );
  const savedCharts = charts.filter((chart) => chart.isOwned);

  const brandChartAvailable = Boolean(brand) && brandCharts.length > 0;
  const showingGeneralBaseline =
    Boolean(brand) && !brandChartAvailable && platformDefaultCharts.length > 0;
  let recommendationNotice: string | null = null;
  if (showingGeneralBaseline) {
    recommendationNotice = `No brand-specific chart for ${brand} is available for this category yet. Showing general platform baseline guides—these are not ${brand}-official measurements.`;
  } else if (brandCharts.length > 0 && !brandCharts.some((chart) => chart.verification === "VERIFIED")) {
    recommendationNotice = `Brand-specific charts for ${brand} are available but unverified. Confirm the source before saving.`;
  } else if (brandCharts.length > 0) {
    recommendationNotice = `Showing brand-specific options for ${brand}. Check the source details before saving to this product.`;
  }

  return {
    supported: true,
    category,
    config: {
      categorySlug: configEntry.categorySlug,
      displayName: configEntry.displayName,
      templateKey: configEntry.templateKey,
      defaultSizeSystem: configEntry.defaultSizeSystem,
      sizeSystems: configEntry.sizeSystems,
      supportsNestedSizes: configEntry.supportsNestedSizes,
      notes: configEntry.notes,
    },
    requiresSubtype,
    subtypes: configEntry.subtypeOptions ?? [],
    selectedSubtype,
    template: template ? serializeTemplate(template) : null,
    sizeSystems: configEntry.sizeSystems
      .map((key) => getSizeSystem(key))
      .filter((system): system is NonNullable<typeof system> => Boolean(system)),
    supportsNestedSizes: configEntry.supportsNestedSizes,
    charts,
    brandCharts,
    platformDefaultCharts,
    savedCharts,
    brandChartAvailable,
    showingGeneralBaseline,
    recommendationNotice,
  };
};

export const resolveProductSizeConfig = async (
  storeId: string,
  categorySlug: string,
  input: ProductSizeConfigInput | null | undefined,
): Promise<ResolvedProductSizeConfig | null> => {
  if (!input) return null;
  const configEntry = getCategorySizeConfig(categorySlug);
  if (!configEntry) {
    if (input.useSizeChart) {
      throw new AppError(
        "Size charts are not available for this category.",
        "SIZE_CHART_CATEGORY_UNSUPPORTED",
        400,
      );
    }
    return null;
  }

  const subtype = input.subtype ? input.subtype.trim().toUpperCase() : null;
  if (configEntry.subtypeOptions?.length) {
    const valid = configEntry.subtypeOptions.some((option) => option.value === subtype);
    if (input.useSizeChart && !valid) {
      throw new AppError(
        "Select a valid garment type for this product's size chart.",
        "SIZE_CHART_SUBTYPE_REQUIRED",
        400,
      );
    }
  }

  const resolvedSubtype = configEntry.subtypeOptions?.length ? subtype : null;
  const configTemplate = getTemplateForConfig(configEntry, resolvedSubtype);
  const fallbackTemplateKey = configTemplate?.key ?? configEntry.templateKey;

  if (!input.useSizeChart) {
    return {
      useSizeChart: false,
      chartId: null,
      chartVersion: null,
      templateKey: fallbackTemplateKey,
      sizeSystem: input.sizeSystem?.trim() || configEntry.defaultSizeSystem,
      subtype: resolvedSubtype,
      selectedSizes: [],
      nestedSizeEnabled: false,
      nestedSizeAllowed: false,
      chartSnapshot: Prisma.JsonNull,
    };
  }

  await ensurePlatformSizeCharts();
  if (!input.chartId) {
    throw new AppError("Select a size chart.", "SIZE_CHART_REQUIRED", 400);
  }
  const chart = await prisma.sizeChart.findUnique({
    where: { id: input.chartId },
    include: chartInclude,
  });
  if (!chart || (chart.storeId && chart.storeId !== storeId) || (!chart.storeId && !chart.isPlatform)) {
    throw new AppError("Selected size chart was not found.", "SIZE_CHART_NOT_FOUND", 404);
  }
  if (chart.status !== "ACTIVE") {
    throw new AppError("Selected size chart is archived.", "SIZE_CHART_ARCHIVED", 400);
  }
  if (normalizeCategorySlug(chart.categorySlug) !== normalizeCategorySlug(categorySlug)) {
    throw new AppError(
      "Selected size chart belongs to a different category.",
      "SIZE_CHART_CATEGORY_MISMATCH",
      400,
    );
  }
  if (
    configEntry.subtypeOptions?.length &&
    chart.isPlatform &&
    chart.subtype !== resolvedSubtype
  ) {
    throw new AppError(
      "Selected size chart is for a different garment type.",
      "SIZE_CHART_SUBTYPE_MISMATCH",
      400,
    );
  }

  const rows = chart.rows;
  const rowLabels = new Set(rows.map((row) => row.label));
  const selectedSizes = Array.from(
    new Set(input.selectedSizes.map((label) => label.trim()).filter(Boolean)),
  );
  if (selectedSizes.length === 0) {
    throw new AppError("Select at least one available size.", "SIZE_CHART_SIZES_REQUIRED", 400);
  }
  const invalidSize = selectedSizes.find((label) => !rowLabels.has(label));
  if (invalidSize) {
    throw new AppError(
      `Size "${invalidSize}" is not available in the selected size chart.`,
      "SIZE_CHART_SIZE_INVALID",
      400,
    );
  }

  const nestedAllowed =
    configEntry.supportsNestedSizes && chart.basis !== "PRODUCT_DIMENSIONS";
  if (input.nestedSizeEnabled && !nestedAllowed) {
    throw new AppError(
      "Size-level stock is not available for this product's chart.",
      "NESTED_SIZE_STOCK_UNSUPPORTED",
      400,
    );
  }

  const snapshot = buildChartSnapshot(chart);
  return {
    useSizeChart: true,
    chartId: chart.id,
    chartVersion: chart.version,
    templateKey: chart.templateKey || fallbackTemplateKey,
    sizeSystem: chart.sizeSystem,
    subtype: resolvedSubtype,
    selectedSizes: rows
      .filter((row) => selectedSizes.includes(row.label))
      .map((row) => row.label),
    nestedSizeEnabled: Boolean(input.nestedSizeEnabled && nestedAllowed),
    nestedSizeAllowed: nestedAllowed,
    chartSnapshot: snapshot as unknown as Prisma.InputJsonValue,
  };
};

export const getPublicSizeChartSnapshot = async (
  chartId: string,
  storeId: string | null,
) => {
  const chart = await prisma.sizeChart.findUnique({
    where: { id: chartId },
    include: chartInclude,
  });
  if (!chart) return null;
  if (storeId && chart.storeId !== storeId) return null;
  return buildChartSnapshot(chart);
};

export const getProductSizeGuideBySlug = async (slug: string) => {
  const group = await prisma.productGroup.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      id: true,
      slug: true,
      title: true,
      brand: true,
      category: { select: { name: true, slug: true } },
      sizeConfig: {
        include: {
          chart: {
            include: chartInclude,
          },
        },
      },
      variants: {
        where: { status: "PUBLISHED" },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          name: true,
          variantType: true,
          variantValue: true,
          nestedSizeEnabled: true,
          sellingPrice: true,
          actualPrice: true,
          inventory: {
            select: { quantity: true, lowStockThreshold: true },
          },
          sizeInventories: {
            orderBy: [{ sortOrder: "asc" }, { sizeLabel: "asc" }],
            select: {
              sku: true,
              sizeLabel: true,
              quantity: true,
              lowStockThreshold: true,
              sortOrder: true,
              sellingPrice: true,
              actualPrice: true,
            },
          },
        },
      },
    },
  });

  if (!group || !group.sizeConfig || !group.sizeConfig.useSizeChart) return null;
  const sizeConfig = group.sizeConfig;
  let snapshot = sizeConfig.chartSnapshot as unknown as SizeChartSnapshot | null;
  if (
    !snapshot ||
    !Array.isArray(snapshot.fields) ||
    !Array.isArray(snapshot.rows) ||
    snapshot.fields.length === 0 ||
    snapshot.rows.length === 0
  ) {
    if (sizeConfig.chart) {
      snapshot = buildChartSnapshot(sizeConfig.chart as ChartWithRelations);
    } else {
      return null;
    }
  }

  const selectedSizes = sizeConfig.selectedSizes.filter((label) =>
    snapshot!.rows.some((row) => row.label === label),
  );
  const orderedLabels = selectedSizes.length
    ? selectedSizes
    : snapshot.rows.map((row) => row.label);

  const variantNestedSizeEnabled = (variant: {
    variantType: string | null;
    nestedSizeEnabled: boolean;
  }) =>
    Boolean(
      variant.nestedSizeEnabled && !isSizeVariantType(variant.variantType),
    );

  return {
    productSlug: group.slug,
    productTitle: group.title,
    brand: group.brand,
    category: group.category,
    chart: snapshot,
    selectedSizes: orderedLabels,
    nestedSizeEnabled: group.variants.some(variantNestedSizeEnabled),
    variants: group.variants.map((variant) => {
      const quantity = variant.inventory?.quantity ?? 0;
      const threshold = variant.inventory?.lowStockThreshold ?? 5;
      const sizeMap = new Map(
        variant.sizeInventories.map((entry) => [entry.sizeLabel, entry]),
      );
      const basePrices = effectiveSizePrices(variant);
      const nestedSizeEnabled = variantNestedSizeEnabled(variant);
      return {
        id: variant.id,
        name: variant.name,
        variantType: variant.variantType,
        variantValue: variant.variantValue,
        nestedSizeEnabled,
        sellingPrice: basePrices.sellingPrice,
        actualPrice: basePrices.actualPrice,
        quantity,
        lowStockThreshold: threshold,
        stockStatus: deriveStockStatus(quantity, threshold),
        sizes: nestedSizeEnabled
          ? orderedLabels.map((label) => {
              const entry = sizeMap.get(label);
              const sizeQuantity = entry?.quantity ?? 0;
              const sizeThreshold = entry?.lowStockThreshold ?? threshold;
              const status = deriveStockStatus(sizeQuantity, sizeThreshold);
              const prices = effectiveSizePrices(variant, entry);
              return {
                sku: entry?.sku ?? null,
                label,
                quantity: sizeQuantity,
                lowStockThreshold: sizeThreshold,
                stockStatus: status,
                available: sizeQuantity > 0,
                lowStock: status === "LOW_STOCK",
                sellingPrice: prices.sellingPrice,
                actualPrice: prices.actualPrice,
              };
            })
          : [],
      };
    }),
  };
};

export const getSizeChartCatalogMetadata = () => ({
  sizeSystems: SIZE_SYSTEMS,
  popularBrands: POPULAR_BRANDS,
  categories: Object.values(CATEGORY_SIZE_CONFIGS).map((entry) => ({
    categorySlug: entry.categorySlug,
    displayName: entry.displayName,
    templateKey: entry.templateKey,
    sizeSystems: entry.sizeSystems,
    defaultSizeSystem: entry.defaultSizeSystem,
    subtypeOptions: entry.subtypeOptions ?? [],
    supportsNestedSizes: entry.supportsNestedSizes,
    notes: entry.notes,
  })),
  templates: Object.values(SIZE_TEMPLATES).map((template) => ({
    key: template.key,
    label: template.label,
    description: template.description,
    basis: template.basis,
    defaultUnit: template.defaultUnit,
    fields: template.fields.map((field, index) => ({
      key: field.key,
      label: field.label,
      unit: field.unit,
      basis: field.basis,
      fieldType: field.fieldType,
      required: field.required,
      helpText: field.helpText,
      sortOrder: index,
      base: field.base,
      step: field.step,
      defaultText: field.defaultText,
    })),
    exampleRows: buildDefaultRows(
      template,
      defaultLabelsForSystem(
        template.key.includes("FOOTWEAR") ? "FOOTWEAR_UK_EU_US" : "ALPHA",
        template.key,
      ),
      template.key.includes("FOOTWEAR") ? "FOOTWEAR_UK_EU_US" : "ALPHA",
    ),
  })),
});
