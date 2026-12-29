import "dotenv/config";
import fs from "fs/promises";
import path from "path";
import prisma from "../src/db/prisma.js";
import { Prisma } from "../generated/prisma/index.js";
import { ProductStatus, VariantStatus } from "../generated/prisma/client.js";

const DATA_ROOT =
  process.env.DATASET_ROOT ?? "C:/Users/rajde/Documents/LANGGRAPH/DATA";

interface ImportTarget {
  folder: string;
  storeSlug: string;
}

const TARGETS: ImportTarget[] = [
  { folder: "Books", storeSlug: "paper-and-quill" },
  { folder: "Beauty", storeSlug: "glow-beauty" },
  { folder: "Home", storeSlug: "home-essentials" },
  { folder: "Toys & baby care", storeSlug: "tiny-tots-toys" },
  { folder: "Auto Accessories", storeSlug: "auto-accessories-hub" },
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
  AVERAGE_RATING?: number | null;
  TOTAL_RATINGS?: number | null;
  TOTAL_REVIEWS?: number | null;
  TAGS?: unknown[];
  MANUFACTURER_INFO?: unknown;
  WARRANTY?: unknown;
  has_variants?: boolean;
  number_of_variants?: number;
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

const loadVariants = async (
  productPath: string,
): Promise<{ folder: string; data: RawVariant }[]> => {
  const entries = await fs.readdir(productPath, { withFileTypes: true });
  const variants: { folder: string; data: RawVariant }[] = [];
  for (const entry of [...entries].sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    if (!entry.isDirectory()) continue;
    const detailsPath = path.join(productPath, entry.name, "details.json");
    try {
      const raw = await fs.readFile(detailsPath, "utf8");
      variants.push({ folder: entry.name, data: JSON.parse(raw) as RawVariant });
    } catch (error: any) {
      if (error?.code === "ENOENT") continue;
      throw error;
    }
  }
  return variants;
};

interface ImportStats {
  dataset: string;
  store: string;
  groups: number;
  imported: number;
  skippedExisting: number;
  skippedDuplicate: number;
  skippedEmpty: number;
  images: number;
}

const importProduct = async (input: {
  productPath: string;
  storeId: string;
  categoryId: string;
  variants: RawVariant[];
  combine: RawCombine;
}) => {
  const { combine, variants, storeId, categoryId, productPath } = input;
  const title = String(combine.TITLE ?? "").trim();
  const slug = String(combine.SLUG ?? "").trim();
  const brand = String(combine.BRAND ?? "").trim();
  if (!title || !slug || !brand) {
    throw new Error(`Missing required combine fields in ${productPath}`);
  }

  const rawWeight = Number(combine.shippingWeight ?? 0);
  const shippingWeight = Number.isFinite(rawWeight) ? rawWeight : 0;
  const tags = Array.isArray(combine.TAGS)
    ? Array.from(
        new Set(
          combine.TAGS.map((tag) => String(tag).trim()).filter(Boolean),
        ),
      )
    : [];
  const variantType =
    combine.VARIANT_CATEGORY === null ||
    combine.VARIANT_CATEGORY === undefined ||
    String(combine.VARIANT_CATEGORY).trim() === ""
      ? null
      : String(combine.VARIANT_CATEGORY).trim();

  const variantRows = variants.map((variant, index) => {
    const sku = String(variant.SKU ?? "").trim();
    const name = String(variant.NAME ?? "").trim();
    if (!sku || !name) {
      throw new Error(
        `Missing SKU or NAME in ${productPath} variant ${index}`,
      );
    }
    const returnCandidate = Number(variant.returnPeriodDays);
    const returnPeriodDays = [0, 7, 14].includes(returnCandidate)
      ? returnCandidate
      : 7;
    const variantValueRaw = variant.VARIANT_VALUE;
    const variantValue =
      variantValueRaw === null ||
      variantValueRaw === undefined ||
      String(variantValueRaw).trim() === ""
        ? null
        : String(variantValueRaw).trim();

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

    return {
      sku,
      name,
      variantType,
      variantValue,
      actualPrice: new Prisma.Decimal(parsePrice(variant.ACTUAL_PRICE)),
      sellingPrice: new Prisma.Decimal(parsePrice(variant.DISCOUNTED_PRICE)),
      returnPeriodDays,
      specifications: normalizeJson(variant.SPECIFICATIONS),
      status: ProductStatus.PUBLISHED,
      variantStatus: VariantStatus.IN_STOCK,
      images: { create: imageRows },
      inventory: {
        create: { quantity: 50, lowStockThreshold: 5 },
      },
    };
  });

  return prisma.productGroup.create({
    data: {
      storeId,
      categoryId,
      title,
      slug,
      brand,
      seoTitle: combine.SEO_TITLE ? String(combine.SEO_TITLE) : title,
      seoDescription: combine.SEO_DESCRIPTION
        ? String(combine.SEO_DESCRIPTION)
        : null,
      description: combine.DESCRIPTION ? String(combine.DESCRIPTION) : null,
      shippingWeight: new Prisma.Decimal(shippingWeight),
      averageRating: Number(combine.AVERAGE_RATING ?? 0) || 0,
      totalRatings: Math.max(0, Number(combine.TOTAL_RATINGS ?? 0) || 0),
      totalReviews: Math.max(0, Number(combine.TOTAL_REVIEWS ?? 0) || 0),
      tags,
      manufacturer: normalizeJson(combine.MANUFACTURER_INFO),
      warranty: normalizeJson(combine.WARRANTY),
      hasVariants: variants.length > 1,
      status: ProductStatus.PUBLISHED,
      variants: { create: variantRows },
    },
    select: {
      id: true,
      variants: { select: { id: true, _count: { select: { images: true } } } },
    },
  });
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
        (target) => target.folder.toLowerCase() === datasetArg.toLowerCase(),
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
      throw new Error(`Target store "${target.storeSlug}" not found`);
    }
  }

  const categories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true },
  });
  const categoryByName = new Map(
    categories.map((category) => [category.name.trim().toLowerCase(), category]),
  );

  const summaries: ImportStats[] = [];

  for (const target of selectedTargets) {
    const store = storeBySlug.get(target.storeSlug)!;
    const folderPath = path.join(DATA_ROOT, target.folder);
    const entries = await fs.readdir(folderPath, { withFileTypes: true });
    const allProductDirs = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));
    const productDirs = limit
      ? allProductDirs.slice(0, limit)
      : allProductDirs;

    const stats: ImportStats = {
      dataset: target.folder,
      store: store.name,
      groups: productDirs.length,
      imported: 0,
      skippedExisting: 0,
      skippedDuplicate: 0,
      skippedEmpty: 0,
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

      const loadedVariants = await loadVariants(productPath);
      const variants = loadedVariants.map((entry) => entry.data);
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
      if (!category) {
        throw new Error(
          `Category "${combine.CATEGORY}" not found for ${target.folder}/${dirName}`,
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

      const skus = variants
        .map((variant) => String(variant.SKU ?? "").trim())
        .filter(Boolean);
      if (skus.length !== variants.length) {
        throw new Error(`Missing SKU in ${target.folder}/${dirName}`);
      }
      const existingVariantCount = await prisma.productVariant.count({
        where: {
          sku: { in: skus },
          productGroup: { storeId: store.id },
        },
      });
      if (existingVariantCount > 0) {
        stats.skippedDuplicate += 1;
        console.log(
          `[skip duplicate SKU] ${target.folder}/${dirName}: ${skus[0]}`,
        );
        continue;
      }

      const created = await importProduct({
        productPath,
        storeId: store.id,
        categoryId: category.id,
        variants,
        combine,
      });
      const imageCount = created.variants.reduce(
        (sum, variant) => sum + variant._count.images,
        0,
      );
      stats.images += imageCount;

      // Verify that all variants and images were inserted before counting success.
      if (created.variants.length !== variants.length) {
        throw new Error(
          `Variant count mismatch after import for ${target.folder}/${dirName}`,
        );
      }
      stats.imported += 1;
      if (stats.imported % 10 === 0) {
        console.log(
          `[import] ${target.folder}: imported=${stats.imported} skippedExisting=${stats.skippedExisting} skippedDuplicate=${stats.skippedDuplicate} skippedEmpty=${stats.skippedEmpty}`,
        );
      }
    }

    summaries.push(stats);
    console.log(
      `[done] ${target.folder} -> ${store.name}: ${JSON.stringify(stats)}`,
    );
  }

  const totals = summaries.reduce(
    (acc, stats) => ({
      groups: acc.groups + stats.groups,
      imported: acc.imported + stats.imported,
      skippedExisting: acc.skippedExisting + stats.skippedExisting,
      skippedDuplicate: acc.skippedDuplicate + stats.skippedDuplicate,
      skippedEmpty: acc.skippedEmpty + stats.skippedEmpty,
      images: acc.images + stats.images,
    }),
    {
      groups: 0,
      imported: 0,
      skippedExisting: 0,
      skippedDuplicate: 0,
      skippedEmpty: 0,
      images: 0,
    },
  );

  console.log("\nIMPORT SUMMARY");
  console.log(JSON.stringify({ totals, summaries }, null, 2));
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
