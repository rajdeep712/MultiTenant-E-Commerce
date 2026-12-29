import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";

import prisma from "../db/prisma.js";
import { productImportQueue } from "../queues/productImport.queue.js";
import { createProduct } from "./product.service.js";
import { syncProductCacheBatch } from "./product-cache.service.js";
import { queueStoreRatingRecompute } from "./storeRating.service.js";
import { parseProductCsv, type ImportGroup } from "../utils/productImportCsv.js";
import { createProductSchema } from "../utils/productSchema.js";
import { readImageZip } from "../utils/zip.js";
import { AppError } from "../utils/appError.js";

const STORAGE_ROOT = path.resolve(process.cwd(), "storage", "bulk-imports");
const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_ERRORS = 100;

const importDir = (importId: string) => path.join(STORAGE_ROOT, importId);

const categoryKey = (name: string) => name.trim().toLowerCase();

interface CategoryLookup {
  byPath: Map<string, string>;
  byName: Map<string, string>;
}

const buildCategoryLookup = async (): Promise<CategoryLookup> => {
  const categories = await prisma.category.findMany({
    where: { type: "LEAF" },
    select: {
      id: true,
      name: true,
      type: true,
      parent: { select: { name: true } },
    },
  });

  const byPath = new Map<string, string>();
  const byName = new Map<string, string>();

  // Leaf categories win over group categories with the same name.
  categories.sort((a, b) => (a.type === b.type ? 0 : a.type === "LEAF" ? -1 : 1));

  for (const category of categories) {
    if (category.parent?.name) {
      byPath.set(
        `${categoryKey(category.parent.name)} > ${categoryKey(category.name)}`,
        category.id,
      );
      byPath.set(
        `${categoryKey(category.parent.name)}/${categoryKey(category.name)}`,
        category.id,
      );
    }
    if (!byName.has(categoryKey(category.name))) {
      byName.set(categoryKey(category.name), category.id);
    }
  }

  return { byPath, byName };
};

const resolveCategoryId = (lookup: CategoryLookup, value: string) => {
  const normalised = categoryKey(value).replace(/\s*\/\s*/g, "/");
  return (
    lookup.byPath.get(normalised) ??
    lookup.byPath.get(normalised.replace(/\//g, " > ")) ??
    lookup.byName.get(normalised) ??
    null
  );
};

const groupToProductInput = (
  group: ImportGroup,
  categoryId: string,
): Record<string, unknown> => {
  const hasVariants =
    group.variants.length > 1 ||
    group.variants.some((variant) => variant.variantType || variant.variantValue);

  const variants = group.variants.map((variant) => ({
    variantType: variant.variantType,
    variantValue: variant.variantValue,
    name: "",
    sku: variant.sku,
    actualPrice: variant.actualPrice,
    sellingPrice: variant.sellingPrice,
    returnPeriodDays: variant.returnPeriodDays,
    specifications: variant.specifications,
    variantStatus: variant.variantStatus,
    quantity: variant.quantity,
    lowStockThreshold: variant.lowStockThreshold,
    imageCount: variant.images.length,
  }));

  return {
    title: group.title,
    brand: group.brand,
    categoryId,
    description: group.description,
    shippingWeight: Number.isFinite(group.shippingWeight) ? group.shippingWeight : 0,
    tags: group.tags,
    seoTitle: group.seoTitle,
    seoDescription: group.seoDescription,
    manufacturer: group.manufacturer,
    warranty: group.warranty,
    hasVariants,
    status: group.status,
    singleVariant: hasVariants ? undefined : variants[0],
    variants: hasVariants ? variants : [],
  };
};

export interface BulkImportUpload {
  storeId: string;
  userId?: string;
  csv: { name: string; buffer: Buffer };
  imagesZip?: { name: string; buffer: Buffer };
}

export const createBulkImport = async (upload: BulkImportUpload) => {
  if (upload.csv.buffer.length > MAX_CSV_BYTES) {
    throw new AppError("The CSV file is larger than 5 MB.", "CSV_TOO_LARGE", 400);
  }

  const csvText = upload.csv.buffer.toString("utf8");
  const { totalRows } = parseProductCsv(csvText);

  const importId = randomUUID();
  const dir = importDir(importId);

  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "products.csv"), upload.csv.buffer);

  if (upload.imagesZip) {
    await fs.writeFile(path.join(dir, "images.zip"), upload.imagesZip.buffer);
  }

  const record = await prisma.bulkProductImport.create({
    data: {
      id: importId,
      storeId: upload.storeId,
      userId: upload.userId ?? null,
      status: "QUEUED",
      fileName: upload.csv.name.slice(0, 200),
      totalRows,
    },
  });

  await productImportQueue.add("import-products", { importId });

  return record;
};

