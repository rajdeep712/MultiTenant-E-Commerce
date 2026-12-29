import "dotenv/config";
import fs from "fs/promises";
import path from "path";
import prisma from "../src/db/prisma.js";
import { Prisma } from "../generated/prisma/index.js";
import { ProductStatus, VariantStatus } from "../generated/prisma/client.js";
import {
  getCategorySizeConfig,
  type CategorySizeConfig,
} from "../src/config/sizeChartCatalog.js";
import { resolveProductSizeConfig } from "../src/services/sizeChart.service.js";
import { deriveStockStatus } from "../src/utils/stockStatus.js";
import { isSizeVariantType, sizePriceOverride } from "../src/utils/sizePricing.js";
import { claimSizeSku, loadTakenSkus } from "../src/utils/sizeSku.js";

const DATA_ROOT =
  process.env.DATASET_ROOT ?? "C:/Users/rajde/Documents/LANGGRAPH/DATA";

interface ImportTarget {
  folder: string;
  storeSlug: string;
  parentCategorySlug: string;
}

const TARGETS: ImportTarget[] = [
  {
    folder: "Men Fashion",
    storeSlug: "metro-men",
    parentCategorySlug: "mens-fashion",
  },
  {
    folder: "Women fashion",
    storeSlug: "aurelia-women",
    parentCategorySlug: "womens-fashion",
  },
];

interface RawVariant {
  SKU?: string;
  NAME?: string;
  ACTUAL_PRICE?: string | number;
  DISCOUNTED_PRICE?: string | number;
  returnPeriodDays?: number | string | null;
  VARIANT_VALUE?: string | number | null;
  SPECIFICATIONS?: Record<string, unknown> | null;
  IMAGES?: Array<{ public_id?: string; url?: string }> | null;
}

interface RawCombine {
  TITLE?: string;
  SLUG?: string;
  BRAND?: string;
  CATEGORY?: string;
  VARIANT_CATEGORY?: string | null;
  SEO_TITLE?: string | null;
  SEO_DESCRIPTION?: string | null;
  DESCRIPTION?: string | null;
  shippingWeight?: string | number;
  TAGS?: unknown[];
  MANUFACTURER_INFO?: unknown;
  WARRANTY?: unknown;
  has_variants?: boolean;
  number_of_variants?: number;
}

interface ChartOption {
  id: string;
  categorySlug: string | null;
  templateKey: string;
  sizeSystem: string;
  subtype: string | null;
  basis: string;
  version: number;
  rows: { label: string; sortOrder: number }[];
}

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  type: string;
  parent: { slug: string } | null;
}

interface SizeInventoryPlan {
  sku: string;
  sizeLabel: string;
  quantity: number;
  lowStockThreshold: number;
  variantStatus: VariantStatus;
  sortOrder: number;
  sellingPrice: number | null;
  actualPrice: number | null;
}

