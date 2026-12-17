import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { invalidateProductGroup } from "./catalog-cache.service.js";
const variantSelect = {
    id: true,
    name: true,
    variantType: true,
    variantValue: true,
    sku: true,
    actualPrice: true,
    sellingPrice: true,
    images: {
        orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
        take: 1,
        select: { url: true },
    },
};
const groupSelect = {
    id: true,
    title: true,
    brand: true,
    category: {
        select: {
            name: true,
            parent: { select: { name: true } },
        },
    },
    variants: {
        orderBy: { createdAt: "asc" },
        select: variantSelect,
    },
};
const roundTwo = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const discountPercentFor = (actualPrice, sellingPrice) => {
    if (actualPrice <= 0)
        return 0;
    return Math.max(0, roundTwo(((actualPrice - sellingPrice) / actualPrice) * 100));
};
const serializeVariant = (variant) => {
    const actualPrice = Number(variant.actualPrice);
    const sellingPrice = Number(variant.sellingPrice);
    return {
        id: variant.id,
        name: variant.name,
        variantType: variant.variantType ?? null,
        variantValue: variant.variantValue ?? null,
        sku: variant.sku,
        actualPrice,
        sellingPrice,
        discountPercent: discountPercentFor(actualPrice, sellingPrice),
        image: variant.images[0]?.url ?? null,
    };
};
const buildDiscountSearchWhere = (search) => ({
    OR: [
        { title: { contains: search, mode: "insensitive" } },
        { brand: { contains: search, mode: "insensitive" } },
        { category: { name: { contains: search, mode: "insensitive" } } },
        {
            category: {
                parent: { is: { name: { contains: search, mode: "insensitive" } } },
            },
        },
        {
            variants: {
                some: {
                    OR: [
                        { name: { contains: search, mode: "insensitive" } },
                        { sku: { contains: search, mode: "insensitive" } },
                        { variantValue: { contains: search, mode: "insensitive" } },
                        { variantType: { contains: search, mode: "insensitive" } },
                    ],
                },
            },
        },
    ],
});
const matchesSearch = (value, search) => Boolean(value && value.toLowerCase().includes(search));
export const getDiscounts = async (storeId, options) => {
    const { page, limit } = options;
    const search = options.search?.trim();
    const searchTerm = search?.toLowerCase() ?? "";
    const where = {
        storeId,
        ...(search ? buildDiscountSearchWhere(search) : {}),
    };
    const skip = (page - 1) * limit;
    const [rows, total, totalGroups, totalVariants] = await Promise.all([
        prisma.productGroup.findMany({
            where,
            orderBy: [{ title: "asc" }, { id: "asc" }],
            skip,
            take: limit,
            select: groupSelect,
        }),
        prisma.productGroup.count({ where }),
        prisma.productGroup.count({ where: { storeId } }),
        prisma.productVariant.count({ where: { productGroup: { storeId } } }),
    ]);
    const groups = rows.map((group) => {
        const categoryName = group.category.parent
            ? `${group.category.parent.name} / ${group.category.name}`
            : group.category.name;
        const allVariants = group.variants.map(serializeVariant);
        const groupMatches = !searchTerm ||
            matchesSearch(group.title, searchTerm) ||
            matchesSearch(group.brand, searchTerm) ||
            matchesSearch(categoryName, searchTerm);
        const variants = groupMatches
            ? allVariants
            : allVariants.filter((variant) => matchesSearch(variant.name, searchTerm) ||
                matchesSearch(variant.sku, searchTerm) ||
                matchesSearch(variant.variantValue, searchTerm) ||
                matchesSearch(variant.variantType, searchTerm));
        return {
            id: group.id,
            title: group.title,
            brand: group.brand,
            categoryName,
            image: allVariants.find((variant) => variant.image)?.image ?? null,
            variants,
        };
    });
    return {
        groups,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        totalGroups,
        totalVariants,
    };
};
export const updateVariantDiscount = async (storeId, variantId, input) => {
    const existing = await prisma.productVariant.findFirst({
        where: {
            id: variantId,
            productGroup: { storeId },
        },
        select: {
            ...variantSelect,
            productGroupId: true,
            productGroup: { select: { slug: true } },
        },
    });
    if (!existing) {
        throw new AppError("Product variant not found.", "PRODUCT_NOT_FOUND", 404);
    }
    const currentActual = roundTwo(Number(existing.actualPrice));
    const currentSelling = roundTwo(Number(existing.sellingPrice));
    const actualPrice = roundTwo(input.actualPrice ?? currentActual);
    let sellingPrice;
    if (input.sellingPrice !== undefined) {
        sellingPrice = roundTwo(input.sellingPrice);
    }
    else if (input.discountPercent !== undefined) {
        sellingPrice = roundTwo(actualPrice * (1 - input.discountPercent / 100));
    }
    else {
        sellingPrice = currentSelling;
    }
    if (actualPrice < 0 || sellingPrice < 0) {
        throw new AppError("Prices cannot be negative.", "INVALID_PRICE", 400);
    }
    if (sellingPrice > actualPrice) {
        throw new AppError("Selling price cannot be greater than the actual price.", "INVALID_PRICE", 400);
    }
    if (actualPrice === currentActual && sellingPrice === currentSelling) {
        return serializeVariant(existing);
    }
    const updated = await prisma.productVariant.update({
        where: { id: variantId },
        data: { actualPrice, sellingPrice },
        select: variantSelect,
    });
    await invalidateProductGroup({
        storeId,
        groupId: existing.productGroupId,
        slug: existing.productGroup.slug,
    });
    return serializeVariant(updated);
};
