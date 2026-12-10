import prisma from "../db/prisma.js";
const round2 = (n) => Math.round(n * 100) / 100;
export const returnRefundSelect = {
    id: true,
    amount: true,
    currency: true,
    status: true,
    reason: true,
    cfRefundId: true,
    initiatedAt: true,
    completedAt: true,
    createdAt: true,
    order: {
        select: {
            orderNumber: true,
            status: true,
            buyer: { select: { name: true } },
        },
    },
    orderItem: {
        select: {
            quantity: true,
            variant: {
                select: {
                    sku: true,
                    name: true,
                    productGroup: { select: { title: true } },
                },
            },
        },
    },
};
export const serializeReturn = (row) => {
    const variant = row.orderItem?.variant;
    const itemName = variant && variant.name.includes(variant.productGroup.title)
        ? variant.name
        : variant
            ? `${variant.productGroup.title} · ${variant.name}`
            : null;
    return {
        id: row.id,
        orderNumber: row.order?.orderNumber ?? "Unknown order",
        orderStatus: row.order?.status ?? "UNKNOWN",
        buyerName: row.order?.buyer?.name ?? "Guest",
        itemName: itemName || null,
        itemSku: variant?.sku ?? null,
        quantity: row.orderItem?.quantity ?? null,
        amount: round2(Number(row.amount)),
        currency: row.currency,
        status: row.status,
        reason: row.reason,
        reference: row.cfRefundId,
        requestedAt: (row.initiatedAt ?? row.createdAt).toISOString(),
        completedAt: row.completedAt?.toISOString() ?? null,
    };
};
export const getReturns = async (storeId, options) => {
    const { page, limit } = options;
    const where = { order: { is: { storeId } } };
    const [rows, total] = await Promise.all([
        prisma.refund.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
            select: returnRefundSelect,
        }),
        prisma.refund.count({ where }),
    ]);
    return {
        returns: rows.map(serializeReturn),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
};
