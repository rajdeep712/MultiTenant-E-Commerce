import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";
import { bumpSearchCacheEpoch } from "../lib/cache.js";
import {
  STORES_COLLECTION,
  ensureTypesenseCollections,
  getProductsWriteCollection,
  typesenseClient,
} from "../lib/typesense.js";
import {
  EMBEDDING_DIMENSIONS,
  decodeEmbedding,
  encodeEmbedding,
  enrichSearchContent,
  getEmbeddingVersion,
  stringArraysEqual,
} from "./search/searchContent.js";
import { embedDocumentTexts } from "./search/embedding.service.js";

export interface ProductSearchDoc {
  id: string;
  storeId: string;
  slug: string;
  title: string;
  brand: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  searchKeywords: string[];
  variantValues: string[];
  variantText: string;
  descriptionText: string;
  skus: string[];
  embedding?: number[];
  embeddingVersion?: string;
  contentHash: string;
  minPrice: number;
  maxPrice: number;
  maxDiscount: number;
  rating: number;
  totalReviews: number;
  orderCount: number;
  storeVerified: boolean;
  hasStock: boolean;
  createdAt: number;
}

export interface StoreSearchDoc {
  id: string;
  slug: string;
  name: string;
  logo?: string;
  productCount: number;
  isActive: boolean;
}

interface ProductSearchContext {
  groupId: string;
  contentHash: string;
  embeddingInput: string;
  searchKeywords: string[];
  doc: ProductSearchDoc;
}

interface CachedEmbeddingState {
  embeddedContentHash: string | null;
  embeddingVersion: string | null;
  embeddingBytes: Uint8Array | null;
  embeddingDimensions: number | null;
}

export interface LexicalSearchSyncResult {
  eligible: boolean;
  embeddingReady: boolean;
}

export interface BatchSearchSyncResult {
  synced: number;
  deleted: number;
  embedded: number;
  pendingEmbeddingIds: string[];
}

const orderCountMap = async (groupIds: string[]): Promise<Map<string, number>> => {
  const map = new Map<string, number>();
  if (groupIds.length === 0) return map;

  const rows = await prisma.$queryRaw<{ group_id: string; units: number }[]>(
    Prisma.sql`
      SELECT
        pv."productGroupId" AS group_id,
        SUM(oi.quantity)::int AS units
      FROM "OrderItem" oi
      JOIN "Order" o ON o.id = oi."orderId"
      JOIN "ProductVariant" pv ON pv.id = oi."variantId"
      WHERE pv."productGroupId" IN (${Prisma.join(groupIds)})
        AND oi."variantId" IS NOT NULL
        AND o."paymentStatus" = 'PAID'
        AND o.status NOT IN ('CANCELLED', 'RETURNED')
      GROUP BY pv."productGroupId"
    `,
  );

  for (const row of rows) {
    map.set(row.group_id, Number(row.units) || 0);
  }
  return map;
};

const productSearchSelect = Prisma.validator<Prisma.ProductGroupInclude>()({
  category: { select: { name: true, slug: true } },
  store: {
    select: {
      id: true,
      isActive: true,
      owner: { select: { isVerified: true } },
    },
  },
  variants: {
    where: { status: "PUBLISHED" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      sku: true,
      name: true,
      variantType: true,
      variantValue: true,
      specifications: true,
      actualPrice: true,
      sellingPrice: true,
      variantStatus: true,
      inventory: { select: { availableQuantity: true } },
      sizeInventories: { select: { sku: true } },
    },
  },
});

type ProductSearchGroup = Prisma.ProductGroupGetPayload<{
  include: typeof productSearchSelect;
}>;

