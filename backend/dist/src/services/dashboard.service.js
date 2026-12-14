import prisma from "../db/prisma.js";
import { initiateOrderRefund } from "./refund.service.js";
const DAY_MS = 24 * 60 * 60 * 1000;
const EXCLUDED_REVENUE_STATUSES = ["CANCELLED", "RETURNED"];
const round2 = (n) => Math.round(n * 100) / 100;
const daysAgo = (days, from = new Date()) => new Date(from.getTime() - days * DAY_MS);
const pctChange = (current, previous) => {
    if (previous === 0)
        return current > 0 ? 100 : 0;
    return round2(((current - previous) / previous) * 100);
};
const relativeTime = (date, now = new Date()) => {
    const diff = Math.max(0, now.getTime() - date.getTime());
    const min = Math.floor(diff / 60000);
    if (min < 1)
        return "just now";
    if (min < 60)
        return `${min} min ago`;
    const hours = Math.floor(min / 60);
    if (hours < 24)
        return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.floor(hours / 24);
    if (days < 30)
        return `${days} day${days === 1 ? "" : "s"} ago`;
    const months = Math.floor(days / 30);
    return `${months} month${months === 1 ? "" : "s"} ago`;
};
export const getUserStores = async (userId) => {
    const [owned, memberships] = await Promise.all([
        prisma.store.findMany({
            where: { ownerId: userId },
            select: { id: true, name: true, slug: true, logo: true },
            orderBy: { createdAt: "asc" },
        }),
        prisma.storeMember.findMany({
            where: { userId },
            select: {
                role: true,
                store: { select: { id: true, name: true, slug: true, logo: true } },
            },
            orderBy: { joinedAt: "asc" },
        }),
    ]);
    const byId = new Map();
    for (const store of owned) {
        byId.set(store.id, { ...store, role: "OWNER" });
    }
    for (const membership of memberships) {
        if (!byId.has(membership.store.id)) {
            byId.set(membership.store.id, {
                ...membership.store,
                role: membership.role,
            });
        }
    }
    return [...byId.values()];
};
const sumOrderRevenue = async (storeId, gte, lt) => {
    const agg = await prisma.order.aggregate({
        where: {
            storeId,
            status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
            ...(gte || lt
                ? { createdAt: { ...(gte ? { gte } : {}), ...(lt ? { lt } : {}) } }
                : {}),
        },
        _sum: { totalAmount: true },
    });
    return Number(agg._sum.totalAmount ?? 0);
};
export const getDashboardStats = async (storeId) => {
    const now = new Date();
    const last30 = daysAgo(30, now);
    const prev60 = daysAgo(60, now);
    const [revenueAll, revenue30, revenuePrev30, ordersAll, orders30, ordersPrev30, visitors30Agg, visitorsPrev30Agg,] = await Promise.all([
        sumOrderRevenue(storeId),
        sumOrderRevenue(storeId, last30),
        sumOrderRevenue(storeId, prev60, last30),
        prisma.order.count({ where: { storeId } }),
        prisma.order.count({ where: { storeId, createdAt: { gte: last30 } } }),
        prisma.order.count({
            where: { storeId, createdAt: { gte: prev60, lt: last30 } },
        }),
        prisma.storeDailyStat.aggregate({
            where: { storeId, date: { gte: last30 } },
            _sum: { visitors: true },
        }),
        prisma.storeDailyStat.aggregate({
            where: { storeId, date: { gte: prev60, lt: last30 } },
            _sum: { visitors: true },
        }),
    ]);
    const visitors30 = visitors30Agg._sum.visitors ?? 0;
    const visitorsPrev30 = visitorsPrev30Agg._sum.visitors ?? 0;
    const conversion30 = visitors30 > 0 ? (orders30 / visitors30) * 100 : 0;
    const conversionPrev30 = visitorsPrev30 > 0 ? (ordersPrev30 / visitorsPrev30) * 100 : 0;
    return {
        revenue: {
            value: round2(revenueAll),
            change: pctChange(revenue30, revenuePrev30),
        },
        orders: {
            value: ordersAll,
            change: pctChange(orders30, ordersPrev30),
        },
        visitors: {
            value: visitors30,
            change: pctChange(visitors30, visitorsPrev30),
        },
        conversion: {
            value: round2(conversion30),
            change: pctChange(conversion30, conversionPrev30),
        },
    };
};
const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
export const getRevenueTrend = async (storeId) => {
    const year = new Date().getFullYear();
    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year + 1, 0, 1));
    const orders = await prisma.order.findMany({
        where: {
            storeId,
            status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
            createdAt: { gte: start, lt: end },
        },
        select: { createdAt: true, totalAmount: true },
    });
    const totals = new Array(12).fill(0);
    for (const order of orders) {
        const monthIndex = order.createdAt.getMonth();
        totals[monthIndex] += Number(order.totalAmount);
    }
    return MONTHS.map((month, i) => ({ month, revenue: round2(totals[i]) }));
};
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const getOrdersWeek = async (storeId) => {
    const now = new Date();
    const jsDay = now.getDay();
    const mondayOffset = (jsDay + 6) % 7;
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - mondayOffset);
    const nextMonday = new Date(monday);
    nextMonday.setDate(nextMonday.getDate() + 7);
    const orders = await prisma.order.findMany({
        where: { storeId, createdAt: { gte: monday, lt: nextMonday } },
        select: { createdAt: true },
    });
    const counts = new Array(7).fill(0);
    for (const order of orders) {
        const index = (order.createdAt.getDay() + 6) % 7;
        counts[index] += 1;
    }
    return WEEKDAYS.map((day, i) => ({ day, orders: counts[i] }));
};
export const getRecentOrders = async (storeId, limit = 5) => {
    const orders = await prisma.order.findMany({
        where: { storeId },
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
            orderNumber: true,
            totalAmount: true,
            status: true,
            createdAt: true,
            buyer: { select: { name: true } },
        },
    });
    return orders.map((order) => ({
        id: order.orderNumber,
        customer: order.buyer?.name ?? "Guest",
        amount: round2(Number(order.totalAmount)),
        status: order.status,
        createdAt: order.createdAt.toISOString(),
    }));
};
export const getStoreHealth = async (storeId) => {
    const [store, orderCount, productCount] = await Promise.all([
        prisma.store.findUnique({
            where: { id: storeId },
            select: {
                editorState: true,
                owner: { select: { isVerified: true } },
            },
        }),
        prisma.order.count({ where: { storeId } }),
        prisma.productGroup.count({ where: { storeId } }),
    ]);
    const items = [
        { label: "Products added", done: productCount > 0 },
        { label: "Store verified", done: Boolean(store?.owner?.isVerified) },
        { label: "Store customized", done: Boolean(store?.editorState) },
        { label: "Complete 10 orders", done: orderCount >= 10 },
    ];
    const done = items.filter((item) => item.done).length;
    const score = Math.round((done / items.length) * 100);
    const label = score >= 90
        ? "Excellent"
        : score >= 70
            ? "Good"
            : score >= 50
                ? "Fair"
                : "Needs work";
    return { score, label, items };
};
export const getActivity = async (storeId, limit = 6) => {
    const now = new Date();
    const [orders, inventory, payouts, reviews] = await Promise.all([
        prisma.order.findMany({
            where: { storeId },
            orderBy: { createdAt: "desc" },
            take: 4,
            select: { orderNumber: true, createdAt: true },
        }),
        prisma.inventory.findMany({
            where: { productVariant: { productGroup: { storeId } } },
            orderBy: { quantity: "asc" },
            select: {
                quantity: true,
                lowStockThreshold: true,
                productVariant: {
                    select: { name: true, updatedAt: true },
                },
            },
        }),
        prisma.payout.findMany({
            where: { storeId, status: "PAID" },
            orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
            take: 2,
            select: { amount: true, paidAt: true, createdAt: true },
        }),
        prisma.productReview.findMany({
            where: { productGroup: { storeId } },
            orderBy: { createdAt: "desc" },
            take: 2,
            select: {
                rating: true,
                createdAt: true,
                productGroup: { select: { title: true } },
            },
        }),
    ]);
    const events = [];
    for (const order of orders) {
        events.push({
            text: `New order ${order.orderNumber} received`,
            time: relativeTime(order.createdAt, now),
            type: "order",
            sortAt: order.createdAt,
        });
    }
    const lowStock = inventory
        .filter((item) => item.quantity <= item.lowStockThreshold)
        .sort((a, b) => a.quantity - b.quantity)
        .slice(0, 2);
    for (const item of lowStock) {
        const at = item.productVariant.updatedAt ?? now;
        events.push({
            text: item.quantity <= 0
                ? `${item.productVariant.name} is out of stock`
                : `${item.productVariant.name} low stock (${item.quantity} left)`,
            time: relativeTime(at, now),
            type: "alert",
            sortAt: at,
        });
    }
    for (const payout of payouts) {
        const at = payout.paidAt ?? payout.createdAt;
        events.push({
            text: `Payout of ₹${round2(Number(payout.amount)).toLocaleString("en-IN")} processed`,
            time: relativeTime(at, now),
            type: "payout",
            sortAt: at,
        });
    }
    for (const review of reviews) {
        events.push({
            text: `New review (${review.rating}★) on ${review.productGroup.title}`,
            time: relativeTime(review.createdAt, now),
            type: "review",
            sortAt: review.createdAt,
        });
    }
    events.sort((a, b) => b.sortAt.getTime() - a.sortAt.getTime());
    return events.slice(0, limit).map(({ text, time, type }) => ({
        text,
        time,
        type,
    }));
};
/** Business rules for the seller-facing order actions. */
const deriveActions = (order) => {
    const isPaid = order.paymentStatus === "PAID";
    const isPending = order.status === "PENDING";
    // Once a seller confirms an order it can never be cancelled again, even if
    // the order was moved back to pending with Undo.
    const isCancellable = isPending && isPaid && !order.confirmedOnceAt;
    return {
        canConfirm: isPending && isPaid,
        canCancel: isCancellable,
        canUndo: order.status === "PROCESSING" && order.confirmedAt !== null,
        canShip: order.status === "PROCESSING",
        canDeliver: order.status === "SHIPPED",
    };
};
export class OrderActionError extends Error {
    code;
    statusCode;
    constructor(code, message, statusCode = 400) {
        super(message);
        this.code = code;
        this.statusCode = statusCode;
        this.name = "OrderActionError";
    }
}
export const getOrders = async (storeId, options) => {
    const { page, limit, status, customerId } = options;
    const where = {
        storeId,
        ...(status ? { status: status } : {}),
        ...(customerId ? { buyerId: customerId } : {}),
    };
    const [orders, total] = await Promise.all([
        prisma.order.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
            select: {
                orderNumber: true,
                totalAmount: true,
                status: true,
                paymentStatus: true,
                confirmedAt: true,
                confirmedOnceAt: true,
                cancelledAt: true,
                createdAt: true,
                buyer: { select: { name: true, email: true } },
                _count: { select: { items: true } },
                refunds: {
                    where: { orderItemId: { not: null } },
                    select: { status: true },
                },
            },
        }),
        prisma.order.count({ where }),
    ]);
    return {
        orders: orders.map((order) => {
            const pendingRefundCount = order.refunds.filter((refund) => refund.status === "PENDING" || refund.status === "PROCESSING").length;
            const refundedItemCount = order.refunds.filter((refund) => refund.status === "SUCCESS").length;
            return {
                id: order.orderNumber,
                customer: order.buyer?.name ?? "Guest",
                email: order.buyer?.email ?? null,
                items: order._count.items,
                amount: round2(Number(order.totalAmount)),
                status: order.status,
                paymentStatus: order.paymentStatus,
                createdAt: order.createdAt.toISOString(),
                actions: deriveActions(order),
                itemRefundState: pendingRefundCount > 0
                    ? "PENDING"
                    : refundedItemCount > 0
                        ? "REFUNDED"
                        : null,
                refundedItemCount,
                pendingRefundCount,
            };
        }),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
};
const orderDetailSelect = {
    orderNumber: true,
    status: true,
    paymentStatus: true,
    createdAt: true,
    updatedAt: true,
    confirmedAt: true,
    confirmedOnceAt: true,
    shippedAt: true,
    deliveredAt: true,
    cancelledAt: true,
    cancellationReason: true,
    returnPeriodDays: true,
    subtotal: true,
    taxAmount: true,
    shippingAmount: true,
    discountAmount: true,
    totalAmount: true,
    currency: true,
    notes: true,
    paymentMethod: true,
    paymentReference: true,
    gatewayOrderId: true,
    paidAt: true,
    refundReference: true,
    refundedAt: true,
    shippingAddress: true,
    buyer: {
        select: { id: true, name: true, email: true, phone: true, avatar: true },
    },
    store: {
        select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            description: true,
            owner: {
                select: {
                    name: true,
                    email: true,
                    phone: true,
                    sellerApplication: {
                        select: {
                            businessEmail: true,
                            businessPhone: true,
                            businessAddress: true,
                            extraInfo: true,
                        },
                    },
                },
            },
        },
    },
    refunds: {
        orderBy: { createdAt: "desc" },
        select: {
            status: true,
            amount: true,
            currency: true,
            cfRefundId: true,
            reason: true,
            initiatedAt: true,
            completedAt: true,
            orderItemId: true,
        },
    },
    items: {
        select: {
            id: true,
            quantity: true,
            unitPrice: true,
            total: true,
            returnPeriodDays: true,
            variant: {
                select: {
                    name: true,
                    sku: true,
                    images: {
                        select: { url: true, isCover: true },
                        orderBy: { isCover: "desc" },
                        take: 1,
                    },
                    productGroup: { select: { title: true, brand: true } },
                },
            },
        },
    },
};
const serializeRefundDetail = (refund) => ({
    status: refund.status,
    amount: round2(Number(refund.amount)),
    currency: refund.currency,
    reference: refund.cfRefundId,
    reason: refund.reason,
    requestedAt: refund.initiatedAt?.toISOString() ?? null,
    completedAt: refund.completedAt?.toISOString() ?? null,
});
const asRecord = (value) => value && typeof value === "object" && !Array.isArray(value)
    ? value
    : null;
