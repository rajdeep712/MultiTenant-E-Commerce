import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";
import { PRODUCTS_COLLECTION, STORES_COLLECTION, ensureTypesenseCollections, typesenseClient, } from "../lib/typesense.js";
const orderCountMap = async (groupIds) => {
    const map = new Map();
    if (groupIds.length === 0)
        return map;
    const rows = await prisma.$queryRaw(Prisma.sql `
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
    `);
    for (const row of rows) {
        map.set(row.group_id, Number(row.units) || 0);
    }
    return map;
};
const productSearchSelect = Prisma.validator()({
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
            variantValue: true,
            actualPrice: true,
            sellingPrice: true,
            variantStatus: true,
            inventory: { select: { quantity: true } },
        },
    },
});
const mapProductSearchDoc = (group, orderCount) => {
    if (group.status !== "PUBLISHED" ||
        !group.store.isActive ||
        group.variants.length === 0) {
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
        const discount = actual > selling && actual > 0
            ? Math.round(((actual - selling) / actual) * 100)
            : 0;
        return Math.max(max, discount);
    }, 0);
    const variantValues = [
        ...new Set(group.variants
            .map((variant) => variant.variantValue?.trim())
            .filter((value) => Boolean(value))),
    ];
    const skus = [
        ...new Set(group.variants.map((variant) => variant.sku).filter(Boolean)),
    ];
    const hasStock = group.variants.some((variant) => variant.variantStatus !== "OUT_OF_STOCK" &&
        (variant.inventory?.quantity ?? 0) > 0);
    return {
        id: group.id,
        storeId: group.storeId,
        slug: group.slug,
        title: group.title,
        brand: group.brand,
        categorySlug: group.category.slug,
        categoryName: group.category.name,
        tags: group.tags,
        variantValues,
        skus,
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
};
export const buildProductSearchDoc = async (groupId) => {
    const group = await prisma.productGroup.findUnique({
        where: { id: groupId },
        include: productSearchSelect,
    });
    if (!group)
        return null;
    const orderMap = await orderCountMap([groupId]);
    return mapProductSearchDoc(group, orderMap.get(groupId) ?? 0);
};
const chunk = (items, size) => {
    const chunks = [];
    for (let index = 0; index < items.length; index += size) {
        chunks.push(items.slice(index, index + size));
    }
    return chunks;
};
const deleteProductDocs = async (ids) => {
    for (const id of ids) {
        try {
            await typesenseClient
                .collections(PRODUCTS_COLLECTION)
                .documents(id)
                .delete();
        }
        catch (error) {
            const status = typeof error === "object" && error !== null && "httpStatus" in error
                ? error.httpStatus
                : undefined;
            if (status !== 404)
                throw error;
        }
    }
};
export const deleteProductFromSearch = async (groupId) => {
    await deleteProductDocs([groupId]);
};
export const syncProductToSearch = async (groupId) => {
    await ensureTypesenseCollections();
    const doc = await buildProductSearchDoc(groupId);
    if (!doc) {
        await deleteProductDocs([groupId]);
        return;
    }
    await typesenseClient
        .collections(PRODUCTS_COLLECTION)
        .documents()
        .upsert(doc);
};
export const syncProductsBatchToSearch = async (groupIds) => {
    const uniqueIds = [...new Set(groupIds.filter(Boolean))];
    if (uniqueIds.length === 0)
        return { synced: 0, deleted: 0 };
    await ensureTypesenseCollections();
    const groups = await prisma.productGroup.findMany({
        where: { id: { in: uniqueIds } },
        include: productSearchSelect,
    });
    const orderMap = await orderCountMap(groups.filter((group) => group.status === "PUBLISHED").map((group) => group.id));
    const docById = new Map();
    for (const group of groups) {
        const doc = mapProductSearchDoc(group, orderMap.get(group.id) ?? 0);
        if (doc)
            docById.set(group.id, doc);
    }
    const docs = uniqueIds
        .map((id) => docById.get(id))
        .filter((doc) => Boolean(doc));
    const missingIds = uniqueIds.filter((id) => !docById.has(id));
    for (const batch of chunk(docs, 100)) {
        const results = await typesenseClient
            .collections(PRODUCTS_COLLECTION)
            .documents()
            .import(batch, { action: "upsert" });
        const failures = results.filter((result) => !result.success);
        if (failures.length > 0) {
            console.error("Typesense product batch failures", failures.slice(0, 5));
        }
    }
    if (missingIds.length > 0) {
        await deleteProductDocs(missingIds);
    }
    return { synced: docs.length, deleted: missingIds.length };
};
export const syncStoreToSearch = async (storeId) => {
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
    const doc = {
        id: store.id,
        slug: store.slug,
        name: store.name,
        productCount,
        isActive: store.isActive,
    };
    if (store.logo)
        doc.logo = store.logo;
    await typesenseClient
        .collections(STORES_COLLECTION)
        .documents()
        .upsert(doc);
};
const deleteStoreDoc = async (storeId) => {
    try {
        await typesenseClient
            .collections(STORES_COLLECTION)
            .documents(storeId)
            .delete();
    }
    catch (error) {
        const status = typeof error === "object" && error !== null && "httpStatus" in error
            ? error.httpStatus
            : undefined;
        if (status !== 404)
            throw error;
    }
};
export const syncStoreProductsVerification = async (storeId) => {
    const groups = await prisma.productGroup.findMany({
        where: { storeId, status: "PUBLISHED" },
        select: { id: true },
    });
    await syncProductsBatchToSearch(groups.map((group) => group.id));
};