const mapProductSearchContext = (
  group: ProductSearchGroup,
  orderCount: number,
): ProductSearchContext | null => {
  if (
    group.status !== "PUBLISHED" ||
    !group.store.isActive ||
    group.variants.length === 0
  ) {
    return null;
  }

  const prices = group.variants
    .map((variant) => Number(variant.sellingPrice))
    .filter((price) => Number.isFinite(price));
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
  const maxDiscount = group.variants.reduce((max, variant) => {
    const actual = Number(variant.actualPrice);
    const selling = Number(variant.sellingPrice);
    const discount =
      actual > selling && actual > 0
        ? Math.round(((actual - selling) / actual) * 100)
        : 0;
    return Math.max(max, discount);
  }, 0);

  const enriched = enrichSearchContent({
    title: group.title,
    brand: group.brand,
    categoryName: group.category.name,
    tags: group.tags,
    description: group.description,
    variants: group.variants.map((variant) => ({
      name: variant.name,
      variantType: variant.variantType,
      variantValue: variant.variantValue,
      sku: variant.sku,
      sizeSkus: variant.sizeInventories.map((entry) => entry.sku),
      specifications: variant.specifications,
    })),
  });

  const hasStock = group.variants.some(
    (variant) =>
      variant.variantStatus !== "OUT_OF_STOCK" &&
      (variant.inventory?.availableQuantity ?? 0) > 0,
  );

  const doc: ProductSearchDoc = {
    id: group.id,
    storeId: group.storeId,
    slug: group.slug,
    title: group.title,
    brand: group.brand,
    categorySlug: group.category.slug,
    categoryName: group.category.name,
    tags: group.tags,
    searchKeywords: enriched.searchKeywords,
    variantValues: enriched.variantValues,
    variantText: enriched.variantText,
    descriptionText: enriched.descriptionText,
    skus: enriched.skus,
    contentHash: enriched.contentHash,
    minPrice,
    maxPrice,
    maxDiscount,
    rating: Number(group.averageRating ?? 0),
    totalReviews: Number(group.totalReviews ?? 0),
    orderCount,
    storeVerified: group.store.owner?.isVerified ?? false,
    hasStock,
    createdAt: Math.floor(group.createdAt.getTime() / 1000),
  };

  return {
    groupId: group.id,
    contentHash: enriched.contentHash,
    embeddingInput: enriched.embeddingInput,
    searchKeywords: enriched.searchKeywords,
    doc,
  };
};

const loadProductSearchContext = async (
  groupId: string,
): Promise<ProductSearchContext | null> => {
  const group = await prisma.productGroup.findUnique({
    where: { id: groupId },
    include: productSearchSelect,
  });
  if (!group) return null;
  const orderMap = await orderCountMap([groupId]);
  return mapProductSearchContext(group, orderMap.get(groupId) ?? 0);
};

export const buildProductSearchDoc = async (
  groupId: string,
): Promise<ProductSearchDoc | null> => {
  const context = await loadProductSearchContext(groupId);
  return context?.doc ?? null;
};

export async function syncProductStockFlags(groupIds: string[]): Promise<string[]> {
  const variants = await prisma.productVariant.findMany({
    where: { productGroupId: { in: groupIds }, status: "PUBLISHED" },
    select: {
      productGroupId: true,
      variantStatus: true,
      inventory: { select: { availableQuantity: true } },
    },
  });
  const inStock = new Set(variants
    .filter((variant) => variant.variantStatus !== "OUT_OF_STOCK" &&
      (variant.inventory?.availableQuantity ?? 0) > 0)
    .map((variant) => variant.productGroupId));
  const collection = typesenseClient.collections(getProductsWriteCollection());
  const missing = await Promise.all(groupIds.map(async (groupId) => {
    try {
      await collection.documents(groupId).update({ hasStock: inStock.has(groupId) });
      return null;
    } catch (error) {
      if (typeof error === "object" && error !== null && "httpStatus" in error && error.httpStatus === 404) {
        return groupId;
      }
      throw error;
    }
  }));
  await bumpSearchCacheEpoch();
  return missing.filter((groupId): groupId is string => groupId !== null);
}

const chunk = <T,>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
};

const getValidCachedEmbedding = (
  state: CachedEmbeddingState | null | undefined,
  contentHash: string,
  version: string,
): number[] | null => {
  if (
    !state ||
    !state.embeddingBytes ||
    state.embeddedContentHash !== contentHash ||
    state.embeddingVersion !== version ||
    state.embeddingDimensions !== EMBEDDING_DIMENSIONS
  ) {
    return null;
  }
  try {
    const vector = decodeEmbedding(new Uint8Array(state.embeddingBytes));
    if (
      vector.length !== EMBEDDING_DIMENSIONS ||
      !vector.every((value) => Number.isFinite(value))
    ) {
      return null;
    }
    return vector;
  } catch {
    return null;
  }
};