const nonEmptyString = (value) => {
    if (typeof value !== "string")
        return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
};
const firstString = (record, keys) => {
    if (!record)
        return null;
    for (const key of keys) {
        const value = nonEmptyString(record[key]);
        if (value)
            return value;
    }
    return null;
};
const serializeStoreAddress = (value) => {
    const address = asRecord(value);
    if (!address)
        return null;
    const normalized = {
        line1: firstString(address, ["fullAddress", "line1"]),
        area: firstString(address, ["district", "area"]),
        city: firstString(address, ["city"]),
        state: firstString(address, ["state"]),
        pincode: firstString(address, ["pinCode", "pincode"]),
        country: firstString(address, ["country"]),
    };
    return Object.values(normalized).some(Boolean) ? normalized : null;
};
const serializeStoreInfo = (store) => {
    const application = store.owner.sellerApplication;
    const extraInfo = asRecord(application?.extraInfo);
    return {
        id: store.id,
        name: store.name,
        slug: store.slug,
        logo: store.logo,
        description: store.description,
        legalName: firstString(extraInfo, [
            "businessName",
            "brandName",
            "legalEntityName",
            "fullLegalName",
        ]) ?? store.name,
        email: nonEmptyString(application?.businessEmail) ??
            nonEmptyString(store.owner.email),
        phone: nonEmptyString(application?.businessPhone) ??
            nonEmptyString(store.owner.phone),
        gstNumber: firstString(extraInfo, ["gstNumber", "gstin", "gst"]),
        address: serializeStoreAddress(application?.businessAddress),
    };
};
const serializeOrderDetail = (order) => {
    const returnDays = Math.max(order.returnPeriodDays, ...order.items.map((item) => item.returnPeriodDays));
    const returnDeadline = order.deliveredAt
        ? new Date(order.deliveredAt.getTime() + returnDays * 24 * 60 * 60 * 1000)
        : null;
    const refund = order.refunds.find((itemRefund) => itemRefund.orderItemId === null) ??
        null;
    const itemRefunds = new Map(order.refunds
        .filter((itemRefund) => itemRefund.orderItemId !== null)
        .map((itemRefund) => [
        itemRefund.orderItemId,
        itemRefund,
    ]));
    return ({
        id: order.orderNumber,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
        confirmedAt: order.confirmedAt?.toISOString() ?? null,
        shippedAt: order.shippedAt?.toISOString() ?? null,
        deliveredAt: order.deliveredAt?.toISOString() ?? null,
        cancelledAt: order.cancelledAt?.toISOString() ?? null,
        cancellationReason: order.cancellationReason,
        subtotal: round2(Number(order.subtotal)),
        taxAmount: round2(Number(order.taxAmount)),
        shippingAmount: round2(Number(order.shippingAmount)),
        discountAmount: round2(Number(order.discountAmount)),
        totalAmount: round2(Number(order.totalAmount)),
        currency: order.currency,
        notes: order.notes,
        payment: {
            method: order.paymentMethod,
            reference: order.paymentReference,
            gatewayOrderId: order.gatewayOrderId,
            paidAt: order.paidAt?.toISOString() ?? null,
            refundReference: order.refundReference,
            refundedAt: order.refundedAt?.toISOString() ?? null,
        },
        buyer: {
            id: order.buyer.id,
            name: order.buyer.name,
            email: order.buyer.email,
            phone: order.buyer.phone,
            avatar: order.buyer.avatar,
        },
        store: serializeStoreInfo(order.store),
        shippingAddress: order.shippingAddress,
        returnPeriodDays: returnDays,
        returnDeadline: returnDeadline?.toISOString() ?? null,
        returnWindowExpired: returnDeadline
            ? Date.now() > returnDeadline.getTime()
            : false,
        refund: refund ? serializeRefundDetail(refund) : null,
        items: order.items.map((item) => {
            const itemRefund = itemRefunds.get(item.id) ?? null;
            return {
                id: item.id,
                name: item.variant?.name ?? "Item",
                sku: item.variant?.sku ?? null,
                productTitle: item.variant?.productGroup.title ?? null,
                brand: item.variant?.productGroup.brand ?? null,
                image: item.variant?.images[0]?.url ?? null,
                quantity: item.quantity,
                unitPrice: round2(Number(item.unitPrice)),
                total: round2(Number(item.total)),
                returnPeriodDays: item.returnPeriodDays,
                refund: itemRefund ? serializeRefundDetail(itemRefund) : null,
            };
        }),
        actions: deriveActions(order),
    });
};
export const getOrderDetail = async (storeId, orderNumber) => {
    const order = await prisma.order.findFirst({
        where: { storeId, orderNumber },
        select: orderDetailSelect,
    });
    if (!order) {
        throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
    }
    return serializeOrderDetail(order);
};
export const confirmOrder = async (storeId, orderNumber) => {
    const order = await prisma.order.findFirst({
        where: { storeId, orderNumber },
        select: {
            id: true,
            status: true,
            paymentStatus: true,
            confirmedOnceAt: true,
        },
    });
    if (!order) {
        throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
    }
    if (order.status !== "PENDING" || order.paymentStatus !== "PAID") {
        throw new OrderActionError("ORDER_NOT_CONFIRMABLE", "Only pending orders with confirmed payment can be confirmed.", 409);
    }
    const now = new Date();
    await prisma.order.update({
        where: { id: order.id },
        data: {
            status: "PROCESSING",
            confirmedAt: now,
            // Keep the first confirmation time. Undo does not clear it.
            confirmedOnceAt: order.confirmedOnceAt ?? now,
        },
    });
    return getOrderDetail(storeId, orderNumber);
};
export const cancelOrder = async (storeId, orderNumber, reason) => {
    const order = await prisma.order.findFirst({
        where: { storeId, orderNumber },
        select: { id: true, status: true, confirmedOnceAt: true },
    });
    if (!order) {
        throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
    }
    // The buyer already saw the order as accepted by the store, so a confirmed
    // order can no longer be cancelled. Undo does not reopen cancelling.
    if (order.confirmedOnceAt) {
        throw new OrderActionError("ORDER_ALREADY_CONFIRMED", "This order was confirmed and can no longer be cancelled.", 409);
    }
    await initiateOrderRefund(storeId, orderNumber, reason);
    return getOrderDetail(storeId, orderNumber);
};
export const undoOrder = async (storeId, orderNumber) => {
    const order = await prisma.order.findFirst({
        where: { storeId, orderNumber },
        select: {
            id: true,
            status: true,
            confirmedAt: true,
            cancelledAt: true,
        },
    });
    if (!order) {
        throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
    }
    if (order.status === "PROCESSING" && order.confirmedAt !== null) {
        await prisma.order.update({
            where: { id: order.id },
            data: { status: "PENDING", confirmedAt: null, shippedAt: null },
        });
    }
    else {
        throw new OrderActionError("ORDER_NOT_UNDOABLE", "This order can no longer be undone. Cancelled orders require a new refund.", 409);
    }
    return getOrderDetail(storeId, orderNumber);
};
export const shipOrder = async (storeId, orderNumber) => {
    const order = await prisma.order.findFirst({
        where: { storeId, orderNumber },
        select: { id: true, status: true },
    });
    if (!order) {
        throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
    }
    if (order.status !== "PROCESSING") {
        throw new OrderActionError("ORDER_NOT_SHIPPABLE", "Only processing orders can be marked as shipped.", 409);
    }
    await prisma.order.update({
        where: { id: order.id },
        data: { status: "SHIPPED", shippedAt: new Date() },
    });
    return getOrderDetail(storeId, orderNumber);
};
export const deliverOrder = async (storeId, orderNumber) => {
    const order = await prisma.order.findFirst({
        where: { storeId, orderNumber },
        select: {
            id: true,
            status: true,
            returnPeriodDays: true,
            settlement: { select: { id: true, status: true, eligibleAt: true } },
        },
    });
    if (!order) {
        throw new OrderActionError("ORDER_NOT_FOUND", "Order not found.", 404);
    }
    if (order.status !== "SHIPPED") {
        throw new OrderActionError("ORDER_NOT_DELIVERABLE", "Only shipped orders can be marked as delivered.", 409);
    }
    const deliveredAt = new Date();
    await prisma.$transaction(async (tx) => {
        await tx.order.update({
            where: { id: order.id },
            data: { status: "DELIVERED", deliveredAt },
        });
        if (order.settlement && order.settlement.status === "PENDING") {
            await tx.settlement.update({
                where: { id: order.settlement.id },
                data: {
                    eligibleAt: new Date(deliveredAt.getTime() +
                        order.returnPeriodDays * 24 * 60 * 60 * 1000),
                },
            });
        }
    });
    return getOrderDetail(storeId, orderNumber);
};
export const getOrderMetrics = async (storeId) => {
    const grouped = await prisma.order.groupBy({
        by: ["status"],
        where: { storeId },
        _count: { _all: true },
    });
    const counts = Object.fromEntries(grouped.map((row) => [row.status, row._count._all]));
    const pick = (status) => counts[status] ?? 0;
    return {
        total: grouped.reduce((sum, row) => sum + row._count._all, 0),
        pending: pick("PENDING"),
        processing: pick("PROCESSING"),
        shipped: pick("SHIPPED"),
        delivered: pick("DELIVERED"),
        cancelled: pick("CANCELLED"),
        returned: pick("RETURNED"),
        newOrders: await getOrderCounts(storeId).then((c) => c.newOrders),
    };
};
/** New orders awaiting seller action: status PENDING + payment confirmed. */
export const getOrderCounts = async (storeId) => {
    const newOrders = await prisma.order.count({
        where: { storeId, status: "PENDING", paymentStatus: "PAID" },
    });
    return { newOrders };
};
const orderSearchWhere = (storeId, search) => {
    const term = search?.trim();
    return {
        storeId,
        ...(term
            ? {
                buyer: {
                    OR: [
                        { name: { contains: term, mode: "insensitive" } },
                        { email: { contains: term, mode: "insensitive" } },
                        { phone: { contains: term } },
                    ],
                },
            }
            : {}),
    };
};
export const getCustomers = async (storeId, options) => {
    const { page, limit, search } = options;
    const where = orderSearchWhere(storeId, search);
    const [groups, allGroups] = await Promise.all([
        prisma.order.groupBy({
            by: ["buyerId"],
            where,
            orderBy: { _max: { createdAt: "desc" } },
            skip: (page - 1) * limit,
            take: limit,
            _count: { _all: true },
            _sum: { totalAmount: true },
            _max: { createdAt: true },
        }),
        prisma.order.groupBy({ by: ["buyerId"], where }),
    ]);
    const total = allGroups.length;
    const buyerIds = groups.map((group) => group.buyerId);
    const [users, netGroups, returnGroups] = await Promise.all([
        prisma.user.findMany({
            where: { id: { in: buyerIds } },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                avatar: true,
                createdAt: true,
            },
        }),
        prisma.order.groupBy({
            by: ["buyerId"],
            where: {
                storeId,
                buyerId: { in: buyerIds },
                status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
                paymentStatus: { not: "REFUNDED" },
            },
            _sum: { totalAmount: true },
        }),
        prisma.order.findMany({
            where: { storeId, buyerId: { in: buyerIds } },
            select: {
                buyerId: true,
                _count: { select: { refunds: true } },
            },
        }),
    ]);
    const userById = new Map(users.map((user) => [user.id, user]));
    const netById = new Map(netGroups.map((group) => [group.buyerId, Number(group._sum.totalAmount ?? 0)]));
    const returnsById = new Map();
    for (const order of returnGroups) {
        returnsById.set(order.buyerId, (returnsById.get(order.buyerId) ?? 0) + order._count.refunds);
    }
    const customers = groups.flatMap((group) => {
        const user = userById.get(group.buyerId);
        if (!user)
            return [];
        return [
            {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                avatar: user.avatar,
                joinedAt: user.createdAt.toISOString(),
                orders: group._count._all,
                returns: returnsById.get(group.buyerId) ?? 0,
                grossSpent: round2(Number(group._sum.totalAmount ?? 0)),
                netSpent: round2(netById.get(group.buyerId) ?? 0),
                lastOrderAt: (group._max.createdAt ?? user.createdAt).toISOString(),
            },
        ];
    });
    return {
        customers,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
};
export const getCustomerDetail = async (storeId, customerId) => {
    const aggregate = await prisma.order.aggregate({
        where: { storeId, buyerId: customerId },
        _count: { _all: true },
        _sum: { totalAmount: true },
        _min: { createdAt: true },
        _max: { createdAt: true },
    });
    if (aggregate._count._all === 0) {
        throw new OrderActionError("CUSTOMER_NOT_FOUND", "Customer not found.", 404);
    }
    const [user, netAggregate, returnCount, byStatus, byPayment, latestOrder] = await Promise.all([
        prisma.user.findUnique({
            where: { id: customerId },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                avatar: true,
                platformRole: true,
                isVerified: true,
                isActive: true,
                provider: true,
                createdAt: true,
                lastLoginAt: true,
            },
        }),
        prisma.order.aggregate({
            where: {
                storeId,
                buyerId: customerId,
                status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
                paymentStatus: { not: "REFUNDED" },
            },
            _sum: { totalAmount: true },
        }),
        prisma.refund.count({
            where: { order: { is: { storeId, buyerId: customerId } } },
        }),
        prisma.order.groupBy({
            by: ["status"],
            where: { storeId, buyerId: customerId },
            _count: { _all: true },
        }),
        prisma.order.groupBy({
            by: ["paymentStatus"],
            where: { storeId, buyerId: customerId },
            _count: { _all: true },
        }),
        prisma.order.findFirst({
            where: { storeId, buyerId: customerId },
            orderBy: { createdAt: "desc" },
            select: { shippingAddress: true },
        }),
    ]);
    if (!user) {
        throw new OrderActionError("CUSTOMER_NOT_FOUND", "Customer not found.", 404);
    }
    const orders = aggregate._count._all;
    const grossSpent = round2(Number(aggregate._sum.totalAmount ?? 0));
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        platformRole: user.platformRole,
        isVerified: user.isVerified,
        isActive: user.isActive,
        provider: user.provider,
        joinedAt: user.createdAt.toISOString(),
        lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
        stats: {
            orders,
            returns: returnCount,
            grossSpent,
            netSpent: round2(Number(netAggregate._sum.totalAmount ?? 0)),
            averageOrderValue: orders > 0 ? round2(grossSpent / orders) : 0,
            firstOrderAt: aggregate._min.createdAt
                ? aggregate._min.createdAt.toISOString()
                : null,
            lastOrderAt: aggregate._max.createdAt
                ? aggregate._max.createdAt.toISOString()
                : null,
            byStatus: Object.fromEntries(byStatus.map((row) => [row.status, row._count._all])),
            byPayment: Object.fromEntries(byPayment.map((row) => [row.paymentStatus, row._count._all])),
        },
        shippingAddress: latestOrder?.shippingAddress ?? null,
    };
};
export const getCustomerMetrics = async (storeId) => {
    const groups = await prisma.order.groupBy({
        by: ["buyerId"],
        where: { storeId },
        _count: { _all: true },
        _sum: { totalAmount: true },
        _min: { createdAt: true },
    });
    const thirtyDaysAgo = daysAgo(30);
    let newThisMonth = 0;
    let repeat = 0;
    let grossRevenue = 0;
    for (const group of groups) {
        if (group._count._all > 1)
            repeat += 1;
        if (group._min.createdAt && group._min.createdAt >= thirtyDaysAgo) {
            newThisMonth += 1;
        }
        grossRevenue += Number(group._sum.totalAmount ?? 0);
    }
    return {
        total: groups.length,
        newThisMonth,
        repeat,
        grossRevenue: round2(grossRevenue),
    };
};
const MONTHS_SHORT = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const ANALYTICS_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/**
 * Analytics days, weeks, months and hours follow India Standard Time
 * (UTC+05:30). The database still stores UTC; these helpers only move the
 * day, month and hour edges. A mobile-friendly constant offset is used on
 * purpose: India has no daylight saving time.
 */