const parsePrice = (raw: unknown): number => {
  const parsed =
    typeof raw === "number"
      ? raw
      : Number(String(raw ?? "").replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid price value: ${JSON.stringify(raw)}`);
  }
  return parsed;
};

const normalizeJson = (
  value: unknown,
): Prisma.InputJsonValue | undefined => {
  if (value === null || value === undefined) return undefined;
  return value as Prisma.InputJsonValue;
};

const normalizeOptionalText = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text || text.toLowerCase() === "null") return null;
  return text;
};

const hashSeed = (value: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const createRng = (seed: string): (() => number) => {
  let state = hashSeed(seed) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffledIndices = (count: number, rng: () => number): number[] =>
  Array.from({ length: count }, (_, index) => ({
    index,
    rank: rng(),
  }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.index);

const toVariantStatus = (quantity: number, threshold: number): VariantStatus => {
  const status = deriveStockStatus(quantity, threshold);
  if (status === "OUT_OF_STOCK") return VariantStatus.OUT_OF_STOCK;
  if (status === "LOW_STOCK") return VariantStatus.LOW_STOCK;
  return VariantStatus.IN_STOCK;
};

const loadVariants = async (
  productPath: string,
): Promise<RawVariant[]> => {
  const entries = await fs.readdir(productPath, { withFileTypes: true });
  const variants: RawVariant[] = [];
  for (const entry of [...entries].sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    if (!entry.isDirectory()) continue;
    const detailsPath = path.join(productPath, entry.name, "details.json");
    try {
      const raw = await fs.readFile(detailsPath, "utf8");
      variants.push(JSON.parse(raw) as RawVariant);
    } catch (error: any) {
      if (error?.code === "ENOENT") continue;
      throw error;
    }
  }
  return variants;
};

const pickSubtype = (
  categorySlug: string,
  title: string,
  configEntry: CategorySizeConfig,
): string | null => {
  const options = configEntry.subtypeOptions ?? [];
  if (options.length === 0) return null;

  let candidate: string | null = null;
  if (categorySlug === "belts-and-wallets") {
    candidate = /wallet/i.test(title) ? "WALLET" : "BELT";
  } else if (categorySlug === "ethnic-wear") {
    if (/lehenga/i.test(title)) candidate = "LEHANGA";
    else if (/sherwani/i.test(title)) candidate = "SHERWANI";
    else if (/pyjama|pajama|set/i.test(title)) candidate = "ETHNIC_SET";
    else candidate = "KURTA";
  } else if (categorySlug === "shorts") {
    candidate = "MEN";
  } else if (options.length === 1) {
    candidate = options[0].value;
  }

  if (!candidate || !options.some((option) => option.value === candidate)) {
    throw new Error(`Could not select size-chart subtype for "${title}"`);
  }
  return candidate;
};

const pickChart = (
  categorySlug: string,
  chartsByCategory: Map<string, ChartOption[]>,
  configEntry: CategorySizeConfig,
  subtype: string | null,
): ChartOption => {
  const charts = chartsByCategory.get(categorySlug) ?? [];
  const candidates = configEntry.subtypeOptions?.length
    ? charts.filter((chart) => chart.subtype === subtype)
    : charts;
  if (candidates.length === 0) {
    throw new Error(`No active platform size chart found for ${categorySlug}`);
  }
  return (
    candidates.find((chart) => chart.sizeSystem === configEntry.defaultSizeSystem) ??
    candidates.find((chart) => chart.sizeSystem === "ALPHA") ??
    candidates[0]
  );
};

interface ImportStats {
  dataset: string;
  store: string;
  groups: number;
  imported: number;
  skippedExisting: number;
  skippedEmpty: number;
  variants: number;
  chartGroups: number;
  nestedGroups: number;
  nestedVariants: number;
  images: number;
}

const importProduct = async (input: {
  productPath: string;
  storeId: string;
  storeSlug: string;
  category: CategoryRow;
  variants: RawVariant[];
  combine: RawCombine;
  chartsByCategory: Map<string, ChartOption[]>;
  takenSizeSkus: Set<string>;
}) => {
  const { combine, variants, storeId, storeSlug, category, productPath } = input;
  const title = String(combine.TITLE ?? "").trim();
  const slug = String(combine.SLUG ?? "").trim();
  const brand = String(combine.BRAND ?? "").trim();
  if (!title || !slug || !brand) {
    throw new Error(`Missing required combine fields in ${productPath}`);
  }

  const shippingWeight = Number(combine.shippingWeight ?? 0);
  if (!Number.isFinite(shippingWeight) || shippingWeight <= 0) {
    throw new Error(`Invalid shippingWeight in ${productPath}`);
  }

  const tags = Array.isArray(combine.TAGS)
    ? Array.from(
        new Set(
          combine.TAGS.map((tag) => String(tag).trim()).filter(Boolean),
        ),
      )
    : [];
  const variantType = normalizeOptionalText(combine.VARIANT_CATEGORY);
  const configEntry = getCategorySizeConfig(category.slug);

  let chart: ChartOption | null = null;
  let subtype: string | null = null;
  let selectedSizes: string[] = [];
  let nestedAllowed = false;
  if (configEntry) {
    subtype = pickSubtype(category.slug, title, configEntry);
    chart = pickChart(
      category.slug,
      input.chartsByCategory,
      configEntry,
      subtype,
    );
    selectedSizes = chart.rows.map((row) => row.label);
    nestedAllowed = Boolean(
      configEntry.supportsNestedSizes && chart.basis !== "PRODUCT_DIMENSIONS",
    );
  }

  const rng = createRng(`${storeSlug}|${slug}`);
  const nestedIndices = new Set<number>();
  if (nestedAllowed && chart && !isSizeVariantType(variantType)) {
    const nestedCount =
      variants.length === 1
        ? 1
        : 1 + Math.floor(rng() * (variants.length - 1));
    const order = shuffledIndices(variants.length, rng);
    for (const index of order.slice(0, nestedCount)) {
      nestedIndices.add(index);
    }
  }

  const resolved =
    chart && configEntry
      ? await resolveProductSizeConfig(storeId, category.slug, {
          useSizeChart: true,
          chartId: chart.id,
          selectedSizes,
          nestedSizeEnabled: nestedIndices.size > 0,
          subtype: subtype ?? undefined,
          templateKey: chart.templateKey,
          sizeSystem: chart.sizeSystem,
        })
      : null;

  const plannedVariantSkus = variants.map((variant, index) => {
    const sku = String(variant.SKU ?? "").trim();
    if (!sku) {
      throw new Error(`Missing SKU in ${productPath} variant ${index}`);
    }
    return sku;
  });
  for (const sku of plannedVariantSkus) {
    input.takenSizeSkus.add(sku.toUpperCase());
  }

  const variantCreateRows = variants.map((variant, index) => {
    const sku = plannedVariantSkus[index];
    const name = String(variant.NAME ?? "").trim();
    if (!name) {
      throw new Error(`Missing NAME in ${productPath} variant ${index} (${sku})`);
    }

    const actualPrice = parsePrice(variant.ACTUAL_PRICE);
    const sellingPrice = parsePrice(variant.DISCOUNTED_PRICE);
    if (sellingPrice > actualPrice) {
      throw new Error(`Selling price exceeds actual price for ${sku}`);
    }

    const returnPeriodDays = Number(variant.returnPeriodDays);
    if (![0, 7, 14].includes(returnPeriodDays)) {
      throw new Error(`Invalid returnPeriodDays for ${sku}: ${variant.returnPeriodDays}`);
    }

    const images = Array.isArray(variant.IMAGES) ? variant.IMAGES : [];
    const imageRows = images.map((image, imageIndex) => {
      if (
        !image ||
        typeof image.public_id !== "string" ||
        typeof image.url !== "string"
      ) {
        throw new Error(
          `Invalid uploaded image in ${productPath} variant ${sku} index ${imageIndex}`,
        );
      }
      return {
        publicId: image.public_id,
        url: image.url,
        isCover: imageIndex === 0,
      };
    });
    if (imageRows.length === 0) {
      throw new Error(`No uploaded images in ${productPath} variant ${sku}`);
    }

    const nestedSizeEnabled = nestedIndices.has(index);
    let quantity = 20 + Math.floor(rng() * 41);
    let sizeRows: SizeInventoryPlan[] = [];
    if (nestedSizeEnabled && chart) {
      const labels = resolved?.selectedSizes ?? selectedSizes;
      const allAvailable =
        labels.length <= 1 ? true : rng() < 0.4;
      const availableCount = allAvailable
        ? labels.length
        : 1 + Math.floor(rng() * (labels.length - 1));
      const availableIndices = new Set(
        shuffledIndices(labels.length, rng).slice(0, availableCount),
      );
      const priceVaries = rng() < 0.45;
      const step = Math.max(10, Math.round(sellingPrice * 0.05));

      sizeRows = labels.map((label, rowIndex) => {
        const available = allAvailable || availableIndices.has(rowIndex);
        const rowQuantity = available ? 5 + Math.floor(rng() * 41) : 0;
        const rowThreshold = 5;
        const sellingOverride = priceVaries
          ? sizePriceOverride(sellingPrice + step * rowIndex, sellingPrice)
          : null;
        const actualOverride = priceVaries
          ? sizePriceOverride(actualPrice + step * rowIndex, actualPrice)
          : null;
        return {
          sku: claimSizeSku(sku, label, input.takenSizeSkus),
          sizeLabel: label,
          quantity: rowQuantity,
          lowStockThreshold: rowThreshold,
          variantStatus: toVariantStatus(rowQuantity, rowThreshold),
          sortOrder: rowIndex,
          sellingPrice: sellingOverride,
          actualPrice: actualOverride,
        };
      });
      quantity = sizeRows.reduce((sum, row) => sum + row.quantity, 0);
    }

    const threshold = 5;
    return {
      sku,
      name,
      variantType,
      variantValue: normalizeOptionalText(variant.VARIANT_VALUE),
      actualPrice: new Prisma.Decimal(actualPrice),
      sellingPrice: new Prisma.Decimal(sellingPrice),
      returnPeriodDays,
      specifications: normalizeJson(variant.SPECIFICATIONS),
      status: ProductStatus.PUBLISHED,
      variantStatus: toVariantStatus(quantity, threshold),
      nestedSizeEnabled,
      images: { create: imageRows },
      inventory: {
        create: { quantity, lowStockThreshold: threshold },
      },
      sizeInventories:
        sizeRows.length > 0
          ? {
              create: sizeRows.map((row) => ({
                sku: row.sku,
                chartId: resolved?.chartId ?? chart!.id,
                sizeLabel: row.sizeLabel,
                quantity: row.quantity,
                lowStockThreshold: row.lowStockThreshold,
                variantStatus: row.variantStatus,
                sortOrder: row.sortOrder,
                sellingPrice:
                  row.sellingPrice === null
                    ? null
                    : new Prisma.Decimal(row.sellingPrice),
                actualPrice:
                  row.actualPrice === null
                    ? null
                    : new Prisma.Decimal(row.actualPrice),
              })),
            }
          : undefined,
    };
  });

  const sizeConfigCreate =
    resolved && resolved.useSizeChart
      ? {
          chartId: resolved.chartId,
          chartVersion: resolved.chartVersion,
          useSizeChart: true,
          templateKey: resolved.templateKey,
          sizeSystem: resolved.sizeSystem,
          subtype: resolved.subtype,
          selectedSizes: resolved.selectedSizes,
          nestedSizeEnabled: resolved.nestedSizeEnabled,
          chartSnapshot: resolved.chartSnapshot as Prisma.InputJsonValue,
        }
      : undefined;

  const created = await prisma.productGroup.create({
    data: {
      storeId,
      categoryId: category.id,
      title,
      slug,
      brand,
      seoTitle: combine.SEO_TITLE ? String(combine.SEO_TITLE) : title,
      seoDescription: combine.SEO_DESCRIPTION
        ? String(combine.SEO_DESCRIPTION)
        : null,
      description: combine.DESCRIPTION ? String(combine.DESCRIPTION) : null,
      shippingWeight: new Prisma.Decimal(shippingWeight),
      averageRating: 0,
      totalRatings: 0,
      totalReviews: 0,
      tags,
      manufacturer: normalizeJson(combine.MANUFACTURER_INFO),
      warranty: normalizeJson(combine.WARRANTY),
      hasVariants: variants.length > 1,
      status: ProductStatus.PUBLISHED,
      sizeConfig: sizeConfigCreate ? { create: sizeConfigCreate } : undefined,
      variants: { create: variantCreateRows },
    },
    select: {
      id: true,
      variants: {
        select: {
          id: true,
          nestedSizeEnabled: true,
          _count: { select: { images: true, sizeInventories: true } },
        },
      },
    },
  });

  return {
    created,
    variantCount: variantCreateRows.length,
    imageCount: created.variants.reduce(
      (sum, variant) => sum + variant._count.images,
      0,
    ),
    nestedVariantCount: created.variants.filter(
      (variant) => variant.nestedSizeEnabled,
    ).length,
    hasChart: Boolean(sizeConfigCreate),
  };
};

const main = async () => {
  const args = process.argv.slice(2);
  const datasetArg = args
    .find((arg) => arg.startsWith("--dataset="))
    ?.split("=")
    .slice(1)
    .join("=");
  const limitArg = args
    .find((arg) => arg.startsWith("--limit="))
    ?.split("=")[1];
  const limit = limitArg ? Number(limitArg) : undefined;
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
    throw new Error(`Invalid --limit value: ${limitArg}`);
  }

  const selectedTargets = datasetArg
    ? TARGETS.filter(
        (target) =>
          target.folder.toLowerCase() === datasetArg.toLowerCase() ||
          target.storeSlug.toLowerCase() === datasetArg.toLowerCase(),
      )
    : TARGETS;
  if (selectedTargets.length === 0) {
    throw new Error(`Unknown dataset "${datasetArg}"`);
  }

  const stores = await prisma.store.findMany({
    where: { slug: { in: TARGETS.map((target) => target.storeSlug) } },
    select: { id: true, slug: true, name: true },
  });
  const storeBySlug = new Map(stores.map((store) => [store.slug, store]));
  for (const target of TARGETS) {
    if (!storeBySlug.has(target.storeSlug)) {
      throw new Error(
        `Target store "${target.storeSlug}" not found. Run scripts/seed-fashion-stores.ts first.`,
      );
    }
  }

  const categories = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      type: true,
      parent: { select: { slug: true } },
    },
  });
  const categoryByName = new Map(
    categories.map((category) => [
      category.name.trim().toLowerCase(),
      category as CategoryRow,
    ]),
  );

  const chartRows = await prisma.sizeChart.findMany({
    where: { isPlatform: true, status: "ACTIVE" },
    select: {
      id: true,
      categorySlug: true,
      templateKey: true,
      sizeSystem: true,
      subtype: true,
      basis: true,
      version: true,
      rows: {
        select: { label: true, sortOrder: true },
        orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
      },
    },
    orderBy: { name: "asc" },
  });
  const chartsByCategory = new Map<string, ChartOption[]>();
  for (const chart of chartRows) {
    if (!chart.categorySlug) continue;
    const list = chartsByCategory.get(chart.categorySlug) ?? [];
    list.push(chart);
    chartsByCategory.set(chart.categorySlug, list);
  }

  const takenSizeSkus = await loadTakenSkus(prisma);
  const summaries: ImportStats[] = [];
  for (const target of selectedTargets) {
    const store = storeBySlug.get(target.storeSlug)!;
    const folderPath = path.join(DATA_ROOT, target.folder);
    const entries = await fs.readdir(folderPath, { withFileTypes: true });
    const allProductDirs = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));
    const productDirs = limit ? allProductDirs.slice(0, limit) : allProductDirs;

    const stats: ImportStats = {
      dataset: target.folder,
      store: store.name,
      groups: productDirs.length,
      imported: 0,
      skippedExisting: 0,
      skippedEmpty: 0,
      variants: 0,
      chartGroups: 0,
      nestedGroups: 0,
      nestedVariants: 0,
      images: 0,
    };

    for (const dirName of productDirs) {
      const productPath = path.join(folderPath, dirName);
      const combinePath = path.join(productPath, "combine.json");
      let combine: RawCombine;
      try {
        combine = JSON.parse(await fs.readFile(combinePath, "utf8"));
      } catch (error: any) {
        if (error?.code === "ENOENT") {
          console.warn(`[skip] ${target.folder}/${dirName}: missing combine.json`);
          stats.skippedEmpty += 1;
          continue;
        }
        throw error;
      }

      const variants = await loadVariants(productPath);
      if (variants.length === 0) {
        stats.skippedEmpty += 1;
        console.log(`[skip empty] ${target.folder}/${dirName}`);
        continue;
      }

      if (!combine.CATEGORY) {
        throw new Error(`Missing CATEGORY in ${combinePath}`);
      }
      const category = categoryByName.get(
        String(combine.CATEGORY).trim().toLowerCase(),
      );
      if (
        !category ||
        category.type !== "LEAF" ||
        category.parent?.slug !== target.parentCategorySlug
      ) {
        throw new Error(
          `Invalid category "${combine.CATEGORY}" for ${target.folder}/${dirName}`,
        );
      }

      const slug = String(combine.SLUG ?? "").trim();
      const existingSlug = await prisma.productGroup.findUnique({
        where: { slug },
        select: { id: true, storeId: true },
      });
      if (existingSlug) {
        if (existingSlug.storeId === store.id) {
          stats.skippedExisting += 1;
          continue;
        }
        throw new Error(
          `Slug collision for "${slug}" in ${target.folder}/${dirName}; existing store ${existingSlug.storeId}`,
        );
      }

      const result = await importProduct({
        productPath,
        storeId: store.id,
        storeSlug: store.slug,
        category,
        variants,
        combine,
        chartsByCategory,
        takenSizeSkus,
      });

      if (result.created.variants.length !== variants.length) {
        throw new Error(
          `Variant count mismatch after import for ${target.folder}/${dirName}`,
        );
      }

      stats.imported += 1;
      stats.variants += result.variantCount;
      stats.images += result.imageCount;
      if (result.hasChart) stats.chartGroups += 1;
      if (result.nestedVariantCount > 0) stats.nestedGroups += 1;
      stats.nestedVariants += result.nestedVariantCount;

      if (stats.imported % 10 === 0) {
        console.log(
          `[import] ${target.folder}: imported=${stats.imported} variants=${stats.variants} nestedGroups=${stats.nestedGroups} nestedVariants=${stats.nestedVariants} skippedExisting=${stats.skippedExisting}`,
        );
      }
    }

    summaries.push(stats);
    console.log(
      `[done] ${target.folder} -> ${store.name}: ${JSON.stringify(stats)}`,
    );
  }

  console.log("\nFASHION IMPORT SUMMARY");
  console.log(JSON.stringify({ summaries }, null, 2));
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