const withEmbedding = (
  context: ProductSearchContext,
  vector: number[] | null,
  version: string,
): ProductSearchDoc => {
  if (!vector) return context.doc;
  return {
    ...context.doc,
    embedding: vector,
    embeddingVersion: version,
  };
};

const saveEmbeddingState = async (
  groupId: string,
  contentHash: string,
  version: string,
  vector: number[],
): Promise<void> => {
  const embeddingBytes = Buffer.from(encodeEmbedding(vector));
  await prisma.productSearchState.upsert({
    where: { productGroupId: groupId },
    create: {
      productGroupId: groupId,
      embeddedContentHash: contentHash,
      embeddingVersion: version,
      embeddingBytes,
      embeddingDimensions: vector.length,
      embeddedAt: new Date(),
      lastError: null,
    },
    update: {
      embeddedContentHash: contentHash,
      embeddingVersion: version,
      embeddingBytes,
      embeddingDimensions: vector.length,
      embeddedAt: new Date(),
      lastError: null,
    },
  });
};

const markEmbeddingError = async (
  groupId: string,
  error: unknown,
): Promise<void> => {
  const message =
    error instanceof Error ? error.message : "Embedding generation failed";
  try {
    await prisma.productSearchState.upsert({
      where: { productGroupId: groupId },
      create: { productGroupId: groupId, lastError: message.slice(0, 1000) },
      update: { lastError: message.slice(0, 1000) },
    });
  } catch {
    return;
  }
};

const upsertTypesenseDoc = async (doc: ProductSearchDoc): Promise<void> => {
  await typesenseClient
    .collections(getProductsWriteCollection())
    .documents()
    .upsert(doc);
};

const importProductDocs = async (docs: ProductSearchDoc[]): Promise<void> => {
  for (const batch of chunk(docs, 100)) {
    const results = await typesenseClient
      .collections(getProductsWriteCollection())
      .documents()
      .import(batch, { action: "upsert" });
    const failures = results.filter((result) => !result.success);
    if (failures.length > 0) {
      throw new Error(
        `Typesense product batch failed for ${failures.length} documents: ${JSON.stringify(failures.slice(0, 3))}`,
      );
    }
  }
};

const deleteProductDocs = async (ids: string[]): Promise<number> => {
  let deleted = 0;
  for (const id of ids) {
    try {
      await typesenseClient
        .collections(getProductsWriteCollection())
        .documents(id)
        .delete();
      deleted += 1;
    } catch (error) {
      const status =
        typeof error === "object" && error !== null && "httpStatus" in error
          ? (error as { httpStatus?: number }).httpStatus
          : undefined;
      if (status !== 404) throw error;
    }
  }
  return deleted;
};

const syncGroupKeywordsBatch = async (
  contexts: Array<{ groupId: string; searchKeywords: string[] }>,
): Promise<void> => {
  if (contexts.length === 0) return;
  try {
    const rows = await prisma.productGroup.findMany({
      where: { id: { in: contexts.map((context) => context.groupId) } },
      select: { id: true, searchKeywords: true },
    });
    const existing = new Map(rows.map((row) => [row.id, row.searchKeywords]));
    const updates = contexts.filter((context) => {
      const current = existing.get(context.groupId);
      return !current || !stringArraysEqual(current, context.searchKeywords);
    });
    for (const batch of chunk(updates, 20)) {
      await Promise.all(
        batch.map(async (context) => {
          try {
            await prisma.productGroup.update({
              where: { id: context.groupId },
              data: { searchKeywords: context.searchKeywords },
            });
          } catch (error) {
            if (
              error instanceof Prisma.PrismaClientKnownRequestError &&
              error.code === "P2025"
            ) {
              return;
            }
            console.warn(
              `Failed to cache search keywords for product ${context.groupId}:`,
              error instanceof Error ? error.message : error,
            );
          }
        }),
      );
    }
  } catch (error) {
    console.warn(
      "Failed to update cached search keywords:",
      error instanceof Error ? error.message : error,
    );
  }
};