export const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
export const IST_TIME_ZONE = "Asia/Kolkata";
/** Same instant, moved 5.5 hours ahead so UTC parts read as the IST clock. */
const toIstWallClock = (d) => new Date(d.getTime() + IST_OFFSET_MS);
/** Turns an IST wall-clock date back into the real UTC instant. */
const fromIstWallClock = (d) => new Date(d.getTime() - IST_OFFSET_MS);
/** Start of the IST day that contains `d`, as a UTC instant. */
const istDayStart = (d) => {
    const wall = toIstWallClock(d);
    return fromIstWallClock(new Date(Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate())));
};
/** Start of the next IST day, as a UTC instant. */
const istDayAfter = (d) => new Date(istDayStart(d).getTime() + DAY_MS);
/** `YYYY-MM-DD` key of an IST wall-clock date. */
const istDateKey = (wall) => `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(wall.getUTCDate())}`;
const pad = (n) => String(n).padStart(2, "0");
const formatDayLabel = (d) => `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
const formatMonthLabel = (d) => `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
/**
 * Resolves the effective query window. When no explicit bounds are supplied,
 * the range spans from the store's earliest activity to the end of today.
 */
export const resolveAnalyticsRange = async (storeId, start, endExclusive) => {
    if (start && endExclusive) {
        const days = Math.max(1, Math.round((endExclusive.getTime() - start.getTime()) / DAY_MS));
        return {
            start,
            endExclusive,
            days,
            isAllTime: false,
            prevStart: new Date(start.getTime() - days * DAY_MS),
            prevEnd: start,
        };
    }
    const [orderAgg, statAgg] = await Promise.all([
        prisma.order.aggregate({ where: { storeId }, _min: { createdAt: true } }),
        prisma.storeDailyStat.aggregate({
            where: { storeId },
            _min: { date: true },
        }),
    ]);
    const earliest = orderAgg._min.createdAt ?? statAgg._min.date ?? new Date();
    const rangeStart = istDayStart(earliest);
    const rangeEnd = istDayAfter(new Date());
    const days = Math.max(1, Math.round((rangeEnd.getTime() - rangeStart.getTime()) / DAY_MS));
    return {
        start: rangeStart,
        endExclusive: rangeEnd,
        days,
        isAllTime: true,
        prevStart: null,
        prevEnd: null,
    };
};
const serializeRange = (range) => ({
    start: range.start.toISOString(),
    end: new Date(range.endExclusive.getTime() - DAY_MS).toISOString(),
    days: range.days,
    isAllTime: range.isAllTime,
});
const chooseGranularity = (days) => days <= 31 ? "day" : days <= 120 ? "week" : "month";
const buildBuckets = (start, endExclusive, granularity) => {
    const buckets = [];
    // Build the edges on the IST clock, then convert back to UTC instants.
    const wallStart = toIstWallClock(start);
    const wallEnd = toIstWallClock(endExclusive);
    if (granularity === "month") {
        let cursor = new Date(Date.UTC(wallStart.getUTCFullYear(), wallStart.getUTCMonth(), 1));
        while (cursor < wallEnd) {
            const next = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
            buckets.push({
                start: fromIstWallClock(cursor < wallStart ? wallStart : cursor),
                endExclusive: fromIstWallClock(next),
                label: formatMonthLabel(cursor),
                date: `${cursor.getUTCFullYear()}-${pad(cursor.getUTCMonth() + 1)}-01`,
            });
            cursor = next;
        }
        return buckets;
    }
    const step = granularity === "week" ? 7 * DAY_MS : DAY_MS;
    let cursor = new Date(wallStart);
    while (cursor < wallEnd) {
        let next = new Date(cursor.getTime() + step);
        if (next > wallEnd)
            next = wallEnd;
        buckets.push({
            start: fromIstWallClock(cursor),
            endExclusive: fromIstWallClock(next),
            label: formatDayLabel(cursor),
            date: istDateKey(cursor),
        });
        cursor = next;
    }
    return buckets;
};
const bucketIndex = (buckets, date) => {
    const t = date.getTime();
    for (let i = 0; i < buckets.length; i += 1) {
        if (t >= buckets[i].start.getTime() && t < buckets[i].endExclusive.getTime()) {
            return i;
        }
    }
    return -1;
};
const computeOverviewWindow = async (storeId, gte, lt) => {
    const [orders, unitsAgg] = await Promise.all([
        prisma.order.findMany({
            where: { storeId, createdAt: { gte, lt } },
            select: { status: true, totalAmount: true, buyerId: true },
        }),
        prisma.orderItem.aggregate({
            where: {
                order: {
                    storeId,
                    createdAt: { gte, lt },
                    status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
                },
            },
            _sum: { quantity: true },
        }),
    ]);
    let revenue = 0;
    let validOrders = 0;
    let cancelled = 0;
    const buyers = new Set();
    for (const order of orders) {
        buyers.add(order.buyerId);
        if (order.status === "CANCELLED" ||
            order.status === "RETURNED") {
            cancelled += 1;
        }
        else {
            revenue += Number(order.totalAmount);
            validOrders += 1;
        }
    }
    const ordersCount = orders.length;
    return {
        revenue: round2(revenue),
        orders: ordersCount,
        averageOrderValue: validOrders > 0 ? round2(revenue / validOrders) : 0,
        unitsSold: unitsAgg._sum.quantity ?? 0,
        customers: buyers.size,
        cancellationRate: ordersCount > 0 ? round2((cancelled / ordersCount) * 100) : 0,
    };
};
export const getAnalyticsOverview = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const current = await computeOverviewWindow(storeId, range.start, range.endExclusive);
    const previous = range.prevStart && range.prevEnd
        ? await computeOverviewWindow(storeId, range.prevStart, range.prevEnd)
        : null;
    const metric = (key) => ({
        value: current[key],
        change: previous ? pctChange(current[key], previous[key]) : null,
    });
    return {
        range: serializeRange(range),
        revenue: metric("revenue"),
        orders: metric("orders"),
        averageOrderValue: metric("averageOrderValue"),
        unitsSold: metric("unitsSold"),
        customers: metric("customers"),
        cancellationRate: metric("cancellationRate"),
    };
};
export const getAnalyticsRevenueTrend = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const granularity = chooseGranularity(range.days);
    const buckets = buildBuckets(range.start, range.endExclusive, granularity);
    const [orders, stats] = await Promise.all([
        prisma.order.findMany({
            where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
            select: { createdAt: true, totalAmount: true, status: true },
        }),
        prisma.storeDailyStat.findMany({
            where: { storeId, date: { gte: range.start, lt: range.endExclusive } },
            select: { date: true, visitors: true },
        }),
    ]);
    const points = buckets.map((bucket) => ({
        date: bucket.date,
        label: bucket.label,
        revenue: 0,
        orders: 0,
        visitors: 0,
    }));
    for (const order of orders) {
        const index = bucketIndex(buckets, order.createdAt);
        if (index < 0)
            continue;
        points[index].orders += 1;
        if (order.status !== "CANCELLED" &&
            order.status !== "RETURNED") {
            points[index].revenue += Number(order.totalAmount);
        }
    }
    for (const stat of stats) {
        const index = bucketIndex(buckets, stat.date);
        if (index >= 0)
            points[index].visitors += stat.visitors;
    }
    for (const point of points)
        point.revenue = round2(point.revenue);
    return { range: serializeRange(range), granularity, points };
};
export const getAnalyticsTraffic = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const granularity = chooseGranularity(range.days);
    const buckets = buildBuckets(range.start, range.endExclusive, granularity);
    const [stats, orders] = await Promise.all([
        prisma.storeDailyStat.findMany({
            where: { storeId, date: { gte: range.start, lt: range.endExclusive } },
            select: { date: true, visitors: true, pageViews: true },
        }),
        prisma.order.findMany({
            where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
            select: { createdAt: true },
        }),
    ]);
    const points = buckets.map((bucket) => ({
        date: bucket.date,
        label: bucket.label,
        visitors: 0,
        pageViews: 0,
        orders: 0,
    }));
    for (const stat of stats) {
        const index = bucketIndex(buckets, stat.date);
        if (index < 0)
            continue;
        points[index].visitors += stat.visitors;
        points[index].pageViews += stat.pageViews;
    }
    for (const order of orders) {
        const index = bucketIndex(buckets, order.createdAt);
        if (index >= 0)
            points[index].orders += 1;
    }
    return { range: serializeRange(range), granularity, points };
};
export const getAnalyticsBreakdown = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const where = {
        storeId,
        createdAt: { gte: range.start, lt: range.endExclusive },
    };
    const [byStatus, byPayment] = await Promise.all([
        prisma.order.groupBy({
            by: ["status"],
            where,
            _count: { _all: true },
        }),
        prisma.order.groupBy({
            by: ["paymentStatus"],
            where,
            _count: { _all: true },
        }),
    ]);
    return {
        range: serializeRange(range),
        byStatus: byStatus.map((row) => ({
            status: row.status,
            count: row._count._all,
        })),
        byPayment: byPayment.map((row) => ({
            status: row.paymentStatus,
            count: row._count._all,
        })),
    };
};
export const getAnalyticsTopProducts = async (storeId, start, endExclusive, limit = 5) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const grouped = await prisma.orderItem.groupBy({
        by: ["variantId"],
        where: {
            variantId: { not: null },
            order: {
                storeId,
                createdAt: { gte: range.start, lt: range.endExclusive },
                status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
            },
        },
        _sum: { quantity: true, total: true },
    });
    const variantIds = grouped
        .map((row) => row.variantId)
        .filter((id) => Boolean(id));
    const variants = variantIds.length
        ? await prisma.productVariant.findMany({
            where: { id: { in: variantIds } },
            select: {
                id: true,
                productGroup: { select: { id: true, title: true, brand: true } },
                images: { select: { url: true, isCover: true } },
            },
        })
        : [];
    const variantMap = new Map(variants.map((v) => [v.id, v]));
    const byProduct = new Map();
    for (const row of grouped) {
        if (!row.variantId)
            continue;
        const variant = variantMap.get(row.variantId);
        if (!variant)
            continue;
        const productId = variant.productGroup.id;
        const units = row._sum.quantity ?? 0;
        const revenue = Number(row._sum.total ?? 0);
        const existing = byProduct.get(productId);
        if (existing) {
            existing.unitsSold += units;
            existing.revenue += revenue;
        }
        else {
            const cover = variant.images.find((image) => image.isCover) ?? variant.images[0];
            byProduct.set(productId, {
                productGroupId: productId,
                title: variant.productGroup.title,
                brand: variant.productGroup.brand,
                image: cover?.url ?? null,
                unitsSold: units,
                revenue,
            });
        }
    }
    const products = [...byProduct.values()]
        .map((product) => ({ ...product, revenue: round2(product.revenue) }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, limit);
    return { range: serializeRange(range), products };
};
export const getAnalyticsWeekday = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const orders = await prisma.order.findMany({
        where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
        select: { createdAt: true, totalAmount: true, status: true },
    });
    const days = ANALYTICS_WEEKDAYS.map((day) => ({
        day,
        orders: 0,
        revenue: 0,
    }));
    for (const order of orders) {
        const index = (toIstWallClock(order.createdAt).getUTCDay() + 6) % 7;
        days[index].orders += 1;
        if (order.status !== "CANCELLED" &&
            order.status !== "RETURNED") {
            days[index].revenue += Number(order.totalAmount);
        }
    }
    for (const day of days)
        day.revenue = round2(day.revenue);
    return { range: serializeRange(range), days };
};
const ORDER_VALUE_BUCKETS = [
    { label: "₹0–10k", min: 0, max: 10000 },
    { label: "₹10k–25k", min: 10000, max: 25000 },
    { label: "₹25k–50k", min: 25000, max: 50000 },
    { label: "₹50k–100k", min: 50000, max: 100000 },
    { label: "₹100k–250k", min: 100000, max: 250000 },
    { label: "₹250k–500k", min: 250000, max: 500000 },
    { label: "₹500k+", min: 500000, max: Number.POSITIVE_INFINITY },
];
export const getAnalyticsOrderValue = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const orders = await prisma.order.findMany({
        where: {
            storeId,
            createdAt: { gte: range.start, lt: range.endExclusive },
            status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
        },
        select: { totalAmount: true },
    });
    const buckets = ORDER_VALUE_BUCKETS.map((bucket) => ({
        label: bucket.label,
        count: 0,
    }));
    for (const order of orders) {
        const value = Number(order.totalAmount);
        const index = ORDER_VALUE_BUCKETS.findIndex((bucket) => value >= bucket.min && value < bucket.max);
        if (index >= 0)
            buckets[index].count += 1;
    }
    return { range: serializeRange(range), buckets };
};
export const getAnalyticsCustomerGrowth = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const granularity = chooseGranularity(range.days);
    const buckets = buildBuckets(range.start, range.endExclusive, granularity);
    const [firstOrders, orders] = await Promise.all([
        prisma.order.groupBy({
            by: ["buyerId"],
            where: { storeId },
            _min: { createdAt: true },
        }),
        prisma.order.findMany({
            where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
            select: { buyerId: true, createdAt: true },
        }),
    ]);
    const firstOrderMap = new Map(firstOrders
        .filter((row) => row._min.createdAt)
        .map((row) => [row.buyerId, row._min.createdAt]));
    const newSets = buckets.map(() => new Set());
    const returningSets = buckets.map(() => new Set());
    for (const order of orders) {
        const index = bucketIndex(buckets, order.createdAt);
        if (index < 0)
            continue;
        const first = firstOrderMap.get(order.buyerId);
        const isNew = first !== undefined &&
            first >= buckets[index].start &&
            first < buckets[index].endExclusive;
        if (isNew)
            newSets[index].add(order.buyerId);
        else
            returningSets[index].add(order.buyerId);
    }
    const points = buckets.map((bucket, index) => ({
        date: bucket.date,
        label: bucket.label,
        newCustomers: newSets[index].size,
        returningCustomers: returningSets[index].size,
    }));
    return { range: serializeRange(range), granularity, points };
};
export const getAnalyticsTopCustomers = async (storeId, start, endExclusive, limit = 5) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const orders = await prisma.order.findMany({
        where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
        select: { buyerId: true, totalAmount: true, status: true },
    });
    const totals = new Map();
    for (const order of orders) {
        const entry = totals.get(order.buyerId) ?? { orders: 0, revenue: 0 };
        entry.orders += 1;
        if (order.status !== "CANCELLED" &&
            order.status !== "RETURNED") {
            entry.revenue += Number(order.totalAmount);
        }
        totals.set(order.buyerId, entry);
    }
    const sorted = [...totals.entries()]
        .sort((a, b) => b[1].revenue - a[1].revenue)
        .slice(0, limit);
    const users = sorted.length
        ? await prisma.user.findMany({
            where: { id: { in: sorted.map(([id]) => id) } },
            select: { id: true, name: true, email: true },
        })
        : [];
    const userMap = new Map(users.map((user) => [user.id, user]));
    const customers = sorted.map(([id, value]) => ({
        id,
        name: userMap.get(id)?.name ?? "Unknown customer",
        email: userMap.get(id)?.email ?? "",
        orders: value.orders,
        revenue: round2(value.revenue),
    }));
    return { range: serializeRange(range), customers };
};
/** Refund rows that still count as money leaving the store. */
const REFUND_COUNTED_STATUSES = ["PENDING", "PROCESSING", "SUCCESS"];
const computeSalesWindow = async (storeId, gte, lt) => {
    const [orders, unitsAgg, refundAgg] = await Promise.all([
        prisma.order.findMany({
            where: { storeId, createdAt: { gte, lt } },
            select: {
                totalAmount: true,
                discountAmount: true,
                status: true,
                origin: true,
                paymentMethod: true,
            },
        }),
        prisma.orderItem.aggregate({
            where: {
                order: {
                    storeId,
                    createdAt: { gte, lt },
                    status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
                },
            },
            _sum: { quantity: true },
        }),
        prisma.refund.aggregate({
            where: {
                order: { is: { storeId } },
                createdAt: { gte, lt },
                status: { in: [...REFUND_COUNTED_STATUSES] },
            },
            _sum: { amount: true },
        }),
    ]);
    let grossRevenue = 0;
    let validOrders = 0;
    let cancelled = 0;
    let discountTotal = 0;
    let ordersWithDiscount = 0;
    let revenueFromDiscounted = 0;
    const originMap = new Map();
    const methodMap = new Map();
    for (const order of orders) {
        const amount = Number(order.totalAmount);
        const discount = Number(order.discountAmount);
        const isRevenueOrder = order.status !== "CANCELLED" && order.status !== "RETURNED";
        const origin = originMap.get(order.origin) ?? {
            origin: order.origin,
            orders: 0,
            revenue: 0,
        };
        origin.orders += 1;
        const method = order.paymentMethod?.trim() || "Unknown";
        const payment = methodMap.get(method) ?? {
            method,
            orders: 0,
            revenue: 0,
        };
        payment.orders += 1;
        if (isRevenueOrder) {
            grossRevenue += amount;
            validOrders += 1;
            discountTotal += discount;
            origin.revenue += amount;
            payment.revenue += amount;
            if (discount > 0) {
                ordersWithDiscount += 1;
                revenueFromDiscounted += amount;
            }
        }
        else {
            cancelled += 1;
        }
        originMap.set(order.origin, origin);
        methodMap.set(method, payment);
    }
    const refundedAmount = round2(Number(refundAgg._sum.amount ?? 0));
    return {
        grossRevenue: round2(grossRevenue),
        refundedAmount,
        orders: orders.length,
        averageOrderValue: validOrders > 0 ? round2(grossRevenue / validOrders) : 0,
        unitsSold: unitsAgg._sum.quantity ?? 0,
        discountTotal: round2(discountTotal),
        cancellationRate: orders.length > 0 ? round2((cancelled / orders.length) * 100) : 0,
        refundRate: grossRevenue > 0 ? round2((refundedAmount / grossRevenue) * 100) : 0,
        byOrigin: [...originMap.values()]
            .map((row) => ({ ...row, revenue: round2(row.revenue) }))
            .sort((a, b) => b.revenue - a.revenue),
        paymentMethods: [...methodMap.values()]
            .map((row) => ({ ...row, revenue: round2(row.revenue) }))
            .sort((a, b) => b.orders - a.orders),
        discounts: {
            orders: validOrders,
            ordersWithDiscount,
            discountTotal: round2(discountTotal),
            revenueFromDiscounted: round2(revenueFromDiscounted),
        },
    };
};
export const getAnalyticsSalesSummary = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const current = await computeSalesWindow(storeId, range.start, range.endExclusive);
    const previous = range.prevStart && range.prevEnd
        ? await computeSalesWindow(storeId, range.prevStart, range.prevEnd)
        : null;
    const metric = (value, prev) => ({
        value,
        change: prev === undefined ? null : pctChange(value, prev),
    });
    return {
        range: serializeRange(range),
        grossRevenue: metric(current.grossRevenue, previous?.grossRevenue),
        netRevenue: metric(round2(current.grossRevenue - current.refundedAmount), previous
            ? round2(previous.grossRevenue - previous.refundedAmount)
            : undefined),
        orders: metric(current.orders, previous?.orders),
        averageOrderValue: metric(current.averageOrderValue, previous?.averageOrderValue),
        unitsSold: metric(current.unitsSold, previous?.unitsSold),
        discountTotal: metric(current.discountTotal, previous?.discountTotal),
        refundedAmount: metric(current.refundedAmount, previous?.refundedAmount),
        cancellationRate: metric(current.cancellationRate, previous?.cancellationRate),
        refundRate: metric(current.refundRate, previous?.refundRate),
        byOrigin: current.byOrigin,
        paymentMethods: current.paymentMethods,
        discounts: current.discounts,
    };
};
export const getAnalyticsSalesHours = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const orders = await prisma.order.findMany({
        where: {
            storeId,
            createdAt: { gte: range.start, lt: range.endExclusive },
        },
        select: { createdAt: true, totalAmount: true, status: true },
    });
    const points = Array.from({ length: 24 }, (_, hour) => ({
        hour,
        label: String(hour).padStart(2, "0"),
        orders: 0,
        revenue: 0,
    }));
    for (const order of orders) {
        const point = points[toIstWallClock(order.createdAt).getUTCHours()];
        point.orders += 1;
        if (order.status !== "CANCELLED" &&
            order.status !== "RETURNED") {
            point.revenue += Number(order.totalAmount);
        }
    }
    for (const point of points)
        point.revenue = round2(point.revenue);
    return { range: serializeRange(range), points };
};
export const getAnalyticsRefunds = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const granularity = chooseGranularity(range.days);
    const buckets = buildBuckets(range.start, range.endExclusive, granularity);
    const refunds = await prisma.refund.findMany({
        where: {
            order: { is: { storeId } },
            createdAt: { gte: range.start, lt: range.endExclusive },
            status: { in: [...REFUND_COUNTED_STATUSES] },
        },
        select: { createdAt: true, amount: true, reason: true },
    });
    const points = buckets.map((bucket) => ({
        date: bucket.date,
        label: bucket.label,
        amount: 0,
        count: 0,
    }));
    const reasonMap = new Map();
    let totalAmount = 0;
    for (const refund of refunds) {
        const amount = Number(refund.amount);
        totalAmount += amount;
        const index = bucketIndex(buckets, refund.createdAt);
        if (index >= 0) {
            points[index].amount += amount;
            points[index].count += 1;
        }
        const reason = refund.reason?.trim() || "No reason given";
        const row = reasonMap.get(reason) ?? { reason, count: 0, amount: 0 };
        row.count += 1;
        row.amount += amount;
        reasonMap.set(reason, row);
    }
    for (const point of points)
        point.amount = round2(point.amount);
    return {
        range: serializeRange(range),
        granularity,
        totalAmount: round2(totalAmount),
        totalCount: refunds.length,
        points,
        reasons: [...reasonMap.values()]
            .map((row) => ({ ...row, amount: round2(row.amount) }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5),
    };
};
