import Typesense from "typesense";
import type { Client as TypesenseClient } from "typesense";
import { EMBEDDING_DIMENSIONS } from "../services/search/searchContent.js";

const host = process.env.TYPESENSE_HOST ?? "localhost";
const port = Number(process.env.TYPESENSE_PORT ?? "8108");
const protocol = process.env.TYPESENSE_PROTOCOL ?? "http";
const apiKey = process.env.TYPESENSE_API_KEY ?? "";

export const PRODUCTS_COLLECTION = "products";
export const PRODUCTS_V2_COLLECTION = "products_v2";
export const STORES_COLLECTION = "stores";

export const getProductsWriteCollection = (): string =>
  process.env.TYPESENSE_PRODUCTS_WRITE_COLLECTION?.trim() || PRODUCTS_COLLECTION;

const shouldSkipProductsAliasInit = (): boolean =>
  process.env.TYPESENSE_SKIP_PRODUCTS_ALIAS_INIT === "true";

export const typesenseClient: TypesenseClient = new Typesense.Client({
  nodes: [
    {
      host,
      port: Number.isFinite(port) ? port : 8108,
      protocol,
    },
  ],
  apiKey,
  connectionTimeoutSeconds: 3,
  numRetries: 1,
  retryIntervalSeconds: 0.2,
});

const productsSchema = {
  name: PRODUCTS_V2_COLLECTION,
  fields: [
    { name: "id", type: "string" },
    { name: "storeId", type: "string", facet: true },
    { name: "slug", type: "string" },
    { name: "title", type: "string" },
    { name: "brand", type: "string", facet: true },
    { name: "categorySlug", type: "string", facet: true },
    { name: "categoryName", type: "string" },
    { name: "tags", type: "string[]", optional: true },
    { name: "searchKeywords", type: "string[]", optional: true },
    { name: "variantValues", type: "string[]", optional: true },
    { name: "variantText", type: "string", optional: true },
    { name: "descriptionText", type: "string", optional: true },
    { name: "skus", type: "string[]", optional: true },
    {
      name: "embedding",
      type: "float[]",
      optional: true,
      num_dim: EMBEDDING_DIMENSIONS,
      vec_dist: "cosine",
    },
    { name: "embeddingVersion", type: "string", optional: true, index: false },
    { name: "contentHash", type: "string", optional: true, index: false },
    { name: "minPrice", type: "float", sort: true, facet: true },
    { name: "maxPrice", type: "float", sort: true, facet: true },
    { name: "maxDiscount", type: "int32", sort: true },
    { name: "rating", type: "float", sort: true },
    { name: "totalReviews", type: "int32" },
    { name: "orderCount", type: "int32", sort: true },
    { name: "storeVerified", type: "bool", facet: true },
    { name: "hasStock", type: "bool", facet: true },
    { name: "createdAt", type: "int64", sort: true },
  ],
  default_sorting_field: "orderCount",
  token_separators: ["-", "/", "_"],
  symbols_to_index: ["+", "&"],
};

const storesSchema = {
  name: STORES_COLLECTION,
  fields: [
    { name: "id", type: "string" },
    { name: "slug", type: "string" },
    { name: "name", type: "string" },
    { name: "logo", type: "string", optional: true, index: false },
    { name: "productCount", type: "int32", sort: true },
    { name: "isActive", type: "bool", facet: true },
  ],
  default_sorting_field: "productCount",
};

const getErrorStatus = (error: unknown): number | undefined =>
  typeof error === "object" && error !== null && "httpStatus" in error
    ? (error as { httpStatus?: number }).httpStatus
    : undefined;

const isNotFound = (error: unknown): boolean => getErrorStatus(error) === 404;

const ensureCollection = async (schema: {
  name: string;
  fields: unknown[];
}): Promise<void> => {
  try {
    await typesenseClient.collections(schema.name).retrieve();
  } catch (error) {
    if (!isNotFound(error)) throw error;
    try {
      await typesenseClient.collections().create(schema as never);
    } catch (createError) {
      if (getErrorStatus(createError) !== 409) throw createError;
    }
  }
};

export const ensureProductsV2Collection = async (): Promise<void> => {
  await ensureCollection(productsSchema as { name: string; fields: unknown[] });
};

export const deleteLegacyProductsCollectionIfPresent = async (): Promise<boolean> => {
  const aliases = await typesenseClient.aliases().retrieve();
  if ((aliases.aliases ?? []).some((alias) => alias.name === PRODUCTS_COLLECTION)) {
    return false;
  }
  try {
    await typesenseClient.collections(PRODUCTS_COLLECTION).retrieve();
  } catch (error) {
    if (isNotFound(error)) return false;
    throw error;
  }
  await typesenseClient.collections(PRODUCTS_COLLECTION).delete();
  return true;
};

export const upsertProductsAlias = async (): Promise<void> => {
  await ensureProductsV2Collection();
  await typesenseClient.aliases().upsert(PRODUCTS_COLLECTION, {
    collection_name: PRODUCTS_V2_COLLECTION,
  });
};

const initializeTypesenseCollections = async (): Promise<void> => {
  await ensureCollection(productsSchema as { name: string; fields: unknown[] });
  await ensureCollection(storesSchema as { name: string; fields: unknown[] });

  if (shouldSkipProductsAliasInit()) return;

  const aliases = await typesenseClient.aliases().retrieve();
  const productsAlias = (aliases.aliases ?? []).find(
    (alias) => alias.name === PRODUCTS_COLLECTION,
  );

  if (productsAlias) {
    if (productsAlias.collection_name !== PRODUCTS_V2_COLLECTION) {
      await typesenseClient.aliases().upsert(PRODUCTS_COLLECTION, {
        collection_name: PRODUCTS_V2_COLLECTION,
      });
    }
    return;
  }

  let legacyExists = false;
  try {
    await typesenseClient.collections(PRODUCTS_COLLECTION).retrieve();
    legacyExists = true;
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }

  if (legacyExists) {
    throw new Error(
      "Typesense has a legacy concrete 'products' collection. Run `npm run sync:typesense -- --cutover` to build products_v2 and switch the alias.",
    );
  }

  await typesenseClient.aliases().upsert(PRODUCTS_COLLECTION, {
    collection_name: PRODUCTS_V2_COLLECTION,
  });
};

let collectionsReady: Promise<void> | null = null;

export function ensureTypesenseCollections(): Promise<void> {
  if (!collectionsReady) {
    collectionsReady = initializeTypesenseCollections().catch((error) => {
      collectionsReady = null;
      throw error;
    });
  }
  return collectionsReady;
}