export const syncProductLexicalToSearch = async (
  groupId: string,
): Promise<LexicalSearchSyncResult> => {
  await ensureTypesenseCollections();
  const [context, state] = await Promise.all([
    loadProductSearchContext(groupId),
    prisma.productSearchState.findUnique({
      where: { productGroupId: groupId },
      select: {
        embeddedContentHash: true,
        embeddingVersion: true,
        embeddingBytes: true,
        embeddingDimensions: true,
      },
    }),
  ]);

  if (!context) {
    const deleted = await deleteProductDocs([groupId]);
    if (deleted > 0) await bumpSearchCacheEpoch();
    return { eligible: false, embeddingReady: true };
  }

  const version = getEmbeddingVersion();
  const vector = getValidCachedEmbedding(state, context.contentHash, version);
  await upsertTypesenseDoc(withEmbedding(context, vector, version));
  await bumpSearchCacheEpoch();
  await syncGroupKeywordsBatch([context]);
  return { eligible: true, embeddingReady: Boolean(vector) };
};

export const deleteProductFromSearch = async (groupId: string): Promise<void> => {
  await ensureTypesenseCollections();
  const deleted = await deleteProductDocs([groupId]);
  if (deleted > 0) await bumpSearchCacheEpoch();
};

export const syncProductToSearch = async (groupId: string): Promise<void> => {
  await ensureTypesenseCollections();
  const context = await loadProductSearchContext(groupId);
  if (!context) {
    const deleted = await deleteProductDocs([groupId]);
    if (deleted > 0) await bumpSearchCacheEpoch();
    return;
  }

  const version = getEmbeddingVersion();
  const state = await prisma.productSearchState.findUnique({
    where: { productGroupId: groupId },
    select: {
      embeddedContentHash: true,
      embeddingVersion: true,
      embeddingBytes: true,
      embeddingDimensions: true,
    },
  });
  const cachedVector = getValidCachedEmbedding(state, context.contentHash, version);

  await upsertTypesenseDoc(withEmbedding(context, cachedVector, version));
  await bumpSearchCacheEpoch();
  await syncGroupKeywordsBatch([context]);

  if (cachedVector) return;

  try {
    const [vector] = await embedDocumentTexts([context.embeddingInput]);
    if (!vector || vector.length !== EMBEDDING_DIMENSIONS) {
      throw new Error("LM Studio did not return a valid document embedding.");
    }
    await saveEmbeddingState(groupId, context.contentHash, version, vector);
    await upsertTypesenseDoc(withEmbedding(context, vector, version));
    await bumpSearchCacheEpoch();
  } catch (error) {
    await markEmbeddingError(groupId, error);
    throw error;
  }
};