export const listBulkImports = async (storeId: string, limit = 10) => {
  const rows = await prisma.bulkProductImport.findMany({
    where: { storeId },
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(limit, 1), 50),
  });

  return rows;
};

export const getBulkImport = async (storeId: string, importId: string) =>
  prisma.bulkProductImport.findFirst({
    where: { id: importId, storeId },
  });

/**
 * Runs inside the BullMQ worker. The CSV and ZIP are read from disk, so the
 * API process does not hold them in memory while the job waits in the queue.
 */
export const processBulkImport = async (importId: string) => {
  const record = await prisma.bulkProductImport.findUnique({
    where: { id: importId },
  });

  if (!record) return;

  if (record.status === "PROCESSING" || record.status === "COMPLETED") {
    return;
  }

  const dir = importDir(importId);
  const errors: { handle: string; message: string }[] = [];
  const addError = (handle: string, message: string) => {
    if (errors.length < MAX_ERRORS) errors.push({ handle, message });
  };

  let createdCount = 0;
  let failedCount = 0;
  let imageCount = 0;
  let processedRows = 0;
  const createdGroupIds: string[] = [];

  try {
    await prisma.bulkProductImport.update({
      where: { id: importId },
      data: { status: "PROCESSING", completedAt: null },
    });

    const [csvText, zipBuffer] = await Promise.all([
      fs.readFile(path.join(dir, "products.csv"), "utf8"),
      fs
        .readFile(path.join(dir, "images.zip"))
        .catch(() => null as Buffer | null),
    ]);

    const { groups } = parseProductCsv(csvText);
    const images = zipBuffer ? readImageZip(zipBuffer) : null;
    imageCount = images?.files.size ?? 0;

    const lookup = await buildCategoryLookup();

    for (let index = 0; index < groups.length; index++) {
      const group = groups[index];
      processedRows += group.variants.length;

      try {
        const categoryId = resolveCategoryId(lookup, group.category);

        if (!categoryId) {
          failedCount += 1;
          addError(group.handle, `Category not found: ${group.category}`);
          continue;
        }

        const input = groupToProductInput(group, categoryId);
        const parsed = createProductSchema.safeParse(input);

        if (!parsed.success) {
          failedCount += 1;
          const issue = parsed.error.issues[0];
          addError(
            group.handle,
            issue ? `${issue.path.join(".")}: ${issue.message}` : "Invalid data.",
          );
          continue;
        }

        const filesByVariant = group.variants.map((variant) => {
          const files: Express.Multer.File[] = [];

          for (const name of variant.images) {
            const file = images?.files.get(path.basename(name).toLowerCase());
            if (!file) {
              addError(group.handle, `Image not found in the ZIP: ${name}`);
              continue;
            }
            files.push({ buffer: file } as Express.Multer.File);
          }

          return files;
        });

        const result = await createProduct(
          record.storeId,
          parsed.data,
          filesByVariant,
          { skipCacheInvalidation: true },
        );

        if (!result.success) {
          failedCount += 1;
          addError(group.handle, result.message || "Could not create the product.");
          continue;
        }

        createdCount += 1;
        const createdId = (
          result.data as { id?: string } | null | undefined
        )?.id;
        if (createdId) createdGroupIds.push(createdId);
      } catch (error) {
        failedCount += 1;
        addError(
          group.handle,
          error instanceof Error ? error.message : "Could not create the product.",
        );
      }

      if ((index + 1) % 5 === 0) {
        await prisma.bulkProductImport.update({
          where: { id: importId },
          data: {
            processedRows,
            createdCount,
            failedCount,
            imageCount,
          },
        });
      }
    }

    const status =
      createdCount === 0 && failedCount > 0
        ? "FAILED"
        : failedCount > 0
          ? "PARTIAL"
          : "COMPLETED";

    await prisma.bulkProductImport.update({
      where: { id: importId },
      data: {
        status,
        processedRows,
        createdCount,
        failedCount,
        imageCount,
        errors: errors.length > 0 ? errors : undefined,
        completedAt: new Date(),
      },
    });
  } catch (error) {
    await prisma.bulkProductImport.update({
      where: { id: importId },
      data: {
        status: "FAILED",
        createdCount,
        failedCount: Math.max(failedCount, 1),
        imageCount,
        errors: [
          ...errors,
          {
            handle: "-",
            message:
              error instanceof Error ? error.message : "The import failed.",
          },
        ].slice(0, MAX_ERRORS),
        completedAt: new Date(),
      },
    });

    throw error;
  } finally {
    try {
      if (createdGroupIds.length > 0) {
        await syncProductCacheBatch(createdGroupIds);
        queueStoreRatingRecompute(record.storeId, "products_imported");
      }
    } finally {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => undefined);
    }
  }
};
