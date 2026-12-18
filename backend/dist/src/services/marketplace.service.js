import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";
import { cacheGetJson, cacheMGetJson, cachePipelineSet, cacheSetJson, cacheSoftGetOrRevalidate, } from "../lib/cache.js";
import { PRODUCTS_COLLECTION, STORES_COLLECTION, typesenseClient, } from "../lib/typesense.js";
import { CACHE_TTL, catalogKeys } from "./catalog-cache.service.js";
const DEFAULT_LIMIT = 16;
const MAX_LIMIT = 48;
const SUGGEST_DEFAULT_LIMIT = 8;
const SUGGEST_MAX_LIMIT = 12;
const toHttps = (url) => url ? url.replace(/^http:\/\//, "https://") : null;
const round2 = (n) => Math.round(n * 100) / 100;
const discountPercent = (actual, selling) => actual > selling && actual > 0
    ? Math.round(((actual - selling) / actual) * 100)
    : 0;
export const MARKETPLACE_SEARCH_SORTS = [
    "relevance",
    "popularity",
    "price-asc",
    "price-desc",
    "newest",
];
const SEARCH_SORT_MAP = {
    relevance: "_text_match:desc,orderCount:desc",
    popularity: "orderCount:desc,rating:desc",
    "price-asc": "minPrice:asc",
    "price-desc": "maxPrice:desc",
    newest: "createdAt:desc",
};
const encodeFeedCursor = (createdAt, id) => Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id })).toString("base64url");
const decodeFeedCursor = (raw) => {
    if (!raw)
        return null;
    try {
        const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
        if (typeof parsed.createdAt === "string" &&
            !Number.isNaN(new Date(parsed.createdAt).getTime()) &&
            typeof parsed.id === "string") {
            return { createdAt: parsed.createdAt, id: parsed.id };
        }
        return null;
    }
    catch {
        return null;
    }
};
const encodeSearchCursor = (page) => Buffer.from(JSON.stringify({ page })).toString("base64url");
const decodeSearchCursor = (raw) => {
    if (!raw)
        return 1;
    try {
        const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
        const page = Math.floor(Number(parsed.page));
        return Number.isFinite(page) && page > 0 ? page : 1;
    }
    catch {
        return 1;
    }
};
const coverImage = (images) => {
    const cover = images.find((i) => i.isCover) ?? images[0];
    return toHttps(cover?.url);
};
const mapVariant = (v) => {
    const actual = Number(v.actualPrice);
    const selling = Number(v.sellingPrice);
    return {
        variantId: v.id,
        sku: v.sku,
        name: v.name,
        variantValue: v.variantValue,
        sellingPrice: round2(selling),
        actualPrice: round2(actual),
        discountPercent: discountPercent(actual, selling),
        returnPeriodDays: v.returnPeriodDays,
        image: coverImage(v.images),
        variantStatus: v.variantStatus,
        quantity: v.inventory?.quantity ?? 0,
    };
};
const mapGroup = (g, rating) => ({
    groupId: g.id,
    title: g.title,
    slug: g.slug,
    brand: g.brand,
    tags: g.tags,
    createdAt: g.createdAt.toISOString(),
    category: { name: g.category.name, slug: g.category.slug },
    store: {
        id: g.store.id,
        name: g.store.name,
        slug: g.store.slug,
        logo: toHttps(g.store.logo),
        banner: toHttps(g.store.banner),
        verified: g.store.owner?.isVerified ?? false,
    },
    rating: round2(rating?.avg ?? g.averageRating ?? 0),
    totalReviews: rating?.count ?? g.totalReviews ?? 0,
    variants: g.variants.map(mapVariant),
});
async function ratingMap(ids) {
    const map = new Map();
    if (ids.length === 0)
        return map;
    const agg = await prisma.productReview.groupBy({
        by: ["productGroupId"],
        where: { productGroupId: { in: ids } },
        _avg: { rating: true },
        _count: { _all: true },
    });
    for (const row of agg) {
        map.set(row.productGroupId, {
            avg: row._avg.rating ?? 0,
            count: row._count._all,
        });
    }
    return map;
}
const queryMarketplaceFeedPage = async (cursor, limit) => {
    const where = {
        status: "PUBLISHED",
        variants: { some: { status: "PUBLISHED" } },
    };
    if (cursor) {
        const createdAt = new Date(cursor.createdAt);
        where.OR = [
            { createdAt: { lt: createdAt } },
            { createdAt, id: { lt: cursor.id } },
        ];
    }
    const [rows, total] = await Promise.all([
        prisma.productGroup.findMany({
            where,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1,
            select: { id: true, createdAt: true },
        }),
        prisma.productGroup.count({
            where: {
                status: "PUBLISHED",
                variants: { some: { status: "PUBLISHED" } },
            },
        }),
    ]);
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const groups = await getMarketplaceGroupsByIds(pageRows.map((row) => row.id));
    const last = pageRows[pageRows.length - 1];
    return {
        groups,
        nextCursor: hasMore && last ? encodeFeedCursor(last.createdAt, last.id) : null,
        hasMore,
        total,
    };
};
export const getMarketplaceProducts = async (params = {}) => {
    const limit = Math.min(Math.max(Number(params.limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
    const cursor = decodeFeedCursor(params.cursor);
    if (!cursor) {
        const key = catalogKeys.marketplaceFeedPage(limit === DEFAULT_LIMIT ? "first" : `first:${limit}`);
        return cacheSoftGetOrRevalidate(key, () => queryMarketplaceFeedPage(null, limit), {
            freshSeconds: CACHE_TTL.aggregateFresh,
            physicalTtlSeconds: CACHE_TTL.aggregate,
        });
    }
    const key = catalogKeys.marketplaceFeedPage(`cursor:${limit}:${cursor.createdAt}:${cursor.id}`);
    return cacheSoftGetOrRevalidate(key, () => queryMarketplaceFeedPage(cursor, limit), {
        freshSeconds: 120,
        physicalTtlSeconds: CACHE_TTL.aggregate,
    });
};
const marketplaceGroupInclude = Prisma.validator()({
    category: { select: { name: true, slug: true } },
    store: {
        select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            banner: true,
            owner: { select: { isVerified: true } },
        },
    },
    variants: {
        where: { status: "PUBLISHED" },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: {
            inventory: { select: { quantity: true } },
            images: {
                orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
                select: { url: true, isCover: true },
            },
        },
    },
});
const loadMarketplaceGroups = async (ids) => {
    if (ids.length === 0)
        return [];
    const groupRows = await prisma.productGroup.findMany({
        where: {
            id: { in: ids },
            status: "PUBLISHED",
            variants: { some: { status: "PUBLISHED" } },
        },
        include: marketplaceGroupInclude,
    });
    const ratings = await ratingMap(groupRows.map((row) => row.id));
    return groupRows.map((row) => mapGroup(row, ratings.get(row.id)));
};
export const loadMarketplaceGroupDtoById = async (groupId) => (await loadMarketplaceGroups([groupId]))[0] ?? null;
export const getMarketplaceGroupsByIds = async (ids) => {
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length === 0)
        return [];
    const groupValues = await cacheMGetJson(uniqueIds.map((id) => catalogKeys.group(id)));
    const valueById = new Map();
    const missingIds = [];
    uniqueIds.forEach((id, index) => {
        const value = groupValues[index];
        if (value)
            valueById.set(id, value);
        else
            missingIds.push(id);
    });
    if (missingIds.length > 0) {
        const loaded = await loadMarketplaceGroups(missingIds);
        for (const group of loaded)
            valueById.set(group.groupId, group);
        await cachePipelineSet(loaded.map((group) => ({
            key: catalogKeys.group(group.groupId),
            value: group,
            ttlSeconds: CACHE_TTL.entity,
        })));
    }
    return uniqueIds
        .map((id) => valueById.get(id))
        .filter((group) => Boolean(group));
};
const toFiniteNumber = (value) => {
    if (value === undefined || value === null || value === "")
        return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};
const toBoolean = (value) => value === true || value === "true" || value === "1" || value === 1;
const escapeFilterValue = (value) => value.replace(/\\/g, "\\\\").replace(/`/g, "\\`");
const flattenTokens = (value) => {
    if (typeof value === "string")
        return value ? [value] : [];
    if (Array.isArray(value))
        return value.flatMap(flattenTokens);
    return [];
};
const buildSearchFilter = (params) => {
    const filters = [];
    if (params.category) {
        filters.push(`categorySlug:=\`${escapeFilterValue(params.category)}\``);
    }
    const brands = Array.isArray(params.brands)
        ? params.brands.filter(Boolean)
        : typeof params.brands === "string"
            ? params.brands
                .split(",")
                .map((brand) => brand.trim())
                .filter(Boolean)
            : [];
    if (brands.length > 0) {
        filters.push(`brand:=[${brands.map((brand) => `\`${escapeFilterValue(brand)}\``).join(",")}]`);
    }
    const minPrice = toFiniteNumber(params.minPrice);
    const maxPrice = toFiniteNumber(params.maxPrice);
    if (minPrice !== null || maxPrice !== null) {
        const clauses = [];
        if (minPrice !== null)
            clauses.push(`maxPrice:>=${minPrice}`);
        if (maxPrice !== null)
            clauses.push(`minPrice:<=${maxPrice}`);
        filters.push(clauses.join(" && "));
    }
    const rating = toFiniteNumber(params.rating);
    if (rating !== null && rating > 0) {
        filters.push(`rating:>=${rating}`);
    }
    if (toBoolean(params.sale)) {
        filters.push("maxDiscount:>0");
    }
    if (toBoolean(params.verified)) {
        filters.push("storeVerified:=true");
    }
    return filters.join(" && ");
};
const extractCorrectedQuery = (hit) => {
    if (!hit)
        return null;
    const highlight = hit.highlight;
    const merged = [];
    const seen = new Set();
    for (const field of ["title", "brand", "categoryName", "tags"]) {
        const tokens = flattenTokens(highlight?.[field]?.matched_tokens);
        for (const token of tokens) {
            const key = token.toLowerCase();
            if (!key || seen.has(key))
                continue;
            seen.add(key);
            merged.push(token);
        }
    }
    return merged.length > 0 ? merged.join(" ") : null;
};
const buildSuggestionResponse = (products, stores, query, limit) => {
    const seen = new Set();
    const suggestions = [];
    const addSuggestion = (label, queryText, category) => {
        const key = `${label.toLowerCase()}|${queryText.toLowerCase()}`;
        if (!label || suggestions.length >= limit || seen.has(key))
            return;
        seen.add(key);
        suggestions.push({ label, query: queryText, ...(category ? { category } : {}) });
    };
    for (const product of products) {
        addSuggestion(product.title, product.title, product.categoryName);
        addSuggestion(product.brand, product.brand);
        addSuggestion(product.categoryName, product.categoryName);
    }
    if (suggestions.length < limit) {
        addSuggestion(query, query);
    }
    return { suggestions, stores };
};
const computeMarketplaceSearchSuggestionsFromPostgres = async (query, limit) => {
    const [products, stores] = await Promise.all([
        prisma.productGroup.findMany({
            where: {
                status: "PUBLISHED",
                variants: { some: { status: "PUBLISHED" } },
                store: { isActive: true },
                OR: [
                    { title: { contains: query, mode: "insensitive" } },
                    { brand: { contains: query, mode: "insensitive" } },
                    { category: { name: { contains: query, mode: "insensitive" } } },
                ],
            },
            orderBy: [{ totalReviews: "desc" }, { createdAt: "desc" }],
            take: Math.max(12, limit * 2),
            select: {
                title: true,
                brand: true,
                category: { select: { name: true } },
            },
        }),
        prisma.store.findMany({
            where: {
                isActive: true,
                name: { contains: query, mode: "insensitive" },
            },
            orderBy: { name: "asc" },
            take: 3,
            select: { slug: true, name: true },
        }),
    ]);
    return buildSuggestionResponse(products.map((product) => ({
        title: product.title,
        brand: product.brand,
        categoryName: product.category.name,
    })), stores, query, limit);
};
const computeMarketplaceSearchSuggestions = async (query, limit) => {
    try {
        const results = (await typesenseClient.multiSearch.perform({
            searches: [
                {
                    collection: PRODUCTS_COLLECTION,
                    q: query,
                    query_by: "title,brand,categoryName,tags",
                    num_typos: 2,
                    prefix: true,
                    per_page: Math.max(12, limit * 2),
                    include_fields: "title,brand,categoryName,categorySlug",
                },
                {
                    collection: STORES_COLLECTION,
                    q: query,
                    query_by: "name",
                    filter_by: "isActive:=true",
                    num_typos: 2,
                    prefix: true,
                    per_page: 3,
                    include_fields: "slug,name",
                },
            ],
        }));
        const productHits = results.results[0]?.hits ?? [];
        const storeHits = results.results[1]?.hits ?? [];
        return buildSuggestionResponse(productHits.map((hit) => ({
            title: hit.document.title,
            brand: hit.document.brand,
            categoryName: hit.document.categoryName,
        })), storeHits.map((hit) => ({
            slug: hit.document.slug,
            name: hit.document.name,
        })), query, limit);
    }
    catch (error) {
        console.error("Typesense suggestions unavailable, falling back to Postgres:", error);
        return computeMarketplaceSearchSuggestionsFromPostgres(query, limit);
    }
};
export const getMarketplaceSearchSuggestions = async (q, limitRaw) => {
    const query = q.trim();
    const limit = Math.min(Math.max(Number(limitRaw) || SUGGEST_DEFAULT_LIMIT, 1), SUGGEST_MAX_LIMIT);
    if (query.length < 2)
        return { suggestions: [], stores: [] };
    const key = catalogKeys.searchSuggest(`${query.toLowerCase()}:${limit}`);
    return cacheSoftGetOrRevalidate(key, () => computeMarketplaceSearchSuggestions(query, limit), { freshSeconds: 300, physicalTtlSeconds: CACHE_TTL.aggregate });
};
const normalizeSearchBrands = (value) => {
    const brands = Array.isArray(value)
        ? value
        : typeof value === "string"
            ? value.split(",")
            : [];
    return [...new Set(brands.map((brand) => brand.trim()).filter(Boolean))];
};
const getCategoryNameMap = async () => {
    const names = await cacheSoftGetOrRevalidate(catalogKeys.categoryNames(), async () => {
        const rows = await prisma.category.findMany({
            select: { slug: true, name: true },
        });
        return Object.fromEntries(rows.map((row) => [row.slug, row.name]));
    }, {
        freshSeconds: CACHE_TTL.aggregateFresh,
        physicalTtlSeconds: CACHE_TTL.aggregate,
    });
    return new Map(Object.entries(names));
};
const searchResultSignature = (rawParams) => {
    const brands = normalizeSearchBrands(rawParams.brands).map((brand) => brand.toLowerCase());
    const sort = MARKETPLACE_SEARCH_SORTS.includes(rawParams.sort)
        ? rawParams.sort
        : "relevance";
    return JSON.stringify({
        q: rawParams.q.trim().toLowerCase(),
        exact: toBoolean(rawParams.exact),
        page: decodeSearchCursor(rawParams.cursor),
        limit: Math.min(Math.max(Number(rawParams.limit) || DEFAULT_LIMIT, 1), MAX_LIMIT),
        category: rawParams.category?.trim() || null,
        brands: [...new Set(brands)].sort(),
        minPrice: toFiniteNumber(rawParams.minPrice),
        maxPrice: toFiniteNumber(rawParams.maxPrice),
        rating: toFiniteNumber(rawParams.rating),
        sale: toBoolean(rawParams.sale),
        verified: toBoolean(rawParams.verified),
        sort,
    });
};
const computeSearchMarketplaceProductsFromPostgres = async (rawParams, normalized) => {
    const { originalQuery, exact, limit, page, sort, effectiveSort } = normalized;
    const brands = normalizeSearchBrands(rawParams.brands);
    const category = rawParams.category?.trim() || null;
    const minPrice = toFiniteNumber(rawParams.minPrice);
    const maxPrice = toFiniteNumber(rawParams.maxPrice);
    const rating = toFiniteNumber(rawParams.rating);
    const sale = toBoolean(rawParams.sale);
    const verified = toBoolean(rawParams.verified);
    const and = [];
    if (originalQuery) {
        const tokens = originalQuery.split(/\s+/).filter(Boolean);
        for (const token of tokens) {
            and.push({
                OR: [
                    { title: { contains: token, mode: "insensitive" } },
                    { brand: { contains: token, mode: "insensitive" } },
                    {
                        category: {
                            name: { contains: token, mode: "insensitive" },
                        },
                    },
                ],
            });
        }
    }
    if (minPrice !== null) {
        and.push({
            variants: {
                some: { status: "PUBLISHED", sellingPrice: { gte: minPrice } },
            },
        });
    }
    if (maxPrice !== null) {
        and.push({
            variants: {
                some: { status: "PUBLISHED", sellingPrice: { lte: maxPrice } },
            },
        });
    }
    if (brands.length > 0) {
        and.push({
            OR: brands.map((brand) => ({
                brand: { equals: brand, mode: "insensitive" },
            })),
        });
    }
    const where = {
        status: "PUBLISHED",
        variants: { some: { status: "PUBLISHED" } },
        ...(category ? { category: { slug: category } } : {}),
        ...(rating !== null && rating > 0
            ? { averageRating: { gte: rating } }
            : {}),
        store: {
            isActive: true,
            ...(verified ? { owner: { isVerified: true } } : {}),
        },
        ...(and.length > 0 ? { AND: and } : {}),
    };
    const rows = await prisma.productGroup.findMany({
        where,
        select: {
            id: true,
            title: true,
            brand: true,
            averageRating: true,
            totalReviews: true,
            createdAt: true,
            category: { select: { name: true, slug: true } },
            variants: {
                where: { status: "PUBLISHED" },
                select: { actualPrice: true, sellingPrice: true },
            },
        },
    });
    const scored = rows
        .map((row) => {
        const prices = row.variants
            .map((variant) => Number(variant.sellingPrice))
            .filter((price) => Number.isFinite(price));
        const rowMinPrice = prices.length > 0 ? Math.min(...prices) : 0;
        const rowMaxPrice = prices.length > 0 ? Math.max(...prices) : 0;
        const maxDiscount = row.variants.reduce((max, variant) => {
            const actual = Number(variant.actualPrice);
            const selling = Number(variant.sellingPrice);
            const discount = actual > selling && actual > 0
                ? Math.round(((actual - selling) / actual) * 100)
                : 0;
            return Math.max(max, discount);
        }, 0);
        return { row, minPrice: rowMinPrice, maxPrice: rowMaxPrice, maxDiscount };
    })
        .filter((item) => !sale || item.maxDiscount > 0);
    const total = scored.length;
    const brandCounts = new Map();
    const categoryCounts = new Map();
    let facetMin = Number.POSITIVE_INFINITY;
    let facetMax = Number.NEGATIVE_INFINITY;
    for (const item of scored) {
        brandCounts.set(item.row.brand, (brandCounts.get(item.row.brand) ?? 0) + 1);
        const existingCategory = categoryCounts.get(item.row.category.slug);
        categoryCounts.set(item.row.category.slug, {
            name: item.row.category.name,
            count: (existingCategory?.count ?? 0) + 1,
        });
        facetMin = Math.min(facetMin, item.minPrice);
        facetMax = Math.max(facetMax, item.maxPrice);
    }
    const relevanceScore = (item) => {
        if (!originalQuery)
            return 0;
        const title = item.row.title.toLowerCase();
        const brand = item.row.brand.toLowerCase();
        const categoryName = item.row.category.name.toLowerCase();
        const tokens = originalQuery.toLowerCase().split(/\s+/).filter(Boolean);
        let score = 0;
        for (const token of tokens) {
            if (title.includes(token))
                score += 4;
            if (brand.includes(token))
                score += 2;
            if (categoryName.includes(token))
                score += 1;
        }
        if (exact && title.includes(originalQuery.toLowerCase()))
            score += 2;
        return score;
    };
    const sorted = [...scored].sort((a, b) => {
        switch (effectiveSort) {
            case "price-asc":
                return a.minPrice - b.minPrice || a.row.id.localeCompare(b.row.id);
            case "price-desc":
                return b.maxPrice - a.maxPrice || b.row.id.localeCompare(a.row.id);
            case "newest":
                return (b.row.createdAt.getTime() - a.row.createdAt.getTime() ||
                    b.row.id.localeCompare(a.row.id));
            case "popularity":
                return (b.row.totalReviews - a.row.totalReviews ||
                    b.row.averageRating - a.row.averageRating ||
                    b.row.createdAt.getTime() - a.row.createdAt.getTime() ||
                    b.row.id.localeCompare(a.row.id));
            case "relevance":
            default: {
                const scoreDiff = relevanceScore(b) - relevanceScore(a);
                if (scoreDiff !== 0)
                    return scoreDiff;
                return (b.row.totalReviews - a.row.totalReviews ||
                    b.row.averageRating - a.row.averageRating ||
                    b.row.createdAt.getTime() - a.row.createdAt.getTime() ||
                    b.row.id.localeCompare(a.row.id));
            }
        }
    });
    const start = (page - 1) * limit;
    const pageItems = sorted.slice(start, start + limit);
    const groups = await getMarketplaceGroupsByIds(pageItems.map((item) => item.row.id));
    const hasMore = page * limit < total;
    return {
        groups,
        facets: {
            brands: [...brandCounts.entries()]
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
            categories: [...categoryCounts.entries()]
                .map(([slug, value]) => ({
                slug,
                name: value.name,
                count: value.count,
            }))
                .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
            priceRange: {
                min: Number.isFinite(facetMin) ? Math.floor(facetMin) : 0,
                max: Number.isFinite(facetMax) ? Math.ceil(facetMax) : 0,
            },
        },
        query: originalQuery,
        originalQuery,
        wasCorrected: false,
        nextCursor: hasMore ? encodeSearchCursor(page + 1) : null,
        hasMore,
        total,
        sort,
    };
};
export const searchMarketplaceProducts = async (rawParams) => {
    const key = catalogKeys.searchResults(searchResultSignature(rawParams));
    return cacheSoftGetOrRevalidate(key, () => computeSearchMarketplaceProducts(rawParams), { freshSeconds: 60, physicalTtlSeconds: CACHE_TTL.aggregate });
};
const computeSearchMarketplaceProducts = async (rawParams) => {
    const originalQuery = rawParams.q.trim();
    const exact = toBoolean(rawParams.exact);
    const limit = Math.min(Math.max(Number(rawParams.limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
    const page = decodeSearchCursor(rawParams.cursor);
    const sort = MARKETPLACE_SEARCH_SORTS.includes(rawParams.sort)
        ? rawParams.sort
        : "relevance";
    const effectiveSort = !originalQuery && sort === "relevance" ? "popularity" : sort;
    const normalized = {
        originalQuery,
        exact,
        limit,
        page,
        sort,
        effectiveSort,
    };
    try {
        const filterBy = buildSearchFilter(rawParams);
        const buildParams = (overrides) => ({
            q: overrides.q,
            query_by: "title,brand,categoryName,tags",
            prefix: true,
            num_typos: overrides.num_typos,
            per_page: overrides.per_page,
            page: overrides.page,
            sort_by: overrides.sortBy ?? SEARCH_SORT_MAP[effectiveSort],
            highlight_full_fields: "title,brand,categoryName",
            include_fields: "id,slug,title,brand,categoryName,categorySlug,storeId,minPrice,maxPrice,rating,totalReviews,orderCount,createdAt",
            ...(filterBy ? { filter_by: filterBy } : {}),
            ...(overrides.includeFacets
                ? {
                    facet_by: "brand,categorySlug,storeVerified,minPrice,maxPrice",
                    max_facet_values: 100,
                }
                : {}),
        });
        const hasExactSearch = !exact && Boolean(originalQuery);
        const searches = [
            buildParams({
                q: originalQuery || "*",
                num_typos: exact ? 0 : 2,
                per_page: limit,
                page,
                includeFacets: true,
            }),
            ...(hasExactSearch
                ? [
                    buildParams({
                        q: originalQuery,
                        num_typos: 0,
                        per_page: 1,
                        page: 1,
                        includeFacets: false,
                    }),
                ]
                : []),
        ];
        const searchResponse = (await typesenseClient.multiSearch.perform({
            searches,
        }));
        const mainResult = searchResponse.results[0];
        if (!mainResult) {
            throw new Error("Typesense returned no search result");
        }
        const exactResult = hasExactSearch
            ? searchResponse.results[1]
            : undefined;
        const topHit = mainResult.hits?.[0];
        const correctedQuery = extractCorrectedQuery(topHit);
        const wasCorrected = Boolean(!exact &&
            originalQuery &&
            exactResult &&
            exactResult.found === 0 &&
            mainResult.found > 0 &&
            correctedQuery &&
            correctedQuery.toLowerCase() !== originalQuery.toLowerCase());
        let finalResult = mainResult;
        if (wasCorrected && correctedQuery) {
            const correctionResponse = (await typesenseClient.multiSearch.perform({
                searches: [
                    buildParams({
                        q: correctedQuery,
                        num_typos: 0,
                        per_page: limit,
                        page,
                        includeFacets: true,
                        sortBy: "_text_match:desc",
                    }),
                ],
            }));
            const correctedResult = correctionResponse.results[0];
            if (correctedResult && correctedResult.found > 0) {
                finalResult = correctedResult;
            }
        }
        const shownQuery = wasCorrected && correctedQuery ? correctedQuery : originalQuery;
        const facetMap = new Map((finalResult.facet_counts ?? []).map((facet) => [
            String(facet.field_name),
            facet,
        ]));
        const brandFacet = facetMap.get("brand");
        const categoryFacet = facetMap.get("categorySlug");
        const minPriceFacet = facetMap.get("minPrice");
        const maxPriceFacet = facetMap.get("maxPrice");
        const categoryCounts = categoryFacet?.counts ?? [];
        const categoryNameBySlug = await getCategoryNameMap();
        const ids = (finalResult.hits ?? []).map((hit) => hit.document.id);
        const groups = await getMarketplaceGroupsByIds(ids);
        const minPriceStats = minPriceFacet?.stats;
        const maxPriceStats = maxPriceFacet?.stats;
        const hasMore = page * limit < finalResult.found;
        return {
            groups,
            facets: {
                brands: (brandFacet?.counts ?? []).map((item) => ({
                    name: item.value,
                    count: item.count,
                })),
                categories: categoryCounts.map((item) => ({
                    slug: item.value,
                    name: categoryNameBySlug.get(item.value) ?? item.value,
                    count: item.count,
                })),
                priceRange: {
                    min: Math.floor(minPriceStats?.min ?? 0),
                    max: Math.ceil(maxPriceStats?.max ?? 0),
                },
            },
            query: shownQuery,
            originalQuery,
            wasCorrected: Boolean(wasCorrected),
            nextCursor: hasMore ? encodeSearchCursor(page + 1) : null,
            hasMore,
            total: finalResult.found,
            sort,
        };
    }
    catch (error) {
        console.error("Typesense search unavailable, falling back to Postgres:", error);
        return computeSearchMarketplaceProductsFromPostgres(rawParams, normalized);
    }
};
const homeVariantInclude = Prisma.validator()({
    productGroup: {
        select: {
            id: true,
            title: true,
            slug: true,
            averageRating: true,
            totalReviews: true,
            category: { select: { name: true, slug: true } },
            store: { select: { name: true, slug: true } },
        },
    },
    images: {
        orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
        select: { url: true, isCover: true },
    },
});
const mapHomeHighlight = (variant) => {
    const actual = Number(variant.actualPrice);
    const selling = Number(variant.sellingPrice);
    return {
        variantId: variant.id,
        title: variant.productGroup.title,
        variantValue: variant.variantValue,
        store: variant.productGroup.store,
        category: variant.productGroup.category,
        sellingPrice: round2(selling),
        actualPrice: round2(actual),
        discountPercent: discountPercent(actual, selling),
        image: coverImage(variant.images),
        rating: round2(variant.productGroup.averageRating ?? 0),
        totalReviews: variant.productGroup.totalReviews ?? 0,
        variantStatus: variant.variantStatus,
    };
};
const computeMarketplaceHome = async () => {
    const dealRows = await prisma.$queryRaw(Prisma.sql `
    SELECT pv.id
    FROM "ProductVariant" pv
    JOIN "ProductGroup" pg ON pg.id = pv."productGroupId"
    WHERE pv.status = 'PUBLISHED' AND pg.status = 'PUBLISHED'
    ORDER BY CASE
      WHEN pv."actualPrice" > pv."sellingPrice" AND pv."actualPrice" > 0
      THEN (pv."actualPrice" - pv."sellingPrice") / pv."actualPrice"
      ELSE 0
    END DESC, pv."createdAt" DESC, pv.id DESC
    LIMIT 6
  `);
    const dealIds = dealRows.map((row) => row.id);
    const [dealVariants, newArrivalVariants, storeRows, categoryRows, brandRows, productCount, storeCount, categoryCount, priceAgg,] = await Promise.all([
        dealIds.length > 0
            ? prisma.productVariant.findMany({
                where: { id: { in: dealIds } },
                include: homeVariantInclude,
            })
            : Promise.resolve([]),
        prisma.productVariant.findMany({
            where: {
                status: "PUBLISHED",
                productGroup: { status: "PUBLISHED" },
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: 8,
            include: homeVariantInclude,
        }),
        prisma.$queryRaw(Prisma.sql `
      SELECT
        s.id,
        s.name,
        s.slug,
        s.logo,
        s.banner,
        s.categories,
        s."createdAt" AS created_at,
        (
          SELECT COUNT(*)::int
          FROM "ProductGroup" pg
          WHERE pg."storeId" = s.id AND pg.status = 'PUBLISHED'
        ) AS product_count,
        (
          SELECT AVG(pr.rating)::float8
          FROM "ProductReview" pr
          JOIN "ProductGroup" pg ON pg.id = pr."productGroupId"
          WHERE pg."storeId" = s.id
        ) AS rating
      FROM "Store" s
      WHERE s."isActive" = true
      ORDER BY product_count DESC, rating DESC NULLS LAST, s."createdAt" DESC
      LIMIT 50
    `),
        prisma.$queryRaw(Prisma.sql `
      SELECT c.name, c.slug, COUNT(pg.id)::int AS product_count
      FROM "Category" c
      JOIN "ProductGroup" pg ON pg."categoryId" = c.id AND pg.status = 'PUBLISHED'
      GROUP BY c.id, c.name, c.slug
      ORDER BY product_count DESC, c.name ASC
      LIMIT 8
    `),
        prisma.$queryRaw(Prisma.sql `
      SELECT brand, COUNT(*)::int AS count
      FROM "ProductGroup"
      WHERE status = 'PUBLISHED'
      GROUP BY brand
      ORDER BY count DESC, brand ASC
      LIMIT 50
    `),
        prisma.productVariant.count({
            where: { status: "PUBLISHED", productGroup: { status: "PUBLISHED" } },
        }),
        prisma.store.count({ where: { isActive: true } }),
        prisma.category.count(),
        prisma.productVariant.aggregate({
            where: { status: "PUBLISHED", productGroup: { status: "PUBLISHED" } },
            _min: { sellingPrice: true },
            _max: { sellingPrice: true },
        }),
    ]);
    const dealById = new Map(dealVariants.map((variant) => [variant.id, variant]));
    const deals = dealIds
        .map((id) => dealById.get(id))
        .filter((variant) => Boolean(variant))
        .map(mapHomeHighlight);
    const newArrivals = newArrivalVariants.map(mapHomeHighlight);
    const allStores = storeRows.map((store) => ({
        storeId: store.id,
        name: store.name,
        slug: store.slug,
        logo: toHttps(store.logo),
        banner: toHttps(store.banner),
        categories: store.categories ?? [],
        productCount: store.product_count,
        rating: round2(store.rating ?? 0),
        createdAt: store.created_at,
    }));
    const stores = allStores.slice(0, 8);
    const newStores = [...allStores]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 6);
    return {
        deals,
        newArrivals,
        stores,
        newStores,
        categories: categoryRows.map((category) => ({
            name: category.name,
            slug: category.slug,
            productCount: category.product_count,
        })),
        stats: {
            products: productCount,
            stores: storeCount,
            categories: categoryCount,
        },
        facets: {
            brands: brandRows.map((brand) => ({
                name: brand.brand,
                count: brand.count,
            })),
            priceRange: {
                min: Math.floor(Number(priceAgg._min.sellingPrice ?? 0)),
                max: Math.ceil(Number(priceAgg._max.sellingPrice ?? 0)),
            },
        },
    };
};
export const getMarketplaceHome = async () => {
    return cacheSoftGetOrRevalidate(catalogKeys.home(), computeMarketplaceHome, {
        freshSeconds: CACHE_TTL.home,
        physicalTtlSeconds: CACHE_TTL.aggregate,
    });
};
const TOP_PRODUCTS_LIMIT = 6;
const TOP_PRODUCTS_CATEGORY_LIMIT = 4;
const topSellingSalesCte = Prisma.sql `
  SELECT
    pv."productGroupId" AS group_id,
    SUM(oi.quantity)::int AS units,
    MAX(o."createdAt") AS last_order_at
  FROM "OrderItem" oi
  JOIN "Order" o ON o.id = oi."orderId"
  JOIN "ProductVariant" pv ON pv.id = oi."variantId"
  WHERE oi."variantId" IS NOT NULL
    AND o."paymentStatus" = 'PAID'
    AND o.status NOT IN ('CANCELLED', 'RETURNED')
  GROUP BY pv."productGroupId"
`;
const computeMarketplaceTopProducts = async () => {
    const categoryRows = await prisma.category.findMany({
        where: { products: { some: { status: "PUBLISHED" } } },
        select: {
            id: true,
            name: true,
            slug: true,
            _count: { select: { products: { where: { status: "PUBLISHED" } } } },
        },
    });
    const categories = categoryRows
        .map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        productCount: category._count.products,
    }))
        .sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name))
        .slice(0, TOP_PRODUCTS_CATEGORY_LIMIT);
    if (categories.length === 0) {
        return { categories: [], groups: [], byCategory: {} };
    }
    const categoryIds = categories.map((category) => category.id);
    const [allRows, categoryGroupRows] = await Promise.all([
        prisma.$queryRaw(Prisma.sql `
      WITH sales AS (${topSellingSalesCte})
      SELECT pg.id
      FROM "ProductGroup" pg
      LEFT JOIN sales s ON s.group_id = pg.id
      WHERE pg.status = 'PUBLISHED'
        AND EXISTS (
          SELECT 1
          FROM "ProductVariant" pv
          WHERE pv."productGroupId" = pg.id
            AND pv.status = 'PUBLISHED'
        )
      ORDER BY
        COALESCE(s.units, 0) DESC,
        s.last_order_at DESC NULLS LAST,
        pg."createdAt" DESC,
        pg.id DESC
      LIMIT ${TOP_PRODUCTS_LIMIT}
    `),
        prisma.$queryRaw(Prisma.sql `
      WITH sales AS (${topSellingSalesCte}),
      ranked AS (
        SELECT
          pg.id,
          pg."categoryId" AS category_id,
          ROW_NUMBER() OVER (
            PARTITION BY pg."categoryId"
            ORDER BY
              COALESCE(s.units, 0) DESC,
              s.last_order_at DESC NULLS LAST,
              pg."createdAt" DESC,
              pg.id DESC
          ) AS rn
        FROM "ProductGroup" pg
        LEFT JOIN sales s ON s.group_id = pg.id
        WHERE pg.status = 'PUBLISHED'
          AND pg."categoryId" IN (${Prisma.join(categoryIds)})
          AND EXISTS (
            SELECT 1
            FROM "ProductVariant" pv
            WHERE pv."productGroupId" = pg.id
              AND pv.status = 'PUBLISHED'
          )
      )
      SELECT id, category_id
      FROM ranked
      WHERE rn <= ${TOP_PRODUCTS_LIMIT}
    `),
    ]);
    const allIds = allRows.map((row) => row.id);
    const uniqueIds = [
        ...new Set([
            ...allIds,
            ...categoryGroupRows.map((row) => row.id),
        ]),
    ];
    const groups = await getMarketplaceGroupsByIds(uniqueIds);
    const groupById = new Map(groups.map((group) => [group.groupId, group]));
    const allGroups = allIds
        .map((id) => groupById.get(id))
        .filter((group) => Boolean(group));
    const byCategory = {};
    for (const category of categories) {
        byCategory[category.slug] = categoryGroupRows
            .filter((row) => row.category_id === category.id)
            .map((row) => groupById.get(row.id))
            .filter((group) => Boolean(group));
    }
    return {
        categories: categories.map((category) => ({
            name: category.name,
            slug: category.slug,
            productCount: category.productCount,
        })),
        groups: allGroups,
        byCategory,
    };
};
export const getMarketplaceTopProducts = async () => {
    return cacheSoftGetOrRevalidate(catalogKeys.topProducts(), computeMarketplaceTopProducts, {
        freshSeconds: CACHE_TTL.aggregateFresh,
        physicalTtlSeconds: CACHE_TTL.aggregate,
    });
};
const SELLER_STATE_LIMIT = 6;
const sellerStateFromAddress = (value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return null;
    }
    const state = value.state;
    return typeof state === "string" && state.trim() ? state.trim() : null;
};
const computeMarketplaceSellerStates = async () => {
    const stores = await prisma.store.findMany({
        where: {
            isActive: true,
            sellerApplicationId: { not: null },
        },
        select: {
            id: true,
            sellerApplicationId: true,
            sellerApplication: {
                select: { businessAddress: true },
            },
        },
    });
    const grouped = new Map();
    for (const store of stores) {
        const state = sellerStateFromAddress(store.sellerApplication?.businessAddress);
        if (!state || !store.sellerApplicationId)
            continue;
        const entry = grouped.get(state) ?? {
            storeIds: new Set(),
            sellerIds: new Set(),
        };
        entry.storeIds.add(store.id);
        entry.sellerIds.add(store.sellerApplicationId);
        grouped.set(state, entry);
    }
    const allStates = [...grouped.entries()]
        .map(([state, entry]) => ({
        state,
        storeCount: entry.storeIds.size,
        sellerCount: entry.sellerIds.size,
    }))
        .sort((a, b) => b.sellerCount - a.sellerCount ||
        b.storeCount - a.storeCount ||
        a.state.localeCompare(b.state));
    return {
        states: allStates.slice(0, SELLER_STATE_LIMIT),
        totals: {
            states: allStates.length,
            stores: allStates.reduce((total, state) => total + state.storeCount, 0),
            sellers: allStates.reduce((total, state) => total + state.sellerCount, 0),
        },
    };
};
export const getMarketplaceSellerStates = async () => {
    return cacheSoftGetOrRevalidate(catalogKeys.sellerStates(), computeMarketplaceSellerStates, {
        freshSeconds: CACHE_TTL.aggregateFresh,
        physicalTtlSeconds: CACHE_TTL.aggregate,
    });
};
const mapImages = (images) => images.map((image) => ({
    url: toHttps(image.url) ?? "",
    isCover: image.isCover,
}));
export const computeMarketplaceProductBySlug = async (slug) => {
    const group = await prisma.productGroup.findFirst({
        where: { slug, status: "PUBLISHED" },
        include: {
            category: { select: { name: true, slug: true } },
            store: { select: { name: true, slug: true, logo: true, banner: true } },
            variants: {
                where: { status: "PUBLISHED" },
                orderBy: [{ createdAt: "asc" }, { id: "asc" }],
                include: {
                    inventory: { select: { quantity: true } },
                    images: {
                        orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
                        select: { url: true, isCover: true },
                    },
                },
            },
        },
    });
    if (!group || group.variants.length === 0)
        return null;
    const variants = group.variants.map((variant) => {
        const actual = Number(variant.actualPrice);
        const selling = Number(variant.sellingPrice);
        return {
            variantId: variant.id,
            sku: variant.sku,
            name: variant.name,
            variantValue: variant.variantValue,
            sellingPrice: round2(selling),
            actualPrice: round2(actual),
            discountPercent: discountPercent(actual, selling),
            returnPeriodDays: variant.returnPeriodDays,
            variantStatus: variant.variantStatus,
            quantity: variant.inventory?.quantity ?? 0,
            specifications: variant.specifications ?? null,
            images: mapImages(variant.images),
        };
    });
    const [ratingRows, storeAgg, relatedRows] = await Promise.all([
        prisma.productReview.groupBy({
            by: ["rating"],
            where: { productGroupId: group.id },
            _count: { _all: true },
        }),
        prisma.productReview.aggregate({
            where: { productGroup: { storeId: group.storeId } },
            _avg: { rating: true },
            _count: { _all: true },
        }),
        prisma.productGroup.findMany({
            where: {
                status: "PUBLISHED",
                categoryId: group.categoryId,
                id: { not: group.id },
                variants: { some: { status: "PUBLISHED" } },
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: 4,
            include: {
                store: { select: { name: true, slug: true } },
                _count: { select: { reviews: true } },
                variants: {
                    where: { status: "PUBLISHED" },
                    orderBy: [{ createdAt: "asc" }],
                    select: {
                        actualPrice: true,
                        sellingPrice: true,
                        images: {
                            orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
                            select: { url: true, isCover: true },
                        },
                    },
                },
            },
        }),
    ]);
    const ratingBreakdown = {
        "1": 0,
        "2": 0,
        "3": 0,
        "4": 0,
        "5": 0,
    };
    let reviewCount = 0;
    let reviewSum = 0;
    for (const row of ratingRows) {
        const count = row._count._all;
        const key = String(Math.min(5, Math.max(1, row.rating)));
        ratingBreakdown[key] += count;
        reviewCount += count;
        reviewSum += row.rating * count;
    }
    const rating = reviewCount > 0
        ? round2(reviewSum / reviewCount)
        : round2(group.averageRating ?? 0);
    const totalReviews = reviewCount > 0 ? reviewCount : group.totalReviews ?? 0;
    const related = relatedRows.map((row) => {
        const prices = row.variants
            .map((variant) => Number(variant.sellingPrice))
            .filter((price) => price > 0);
        const firstImage = row.variants.flatMap((variant) => variant.images)[0];
        return {
            groupId: row.id,
            slug: row.slug,
            title: row.title,
            image: toHttps(firstImage?.url) ?? null,
            sellingPrice: prices.length > 0 ? round2(Math.min(...prices)) : 0,
            variantCount: row.variants.length,
            rating: round2(row.averageRating ?? 0),
            totalReviews: row._count.reviews,
            store: { name: row.store.name, slug: row.store.slug },
        };
    });
    return {
        groupId: group.id,
        title: group.title,
        slug: group.slug,
        brand: group.brand,
        description: group.description,
        tags: group.tags,
        shippingWeight: Number(group.shippingWeight),
        hasVariants: group.hasVariants,
        category: { name: group.category.name, slug: group.category.slug },
        store: {
            id: group.storeId,
            name: group.store.name,
            slug: group.store.slug,
            logo: toHttps(group.store.logo),
            banner: toHttps(group.store.banner),
            rating: storeAgg._count._all > 0 ? round2(storeAgg._avg.rating ?? 0) : 0,
        },
        rating,
        totalReviews,
        ratingBreakdown,
        manufacturer: group.manufacturer ?? null,
        warranty: group.warranty ?? null,
        variants,
        related,
    };
};
const getGroupRefBySlug = async (slug) => {
    const key = catalogKeys.groupSlug(slug);
    const cached = await cacheGetJson(key);
    if (cached)
        return cached;
    const group = await prisma.productGroup.findFirst({
        where: { slug, status: "PUBLISHED" },
        select: { id: true, storeId: true, slug: true },
    });
    if (!group)
        return null;
    const ref = {
        storeId: group.storeId,
        groupId: group.id,
        slug: group.slug,
    };
    await cacheSetJson(key, ref, CACHE_TTL.entity);
    return ref;
};
export const getMarketplaceProductBySlug = async (slug) => {
    const ref = await getGroupRefBySlug(slug);
    if (!ref)
        return null;
    const key = catalogKeys.detail(ref.groupId);
    const cached = await cacheGetJson(key);
    if (cached)
        return cached;
    const data = await computeMarketplaceProductBySlug(slug);
    if (!data)
        return null;
    await cacheSetJson(key, data, CACHE_TTL.entity);
    return data;
};
const STOREFRONT_PRODUCT_LIMIT = 8;
const STOREFRONT_STORE_SELECT = {
    id: true,
    name: true,
    slug: true,
    description: true,
    logo: true,
    banner: true,
    categories: true,
    template: true,
    preset: true,
    editorState: true,
};
const storefrontProductInclude = Prisma.validator()({
    category: { select: { name: true } },
    variants: {
        where: { status: "PUBLISHED" },
        orderBy: [{ sellingPrice: "asc" }, { createdAt: "asc" }],
        include: {
            inventory: { select: { quantity: true } },
            images: {
                orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
                select: { url: true, isCover: true },
            },
        },
    },
});
const findStorefrontStore = (slug) => prisma.store.findFirst({
    where: { slug, isActive: true },
    select: STOREFRONT_STORE_SELECT,
});
const mapStorefrontStore = (store) => ({
    id: store.id,
    name: store.name,
    slug: store.slug,
    description: store.description,
    logo: toHttps(store.logo),
    banner: toHttps(store.banner),
    categories: store.categories,
    template: store.template ?? "pulse",
    preset: store.preset ?? "electronics",
});
const parseStorefrontLayout = (editorState) => {
    if (!editorState)
        return null;
    try {
        return JSON.parse(editorState);
    }
    catch {
        return null;
    }
};
const mapStorefrontProduct = (group, rating) => {
    const variant = group.variants[0];
    const images = (variant?.images ?? [])
        .map((image) => toHttps(image.url))
        .filter((url) => Boolean(url));
    const price = round2(Number(variant?.sellingPrice ?? 0));
    const actual = round2(Number(variant?.actualPrice ?? 0));
    const variants = group.variants.map((item) => {
        const variantPrice = round2(Number(item.sellingPrice));
        const variantActual = round2(Number(item.actualPrice));
        return {
            variantId: item.id,
            sku: item.sku,
            name: item.name,
            variantType: item.variantType,
            variantValue: item.variantValue,
            sellingPrice: variantPrice,
            actualPrice: variantActual,
            discountPercent: discountPercent(variantActual, variantPrice),
            returnPeriodDays: item.returnPeriodDays,
            variantStatus: item.variantStatus,
            quantity: item.inventory?.quantity ?? 0,
            image: coverImage(item.images),
        };
    });
    return {
        id: group.id,
        slug: group.slug,
        name: group.title,
        price,
        originalPrice: actual > price ? actual : price,
        discount: discountPercent(actual, price),
        rating: round2(rating?.avg ?? group.averageRating ?? 0),
        reviewCount: rating?.count ?? group.totalReviews ?? 0,
        category: group.category.name,
        image: images[0] ?? null,
        hoverImage: images[1] ?? images[0] ?? null,
        images,
        description: group.description,
        inStock: variants.some((item) => item.quantity > 0 && item.variantStatus !== "OUT_OF_STOCK"),
        variants,
    };
};
const getStorefrontStoreRefBySlug = async (slug) => {
    const key = catalogKeys.storeBySlug(slug);
    const cached = await cacheGetJson(key);
    if (cached)
        return cached;
    const store = await prisma.store.findFirst({
        where: { slug, isActive: true },
        select: { id: true, slug: true },
    });
    if (!store)
        return null;
    const ref = { storeId: store.id, slug: store.slug };
    await cacheSetJson(key, ref, CACHE_TTL.store);
    return ref;
};
export const getStorefrontStoreById = async (storeId) => {
    const key = catalogKeys.storeById(storeId);
    const cached = await cacheGetJson(key);
    if (cached)
        return cached;
    const store = await prisma.store.findFirst({
        where: { id: storeId, isActive: true },
        select: STOREFRONT_STORE_SELECT,
    });
    if (!store)
        return null;
    const mapped = mapStorefrontStore(store);
    await Promise.all([
        cacheSetJson(key, mapped, CACHE_TTL.store),
        cacheSetJson(catalogKeys.storeBySlug(store.slug), { storeId: store.id, slug: store.slug }, CACHE_TTL.store),
    ]);
    return mapped;
};
export const getStorefrontStoreBySlug = async (slug) => {
    const ref = await getStorefrontStoreRefBySlug(slug);
    if (!ref)
        return null;
    return getStorefrontStoreById(ref.storeId);
};
const computeStorefrontBySlug = async (slug) => {
    const store = await findStorefrontStore(slug);
    if (!store)
        return null;
    const groups = await prisma.productGroup.findMany({
        where: {
            storeId: store.id,
            status: "PUBLISHED",
            variants: { some: { status: "PUBLISHED" } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: STOREFRONT_PRODUCT_LIMIT,
        include: storefrontProductInclude,
    });
    const ratings = await ratingMap(groups.map((group) => group.id));
    return {
        store: mapStorefrontStore(store),
        layout: parseStorefrontLayout(store.editorState),
        products: groups.map((group) => mapStorefrontProduct(group, ratings.get(group.id))),
    };
};
export const getStorefrontBySlug = async (slug) => {
    const ref = await getStorefrontStoreRefBySlug(slug);
    if (!ref)
        return null;
    const key = catalogKeys.storefrontHome(ref.storeId);
    const cached = await cacheGetJson(key);
    if (cached)
        return cached;
    const data = await computeStorefrontBySlug(slug);
    if (!data)
        return null;
    await cacheSetJson(key, data, CACHE_TTL.store);
    return data;
};
export const listStorefrontProducts = async (slug) => {
    const ref = await getStorefrontStoreRefBySlug(slug);
    if (!ref)
        return null;
    const key = catalogKeys.storefrontIds(ref.storeId);
    const cached = await cacheGetJson(key);
    if (cached)
        return cached;
    const store = await findStorefrontStore(slug);
    if (!store)
        return null;
    const groups = await prisma.productGroup.findMany({
        where: {
            storeId: store.id,
            status: "PUBLISHED",
            variants: { some: { status: "PUBLISHED" } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true },
    });
    const data = {
        store: mapStorefrontStore(store),
        productIds: groups.map((group) => group.id),
        total: groups.length,
    };
    await cacheSetJson(key, data, CACHE_TTL.entity);
    return data;
};
export const buildStorefrontProductDto = async (storeId, groupId) => {
    const group = await prisma.productGroup.findFirst({
        where: {
            id: groupId,
            storeId,
            status: "PUBLISHED",
            variants: { some: { status: "PUBLISHED" } },
        },
        include: storefrontProductInclude,
    });
    if (!group)
        return null;
    const ratings = await ratingMap([groupId]);
    return mapStorefrontProduct(group, ratings.get(groupId));
};
export const getStorefrontProductsByIds = async (storeId, ids) => {
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length === 0)
        return [];
    const keys = uniqueIds.map((id) => catalogKeys.storefrontProduct(storeId, id));
    const cached = await cacheMGetJson(keys);
    const valueById = new Map();
    cached.forEach((value, index) => {
        if (value)
            valueById.set(uniqueIds[index], value);
    });
    const missingIds = uniqueIds.filter((id) => !valueById.has(id));
    if (missingIds.length > 0) {
        const groups = await prisma.productGroup.findMany({
            where: {
                id: { in: missingIds },
                storeId,
                status: "PUBLISHED",
                variants: { some: { status: "PUBLISHED" } },
            },
            include: storefrontProductInclude,
        });
        const ratings = await ratingMap(groups.map((group) => group.id));
        await Promise.all(groups.map(async (group) => {
            const product = mapStorefrontProduct(group, ratings.get(group.id));
            valueById.set(group.id, product);
            await cacheSetJson(catalogKeys.storefrontProduct(storeId, group.id), product, CACHE_TTL.entity);
        }));
    }
    return uniqueIds
        .map((id) => valueById.get(id))
        .filter((product) => Boolean(product));
};
const computeStorefrontProduct = async (slug, productSlug) => {
    const store = await findStorefrontStore(slug);
    if (!store)
        return null;
    const group = await prisma.productGroup.findFirst({
        where: {
            storeId: store.id,
            slug: productSlug,
            status: "PUBLISHED",
            variants: { some: { status: "PUBLISHED" } },
        },
        include: storefrontProductInclude,
    });
    if (!group) {
        return { store: mapStorefrontStore(store), product: null, related: [] };
    }
    const relatedGroups = await prisma.productGroup.findMany({
        where: {
            storeId: store.id,
            status: "PUBLISHED",
            id: { not: group.id },
            variants: { some: { status: "PUBLISHED" } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: STOREFRONT_PRODUCT_LIMIT,
        include: storefrontProductInclude,
    });
    const ratings = await ratingMap([group, ...relatedGroups].map((g) => g.id));
    const product = mapStorefrontProduct(group, ratings.get(group.id));
    const related = relatedGroups
        .map((g) => mapStorefrontProduct(g, ratings.get(g.id)))
        .sort((a, b) => Number(b.category === product.category) -
        Number(a.category === product.category))
        .slice(0, STOREFRONT_PRODUCT_LIMIT);
    return { store: mapStorefrontStore(store), product, related };
};
export const getStorefrontProduct = async (slug, productSlug) => {
    const ref = await getStorefrontStoreRefBySlug(slug);
    if (!ref)
        return null;
    const store = await getStorefrontStoreById(ref.storeId);
    if (!store)
        return null;
    const groupRef = await getGroupRefBySlug(productSlug);
    if (!groupRef || groupRef.storeId !== ref.storeId) {
        return { store, product: null, related: [] };
    }
    const key = catalogKeys.storefrontDetail(ref.storeId, groupRef.groupId);
    const cached = await cacheGetJson(key);
    if (cached) {
        return { store, product: cached.product, related: cached.related };
    }
    const data = await computeStorefrontProduct(slug, productSlug);
    if (!data)
        return null;
    if (data.product) {
        await cacheSetJson(key, { product: data.product, related: data.related }, CACHE_TTL.entity);
    }
    return data;
};