export const syncProductsBatchToSearch = async (
  groupIds: string[],
): Promise<BatchSearchSyncResult> => {
  const uniqueIds = [...new Set(groupIds.filter(Boolean))];
  if (uniqueIds.length === 0) {
    return { synced: 0, deleted: 0, embedded: 0, pendingEmbeddingIds: [] };
  }

  await ensureTypesenseCollections();

  const groups = await prisma.productGroup.findMany({
    where: { id: { in: uniqueIds } },
    include: productSearchSelect,
  });
  const orderMap = await orderCountMap(
    groups.filter((group) => group.status === "PUBLISHED").map((group) => group.id),
  );
  const contextById = new Map<string, ProductSearchContext>();
  for (const group of groups) {
    const context = mapProductSearchContext(group, orderMap.get(group.id) ?? 0);
    if (context) contextById.set(group.id, context);
  }

  const contexts = uniqueIds
    .map((id) => contextById.get(id))
    .filter((context): context is ProductSearchContext => Boolean(context));
  const missingIds = uniqueIds.filter((id) => !contextById.has(id));
  const version = getEmbeddingVersion();

  const stateRows = contexts.length
    ? await prisma.productSearchState.findMany({
        where: { productGroupId: { in: contexts.map((context) => context.groupId) } },
        select: {
          productGroupId: true,
          embeddedContentHash: true,
          embeddingVersion: true,
          embeddingBytes: true,
          embeddingDimensions: true,
        },
      })
    : [];
  const stateById = new Map(
    stateRows.map((state) => [state.productGroupId, state]),
  );

  const docs: ProductSearchDoc[] = [];
  const missingEmbedding: ProductSearchContext[] = [];
  for (const context of contexts) {
    const cachedVector = getValidCachedEmbedding(
      stateById.get(context.groupId),
      context.contentHash,
      version,
    );
    docs.push(withEmbedding(context, cachedVector, version));
    if (!cachedVector) missingEmbedding.push(context);
  }

  if (docs.length > 0) {
    await importProductDocs(docs);
  }
  const deleted = missingIds.length > 0 ? await deleteProductDocs(missingIds) : 0;
  if (docs.length > 0 || deleted > 0) await bumpSearchCacheEpoch();
  await syncGroupKeywordsBatch(contexts);

  const embeddedDocs: ProductSearchDoc[] = [];
  const pendingEmbeddingIds: string[] = [];
  let embedded = 0;

  for (const batch of chunk(missingEmbedding, 16)) {
    try {
      const vectors = await embedDocumentTexts(
        batch.map((context) => context.embeddingInput),
      );
      if (vectors.length !== batch.length) {
        throw new Error(
          `LM Studio returned ${vectors.length} vectors for ${batch.length} products.`,
        );
      }
      for (let index = 0; index < batch.length; index += 1) {
        const context = batch[index];
        const vector = vectors[index];
        await saveEmbeddingState(
          context.groupId,
          context.contentHash,
          version,
          vector,
        );
        embeddedDocs.push(withEmbedding(context, vector, version));
        embedded += 1;
      }
    } catch (error) {
      pendingEmbeddingIds.push(...batch.map((context) => context.groupId));
      console.warn(
        "Product embedding batch failed; lexical index kept for retry:",
        error instanceof Error ? error.message : error,
      );
    }
  }

  if (embeddedDocs.length > 0) {
    await importProductDocs(embeddedDocs);
    await bumpSearchCacheEpoch();
  }

  return {
    synced: contexts.length,
    deleted,
    embedded,
    pendingEmbeddingIds,
  };
};

export const syncStoreToSearch = async (storeId: string): Promise<void> => {
  await ensureTypesenseCollections();
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, slug: true, name: true, logo: true, isActive: true },
  });

  if (!store || !store.isActive) {
    await deleteStoreDoc(storeId);
    return;
  }

  const productCount = await prisma.productGroup.count({
    where: {
      storeId,
      status: "PUBLISHED",
      variants: { some: { status: "PUBLISHED" } },
    },
  });

  const doc: StoreSearchDoc = {
    id: store.id,
    slug: store.slug,
    name: store.name,
    productCount,
    isActive: store.isActive,
  };
  if (store.logo) doc.logo = store.logo;

  await typesenseClient
    .collections(STORES_COLLECTION)
    .documents()
    .upsert(doc);
};

const deleteStoreDoc = async (storeId: string): Promise<void> => {
  try {
    await typesenseClient
      .collections(STORES_COLLECTION)
      .documents(storeId)
      .delete();
  } catch (error) {
    const status =
      typeof error === "object" && error !== null && "httpStatus" in error
        ? (error as { httpStatus?: number }).httpStatus
        : undefined;
    if (status !== 404) throw error;
  }
};

export const syncStoreProductsVerification = async (
  storeId: string,
): Promise<void> => {
  const groups = await prisma.productGroup.findMany({
    where: { storeId, status: "PUBLISHED" },
    select: { id: true },
  });
  const result = await syncProductsBatchToSearch(groups.map((group) => group.id));
  if (result.pendingEmbeddingIds.length > 0) {
    console.warn(
      `Store ${storeId}: ${result.pendingEmbeddingIds.length} products still need embeddings.`,
    );
  }
};
