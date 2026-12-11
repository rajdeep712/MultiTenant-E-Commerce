import prisma from "../db/prisma.js";
import { buildCsv } from "../utils/csv.js";
import { buildSearchWhere, statusWhere, } from "./product.service.js";
const MAX_EXPORT_ROWS = 10000;
export const buildProductExportWhere = (storeId, options) => {
    const groupWhere = { storeId };
    if (options.categoryId)
        groupWhere.categoryId = options.categoryId;
    if (options.brand)
        groupWhere.brand = options.brand;
    const ids = options.ids?.filter(Boolean);
    const baseWhere = {
        productGroup: groupWhere,
        ...(ids && ids.length > 0 ? { id: { in: [...new Set(ids)] } } : {}),
        ...(options.search ? buildSearchWhere(options.search) : {}),
        ...(options.minPrice !== undefined
            ? { sellingPrice: { gte: options.minPrice } }
            : {}),
        ...(options.maxPrice !== undefined
            ? {
                sellingPrice: {
                    ...(options.minPrice !== undefined
                        ? { gte: options.minPrice }
                        : {}),
                    lte: options.maxPrice,
                },
            }
            : {}),
    };
    return options.status && !(ids && ids.length > 0)
        ? { AND: [baseWhere, statusWhere(options.status)] }
        : baseWhere;
};
const deriveStatus = (row) => {
    if (row.status === "ARCHIVED" || row.groupStatus === "ARCHIVED") {
        return "ARCHIVED";
    }
    if (row.status === "DRAFT" || row.groupStatus === "DRAFT")
        return "DRAFT";
    if (row.variantStatus === "OUT_OF_STOCK" || row.quantity <= 0) {
        return "OUT_OF_STOCK";
    }
    return "PUBLISHED";
};
export const EXPORT_HEADER = [
    "Product ID",
    "Product Group ID",
    "Product Title",
    "Variant",
    "SKU",
    "Brand",
    "Category",
    "Category Group",
    "Status",
    "Variant Status",
    "Selling Price",
    "Compare At Price",
    "Discount %",
    "Stock Left",
    "Low Stock Threshold",
    "Units Sold",
    "Revenue",
    "Return Period (Days)",
    "Variant Type",
    "Variant Value",
    "Images",
    "Cover Image URL",
    "Created At",
];
export const exportProductsCsv = async (storeId, options) => {
    const where = buildProductExportWhere(storeId, options);
    const rows = await prisma.productVariant.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: MAX_EXPORT_ROWS,
        select: {
            id: true,
            name: true,
            variantValue: true,
            variantType: true,
            sku: true,
            sellingPrice: true,
            actualPrice: true,
            returnPeriodDays: true,
            status: true,
            variantStatus: true,
            createdAt: true,
            productGroup: {
                select: {
                    id: true,
                    title: true,
                    brand: true,
                    status: true,
                    category: {
                        select: {
                            name: true,
                            parent: { select: { name: true } },
                        },
                    },
                },
            },
            inventory: { select: { quantity: true, lowStockThreshold: true } },
            images: {
                orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
                select: { url: true },
            },
        },
    });
    const totalsRows = rows.length > 0
        ? await prisma.orderItem.groupBy({
            by: ["variantId"],
            where: { variantId: { in: rows.map((row) => row.id) } },
            _sum: { quantity: true, total: true },
        })
        : [];
    const totalsByVariant = new Map(totalsRows.map((row) => [
        row.variantId,
        { quantity: row._sum.quantity ?? 0, revenue: Number(row._sum.total ?? 0) },
    ]));
    const body = rows.map((row) => {
        const quantity = row.inventory?.quantity ?? 0;
        const group = row.productGroup;
        const sellingPrice = Number(row.sellingPrice);
        const actualPrice = Number(row.actualPrice);
        const discount = actualPrice > sellingPrice && actualPrice > 0
            ? Math.round(((actualPrice - sellingPrice) / actualPrice) * 100)
            : 0;
        const totals = totalsByVariant.get(row.id) ?? { quantity: 0, revenue: 0 };
        return [
            row.id,
            group.id,
            group.title,
            row.name,
            row.sku,
            group.brand,
            group.category.name,
            group.category.parent?.name ?? "",
            deriveStatus({
                status: row.status,
                variantStatus: row.variantStatus,
                groupStatus: group.status,
                quantity,
            }),
            row.variantStatus,
            sellingPrice,
            actualPrice,
            discount,
            quantity,
            row.inventory?.lowStockThreshold ?? 5,
            totals.quantity,
            totals.revenue,
            row.returnPeriodDays,
            row.variantType ?? "",
            row.variantValue ?? "",
            row.images.length,
            row.images[0]?.url ?? "",
            row.createdAt.toISOString(),
        ];
    });
    return { csv: buildCsv([EXPORT_HEADER, ...body]), count: rows.length };
};
