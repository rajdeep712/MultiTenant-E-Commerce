import Typesense from "typesense";
const host = process.env.TYPESENSE_HOST ?? "localhost";
const port = Number(process.env.TYPESENSE_PORT ?? "8108");
const protocol = process.env.TYPESENSE_PROTOCOL ?? "http";
const apiKey = process.env.TYPESENSE_API_KEY ?? "";
export const PRODUCTS_COLLECTION = "products";
export const STORES_COLLECTION = "stores";
export const typesenseClient = new Typesense.Client({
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
    name: PRODUCTS_COLLECTION,
    fields: [
        { name: "id", type: "string" },
        { name: "storeId", type: "string", facet: true },
        { name: "slug", type: "string" },
        { name: "title", type: "string" },
        { name: "brand", type: "string", facet: true },
        { name: "categorySlug", type: "string", facet: true },
        { name: "categoryName", type: "string" },
        { name: "tags", type: "string[]", optional: true },
        { name: "variantValues", type: "string[]", optional: true },
        { name: "skus", type: "string[]", optional: true },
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
const isNotFound = (error) => typeof error === "object" &&
    error !== null &&
    "httpStatus" in error &&
    error.httpStatus === 404;
const initializeTypesenseCollections = async () => {
    const schemas = [productsSchema, storesSchema];
    for (const schema of schemas) {
        try {
            await typesenseClient.collections(schema.name).retrieve();
        }
        catch (error) {
            if (!isNotFound(error))
                throw error;
            await typesenseClient.collections().create(schema);
        }
    }
};
let collectionsReady = null;
export function ensureTypesenseCollections() {
    if (!collectionsReady) {
        collectionsReady = initializeTypesenseCollections().catch((error) => {
            collectionsReady = null;
            throw error;
        });
    }
    return collectionsReady;
}
