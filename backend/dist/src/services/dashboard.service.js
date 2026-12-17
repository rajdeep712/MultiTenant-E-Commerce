import prisma from "../db/prisma.js";
import { initiateOrderRefund } from "./refund.service.js";
import { loadStoreDailyStats, } from "./storeDailyStat.service.js";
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
    const [revenueAll, revenue30, revenuePrev30, ordersAll, orders30, ordersPrev30, visitors30Rows, visitorsPrev30Rows,] = await Promise.all([
        sumOrderRevenue(storeId),
        sumOrderRevenue(storeId, last30),
        sumOrderRevenue(storeId, prev60, last30),
        prisma.order.count({ where: { storeId } }),
        prisma.order.count({ where: { storeId, createdAt: { gte: last30 } } }),
        prisma.order.count({
            where: { storeId, createdAt: { gte: prev60, lt: last30 } },
        }),
        prisma.storeAnalyticsEvent.findMany({
            where: { storeId, createdAt: { gte: last30 } },
            distinct: ["visitorId"],
            select: { visitorId: true },
        }),
        prisma.storeAnalyticsEvent.findMany({
            where: { storeId, createdAt: { gte: prev60, lt: last30 } },
            distinct: ["visitorId"],
            select: { visitorId: true },
        }),
    ]);
    const visitors30 = visitors30Rows.length;
    const visitorsPrev30 = visitorsPrev30Rows.length;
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
    couponCode: true,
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
    checkout: {
        select: {
            items: {
                select: {
                    variantId: true,
                    actualPrice: true,
                },
            },
        },
    },
    items: {
        select: {
            id: true,
            variantId: true,
            quantity: true,
            unitPrice: true,
            total: true,
            discountAmount: true,
            returnPeriodDays: true,
            variant: {
                select: {
                    name: true,
                    sku: true,
                    actualPrice: true,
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
    const checkoutActualPrices = new Map();
    for (const item of order.checkout?.items ?? []) {
        if (item.variantId) {
            checkoutActualPrices.set(item.variantId, round2(Number(item.actualPrice)));
        }
    }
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
        couponCode: order.couponCode,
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
                actualPrice: (item.variantId
                    ? checkoutActualPrices.get(item.variantId)
                    : undefined) ??
                    round2(Number(item.variant?.actualPrice ?? item.unitPrice)),
                total: round2(Number(item.total)),
                discountAmount: round2(Number(item.discountAmount)),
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
    const [orderAgg, eventAgg] = await Promise.all([
        prisma.order.aggregate({ where: { storeId }, _min: { createdAt: true } }),
        prisma.storeAnalyticsEvent.aggregate({
            where: { storeId },
            _min: { createdAt: true },
        }),
    ]);
    const earliest = orderAgg._min.createdAt ?? eventAgg._min.createdAt ?? new Date();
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
const analyticsMetric = (value, previous) => ({
    value,
    change: previous == null ? null : pctChange(value, previous),
});
const emptyChannel = () => ({
    visitorIds: new Set(),
    sessionIds: new Set(),
    pageViews: 0,
    productViews: 0,
    productClicks: 0,
});
const emptySource = () => ({
    visitorIds: new Set(),
    sessionIds: new Set(),
    sessionPageViews: new Map(),
    pageViews: 0,
    productViews: 0,
    productClicks: 0,
});
const emptyEventAccumulator = () => ({
    visitorIds: new Set(),
    sessions: new Map(),
    pageViews: 0,
    productViews: 0,
    productClicks: 0,
    productClickVisitorIds: new Set(),
    storefrontOpenSessions: new Set(),
    channels: new Map(),
    sources: new Map(),
    pages: new Map(),
    products: new Map(),
    campaigns: new Map(),
});
const loadAnalyticsEvents = (storeId, gte, lt, channel) => prisma.storeAnalyticsEvent.findMany({
    where: {
        storeId,
        createdAt: { gte, lt },
        ...(channel ? { channel } : {}),
    },
    select: {
        type: true,
        channel: true,
        visitorId: true,
        sessionId: true,
        path: true,
        productGroupId: true,
        source: true,
        utmCampaign: true,
        createdAt: true,
    },
});
const accumulateEvents = (events) => {
    const scope = emptyEventAccumulator();
    for (const event of events) {
        const time = event.createdAt.getTime();
        scope.visitorIds.add(event.visitorId);
        const session = scope.sessions.get(event.sessionId) ?? {
            first: time,
            last: time,
            pageViews: 0,
        };
        session.first = Math.min(session.first, time);
        session.last = Math.max(session.last, time);
        if (event.type === "PAGE_VIEW")
            session.pageViews += 1;
        scope.sessions.set(event.sessionId, session);
        const channel = scope.channels.get(event.channel) ?? emptyChannel();
        channel.visitorIds.add(event.visitorId);
        channel.sessionIds.add(event.sessionId);
        const sourceKey = event.source || "direct";
        const source = scope.sources.get(sourceKey) ?? emptySource();
        source.visitorIds.add(event.visitorId);
        source.sessionIds.add(event.sessionId);
        if (event.type === "PAGE_VIEW") {
            scope.pageViews += 1;
            channel.pageViews += 1;
            source.pageViews += 1;
            const sessionViews = source.sessionPageViews.get(event.sessionId) ?? 0;
            source.sessionPageViews.set(event.sessionId, sessionViews + 1);
            const page = scope.pages.get(event.path) ?? {
                visitorIds: new Set(),
                pageViews: 0,
            };
            page.visitorIds.add(event.visitorId);
            page.pageViews += 1;
            scope.pages.set(event.path, page);
            if (event.channel === "STOREFRONT") {
                scope.storefrontOpenSessions.add(event.sessionId);
            }
        }
        else if (event.type === "PRODUCT_VIEW") {
            scope.productViews += 1;
            channel.productViews += 1;
            source.productViews += 1;
        }
        else {
            scope.productClicks += 1;
            scope.productClickVisitorIds.add(event.visitorId);
            channel.productClicks += 1;
            source.productClicks += 1;
        }
        scope.channels.set(event.channel, channel);
        scope.sources.set(sourceKey, source);
        if (event.productGroupId) {
            const product = scope.products.get(event.productGroupId) ?? {
                productViews: 0,
                productClicks: 0,
                clickedVisitorIds: new Set(),
            };
            if (event.type === "PRODUCT_VIEW") {
                product.productViews += 1;
            }
            else if (event.type === "PRODUCT_CLICK") {
                product.productClicks += 1;
                product.clickedVisitorIds.add(event.visitorId);
            }
            scope.products.set(event.productGroupId, product);
        }
        if (event.utmCampaign) {
            const campaign = scope.campaigns.get(event.utmCampaign) ?? {
                visitorIds: new Set(),
                sessionIds: new Set(),
                productClicks: 0,
            };
            campaign.visitorIds.add(event.visitorId);
            campaign.sessionIds.add(event.sessionId);
            if (event.type === "PRODUCT_CLICK")
                campaign.productClicks += 1;
            scope.campaigns.set(event.utmCampaign, campaign);
        }
    }
    return scope;
};
const bounceRateOf = (sessions) => {
    const withPageViews = [...sessions.values()].filter((session) => session.pageViews > 0);
    if (withPageViews.length === 0)
        return 0;
    const bounced = withPageViews.filter((session) => session.pageViews === 1).length;
    return round2((bounced / withPageViews.length) * 100);
};
const averageSessionSecondsOf = (sessions) => {
    if (sessions.size === 0)
        return 0;
    let totalMs = 0;
    for (const session of sessions.values()) {
        totalMs += Math.max(0, session.last - session.first);
    }
    return round2(totalMs / sessions.size / 1000);
};
const buildChannelRows = (scope) => [...scope.channels.entries()]
    .map(([channel, row]) => ({
    channel,
    visitors: row.visitorIds.size,
    sessions: row.sessionIds.size,
    pageViews: row.pageViews,
    productViews: row.productViews,
    productClicks: row.productClicks,
}))
    .sort((a, b) => b.visitors - a.visitors);
const buildSourceRows = (scope) => [...scope.sources.entries()]
    .map(([source, row]) => ({
    source,
    visitors: row.visitorIds.size,
    sessions: row.sessionIds.size,
    pageViews: row.pageViews,
    productViews: row.productViews,
    productClicks: row.productClicks,
    bounceRate: bounceRateOf(new Map([...row.sessionPageViews.entries()].map(([sessionId, pageViews]) => [
        sessionId,
        { first: 0, last: 0, pageViews },
    ]))),
}))
    .sort((a, b) => b.visitors - a.visitors || b.sessions - a.sessions);
const buildCampaignRows = (scope) => [...scope.campaigns.entries()]
    .map(([campaign, row]) => ({
    campaign,
    visitors: row.visitorIds.size,
    sessions: row.sessionIds.size,
    productClicks: row.productClicks,
}))
    .sort((a, b) => b.visitors - a.visitors || b.productClicks - a.productClicks)
    .slice(0, 6);
const buildTopPages = (scope, limit = 6) => [...scope.pages.entries()]
    .map(([path, row]) => ({
    path,
    visitors: row.visitorIds.size,
    pageViews: row.pageViews,
}))
    .sort((a, b) => b.pageViews - a.pageViews || b.visitors - a.visitors)
    .slice(0, limit);
const buildStorefrontSources = (scope, limit = 5) => [...scope.sources.entries()]
    .map(([source, row]) => ({
    source,
    visitors: row.visitorIds.size,
    sessions: row.sessionIds.size,
}))
    .sort((a, b) => b.sessions - a.sessions || b.visitors - a.visitors)
    .slice(0, limit);
const buildProductRows = async (storeId, scope, limit = 5) => {
    const ranked = [...scope.products.entries()]
        .map(([productGroupId, row]) => ({
        productGroupId,
        productViews: row.productViews,
        productClicks: row.productClicks,
        clickedVisitors: row.clickedVisitorIds.size,
    }))
        .sort((a, b) => b.productViews - a.productViews || b.productClicks - a.productClicks)
        .slice(0, limit);
    if (ranked.length === 0)
        return [];
    const groups = await prisma.productGroup.findMany({
        where: { storeId, id: { in: ranked.map((row) => row.productGroupId) } },
        select: {
            id: true,
            title: true,
            brand: true,
            variants: {
                orderBy: [{ createdAt: "asc" }, { id: "asc" }],
                take: 1,
                select: {
                    images: {
                        orderBy: [{ isCover: "desc" }, { createdAt: "asc" }],
                        take: 1,
                        select: { url: true },
                    },
                },
            },
        },
    });
    const groupMap = new Map(groups.map((group) => [group.id, group]));
    return ranked.map((row) => {
        const group = groupMap.get(row.productGroupId);
        return {
            ...row,
            title: group?.title ?? "Product",
            brand: group?.brand ?? "",
            image: group?.variants[0]?.images[0]?.url ?? null,
        };
    });
};
const buildStorefrontTrend = (events, range) => {
    const granularity = chooseGranularity(range.days);
    const buckets = buildBuckets(range.start, range.endExclusive, granularity);
    const points = buckets.map((bucket) => ({
        date: bucket.date,
        label: bucket.label,
        visitors: 0,
        pageViews: 0,
        productViews: 0,
        productClicks: 0,
    }));
    const visitors = buckets.map(() => new Set());
    for (const event of events) {
        const index = bucketIndex(buckets, event.createdAt);
        if (index < 0)
            continue;
        visitors[index].add(event.visitorId);
        if (event.type === "PAGE_VIEW") {
            points[index].pageViews += 1;
        }
        else if (event.type === "PRODUCT_VIEW") {
            points[index].productViews += 1;
        }
        else {
            points[index].productClicks += 1;
        }
    }
    points.forEach((point, index) => {
        point.visitors = visitors[index].size;
    });
    return { granularity, points };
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
    const [orders, events] = await Promise.all([
        prisma.order.findMany({
            where: { storeId, createdAt: { gte: range.start, lt: range.endExclusive } },
            select: { createdAt: true, totalAmount: true, status: true },
        }),
        loadAnalyticsEvents(storeId, range.start, range.endExclusive),
    ]);
    const points = buckets.map((bucket) => ({
        date: bucket.date,
        label: bucket.label,
        revenue: 0,
        orders: 0,
        visitors: 0,
    }));
    const visitorIds = buckets.map(() => new Set());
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
    for (const event of events) {
        const index = bucketIndex(buckets, event.createdAt);
        if (index >= 0)
            visitorIds[index].add(event.visitorId);
    }
    points.forEach((point, index) => {
        point.visitors = visitorIds[index].size;
        point.revenue = round2(point.revenue);
    });
    return { range: serializeRange(range), granularity, points };
};
export const getAnalyticsTraffic = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const granularity = chooseGranularity(range.days);
    const buckets = buildBuckets(range.start, range.endExclusive, granularity);
    const [events, orders] = await Promise.all([
        loadAnalyticsEvents(storeId, range.start, range.endExclusive),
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
    const visitorIds = buckets.map(() => new Set());
    for (const event of events) {
        const index = bucketIndex(buckets, event.createdAt);
        if (index < 0)
            continue;
        visitorIds[index].add(event.visitorId);
        if (event.type === "PAGE_VIEW")
            points[index].pageViews += 1;
    }
    for (const order of orders) {
        const index = bucketIndex(buckets, order.createdAt);
        if (index >= 0)
            points[index].orders += 1;
    }
    points.forEach((point, index) => {
        point.visitors = visitorIds[index].size;
    });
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
const computeProductWindow = async (storeId, gte, lt) => {
    const [validOrders, grouped, productEvents] = await Promise.all([
        prisma.order.count({
            where: {
                storeId,
                createdAt: { gte, lt },
                status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
            },
        }),
        prisma.orderItem.groupBy({
            by: ["variantId"],
            where: {
                variantId: { not: null },
                order: {
                    storeId,
                    createdAt: { gte, lt },
                    status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
                },
            },
            _sum: { quantity: true, total: true },
        }),
        prisma.storeAnalyticsEvent.findMany({
            where: {
                storeId,
                createdAt: { gte, lt },
                type: { in: ["PRODUCT_VIEW", "PRODUCT_CLICK"] },
            },
            select: {
                type: true,
                visitorId: true,
                productGroupId: true,
            },
        }),
    ]);
    const variantIds = grouped
        .map((row) => row.variantId)
        .filter((id) => Boolean(id));
    const variants = variantIds.length
        ? await prisma.productVariant.findMany({
            where: { id: { in: variantIds } },
            select: { id: true, productGroupId: true },
        })
        : [];
    const variantGroupMap = new Map(variants.map((variant) => [variant.id, variant.productGroupId]));
    const sales = new Map();
    for (const row of grouped) {
        if (!row.variantId)
            continue;
        const productGroupId = variantGroupMap.get(row.variantId);
        if (!productGroupId)
            continue;
        const entry = sales.get(productGroupId) ?? { unitsSold: 0, revenue: 0 };
        entry.unitsSold += row._sum.quantity ?? 0;
        entry.revenue += Number(row._sum.total ?? 0);
        sales.set(productGroupId, entry);
    }
    const engagement = new Map();
    const clickedVisitorIds = new Set();
    let productViews = 0;
    let productClicks = 0;
    for (const event of productEvents) {
        if (event.type === "PRODUCT_VIEW") {
            productViews += 1;
        }
        else {
            productClicks += 1;
            clickedVisitorIds.add(event.visitorId);
        }
        if (!event.productGroupId)
            continue;
        const product = engagement.get(event.productGroupId) ?? {
            productViews: 0,
            productClicks: 0,
            clickedVisitorIds: new Set(),
        };
        if (event.type === "PRODUCT_VIEW") {
            product.productViews += 1;
        }
        else {
            product.productClicks += 1;
            product.clickedVisitorIds.add(event.visitorId);
        }
        engagement.set(event.productGroupId, product);
    }
    const unitsSold = [...sales.values()].reduce((sum, entry) => sum + entry.unitsSold, 0);
    const revenue = [...sales.values()].reduce((sum, entry) => sum + entry.revenue, 0);
    const productsSold = [...sales.values()].filter((entry) => entry.unitsSold > 0).length;
    return {
        metrics: {
            revenue: round2(revenue),
            unitsSold,
            productsSold,
            averageUnitsPerOrder: validOrders > 0 ? round2(unitsSold / validOrders) : 0,
            productViews,
            productClicks,
            clickedVisitors: clickedVisitorIds.size,
            viewToClickRate: productViews > 0 ? round2((productClicks / productViews) * 100) : 0,
        },
        sales,
        engagement,
    };
};
export const getAnalyticsProductSummary = async (storeId, start, endExclusive, limit = 10) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const [current, previous] = await Promise.all([
        computeProductWindow(storeId, range.start, range.endExclusive),
        range.prevStart && range.prevEnd
            ? computeProductWindow(storeId, range.prevStart, range.prevEnd)
            : Promise.resolve(null),
    ]);
    const productIds = new Set([
        ...current.sales.keys(),
        ...current.engagement.keys(),
    ]);
    const productGroups = productIds.size
        ? await prisma.productGroup.findMany({
            where: { id: { in: [...productIds] }, storeId },
            select: {
                id: true,
                title: true,
                brand: true,
                category: { select: { name: true } },
                variants: {
                    select: { images: { select: { url: true, isCover: true } } },
                },
            },
        })
        : [];
    const rows = productGroups.map((group) => {
        const sale = current.sales.get(group.id);
        const engagement = current.engagement.get(group.id);
        const images = group.variants.flatMap((variant) => variant.images);
        const cover = images.find((image) => image.isCover) ?? images[0];
        return {
            productGroupId: group.id,
            title: group.title,
            brand: group.brand,
            category: group.category.name,
            image: cover?.url ?? null,
            unitsSold: sale?.unitsSold ?? 0,
            revenue: round2(sale?.revenue ?? 0),
            productViews: engagement?.productViews ?? 0,
            productClicks: engagement?.productClicks ?? 0,
            clickedVisitors: engagement?.clickedVisitorIds.size ?? 0,
        };
    });
    const categoryMap = new Map();
    for (const row of rows) {
        const category = categoryMap.get(row.category) ?? {
            category: row.category,
            revenue: 0,
            unitsSold: 0,
            productViews: 0,
            productClicks: 0,
        };
        category.revenue += row.revenue;
        category.unitsSold += row.unitsSold;
        category.productViews += row.productViews;
        category.productClicks += row.productClicks;
        categoryMap.set(row.category, category);
    }
    const metric = (key) => analyticsMetric(current.metrics[key], previous ? previous.metrics[key] : null);
    const products = rows
        .sort((a, b) => b.revenue - a.revenue ||
        b.unitsSold - a.unitsSold ||
        b.productViews - a.productViews)
        .slice(0, limit);
    const categories = [...categoryMap.values()]
        .map((category) => ({
        ...category,
        revenue: round2(category.revenue),
    }))
        .sort((a, b) => b.revenue - a.revenue ||
        b.unitsSold - a.unitsSold ||
        b.productViews - a.productViews)
        .slice(0, 8);
    return {
        range: serializeRange(range),
        productRevenue: metric("revenue"),
        unitsSold: metric("unitsSold"),
        productsSold: metric("productsSold"),
        averageUnitsPerOrder: metric("averageUnitsPerOrder"),
        productViews: metric("productViews"),
        productClicks: metric("productClicks"),
        clickedVisitors: metric("clickedVisitors"),
        viewToClickRate: metric("viewToClickRate"),
        products,
        categories,
    };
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
        select: {
            buyerId: true,
            totalAmount: true,
            status: true,
            createdAt: true,
        },
    });
    const totals = new Map();
    for (const order of orders) {
        const entry = totals.get(order.buyerId) ?? {
            orders: 0,
            validOrders: 0,
            revenue: 0,
            lastOrderAt: order.createdAt,
        };
        entry.orders += 1;
        entry.lastOrderAt =
            order.createdAt > entry.lastOrderAt ? order.createdAt : entry.lastOrderAt;
        if (order.status !== "CANCELLED" &&
            order.status !== "RETURNED") {
            entry.validOrders += 1;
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
        averageOrderValue: value.validOrders > 0 ? round2(value.revenue / value.validOrders) : 0,
        lastOrderAt: value.lastOrderAt.toISOString(),
    }));
    return { range: serializeRange(range), customers };
};
const computeCustomerWindow = async (storeId, gte, lt) => {
    const [orders, firstOrders] = await Promise.all([
        prisma.order.findMany({
            where: { storeId, createdAt: { gte, lt } },
            select: { buyerId: true, totalAmount: true, status: true },
        }),
        prisma.order.groupBy({
            by: ["buyerId"],
            where: { storeId },
            _min: { createdAt: true },
        }),
    ]);
    const firstOrderMap = new Map(firstOrders
        .filter((row) => row._min.createdAt)
        .map((row) => [row.buyerId, row._min.createdAt]));
    const customerIds = new Set();
    const newCustomerIds = new Set();
    const returningCustomerIds = new Set();
    const orderCounts = new Map();
    const revenueByCustomer = new Map();
    let revenue = 0;
    let validOrders = 0;
    for (const order of orders) {
        customerIds.add(order.buyerId);
        orderCounts.set(order.buyerId, (orderCounts.get(order.buyerId) ?? 0) + 1);
        const firstOrder = firstOrderMap.get(order.buyerId);
        if (firstOrder && firstOrder >= gte && firstOrder < lt) {
            newCustomerIds.add(order.buyerId);
        }
        else {
            returningCustomerIds.add(order.buyerId);
        }
        if (order.status !== "CANCELLED" &&
            order.status !== "RETURNED") {
            validOrders += 1;
            revenue += Number(order.totalAmount);
            revenueByCustomer.set(order.buyerId, (revenueByCustomer.get(order.buyerId) ?? 0) + Number(order.totalAmount));
        }
    }
    const customers = customerIds.size;
    const repeatCustomers = [...orderCounts.values()].filter((count) => count > 1).length;
    const valueBands = ORDER_VALUE_BUCKETS.map((bucket) => ({
        label: bucket.label,
        customers: 0,
    }));
    for (const buyerId of customerIds) {
        const spend = revenueByCustomer.get(buyerId) ?? 0;
        const index = ORDER_VALUE_BUCKETS.findIndex((bucket) => spend >= bucket.min && spend < bucket.max);
        if (index >= 0)
            valueBands[index].customers += 1;
    }
    return {
        metrics: {
            customers,
            newCustomers: newCustomerIds.size,
            returningCustomers: returningCustomerIds.size,
            repeatRate: customers > 0 ? round2((repeatCustomers / customers) * 100) : 0,
            revenue: round2(revenue),
            revenuePerCustomer: customers > 0 ? round2(revenue / customers) : 0,
            ordersPerCustomer: customers > 0 ? round2(orders.length / customers) : 0,
            averageOrderValue: validOrders > 0 ? round2(revenue / validOrders) : 0,
        },
        valueBands,
    };
};
export const getAnalyticsCustomerSummary = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const [current, previous] = await Promise.all([
        computeCustomerWindow(storeId, range.start, range.endExclusive),
        range.prevStart && range.prevEnd
            ? computeCustomerWindow(storeId, range.prevStart, range.prevEnd)
            : Promise.resolve(null),
    ]);
    const metric = (key) => analyticsMetric(current.metrics[key], previous ? previous.metrics[key] : null);
    return {
        range: serializeRange(range),
        customers: metric("customers"),
        newCustomers: metric("newCustomers"),
        returningCustomers: metric("returningCustomers"),
        repeatRate: metric("repeatRate"),
        revenue: metric("revenue"),
        revenuePerCustomer: metric("revenuePerCustomer"),
        ordersPerCustomer: metric("ordersPerCustomer"),
        averageOrderValue: metric("averageOrderValue"),
        valueBands: current.valueBands,
    };
};
/** Refund rows that still count as money leaving the store. */
const REFUND_COUNTED_STATUSES = ["PENDING", "PROCESSING", "SUCCESS"];
const computeSalesWindow = async (storeId, gte, lt) => {
    const [orders, unitGroups, refunds] = await Promise.all([
        prisma.order.findMany({
            where: { storeId, createdAt: { gte, lt } },
            select: {
                id: true,
                totalAmount: true,
                discountAmount: true,
                status: true,
                origin: true,
                paymentMethod: true,
            },
        }),
        prisma.orderItem.groupBy({
            by: ["orderId"],
            where: {
                order: {
                    storeId,
                    createdAt: { gte, lt },
                    status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
                },
            },
            _sum: { quantity: true },
        }),
        prisma.refund.findMany({
            where: {
                order: { is: { storeId } },
                createdAt: { gte, lt },
                status: { in: [...REFUND_COUNTED_STATUSES] },
            },
            select: {
                amount: true,
                order: { select: { origin: true } },
            },
        }),
    ]);
    let grossRevenue = 0;
    let validOrders = 0;
    let cancelled = 0;
    let discountTotal = 0;
    let ordersWithDiscount = 0;
    let revenueFromDiscounted = 0;
    let refundedAmount = 0;
    const originMap = new Map();
    const methodMap = new Map();
    const orderOriginById = new Map();
    for (const order of orders) {
        const amount = Number(order.totalAmount);
        const discount = Number(order.discountAmount);
        const isRevenueOrder = order.status !== "CANCELLED" && order.status !== "RETURNED";
        const origin = originMap.get(order.origin) ?? {
            origin: order.origin,
            orders: 0,
            revenue: 0,
            netRevenue: 0,
            averageOrderValue: 0,
            unitsSold: 0,
            discountTotal: 0,
            refundedAmount: 0,
            cancelledOrders: 0,
            cancellationRate: 0,
        };
        origin.orders += 1;
        orderOriginById.set(order.id, order.origin);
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
            origin.discountTotal += discount;
            payment.revenue += amount;
            if (discount > 0) {
                ordersWithDiscount += 1;
                revenueFromDiscounted += amount;
            }
        }
        else {
            cancelled += 1;
            origin.cancelledOrders += 1;
        }
        originMap.set(order.origin, origin);
        methodMap.set(method, payment);
    }
    for (const group of unitGroups) {
        const originName = orderOriginById.get(group.orderId);
        if (!originName)
            continue;
        const origin = originMap.get(originName);
        if (origin)
            origin.unitsSold += group._sum.quantity ?? 0;
    }
    for (const refund of refunds) {
        const amount = Number(refund.amount);
        refundedAmount += amount;
        const originName = refund.order?.origin;
        if (!originName)
            continue;
        const origin = originMap.get(originName);
        if (origin)
            origin.refundedAmount += amount;
    }
    return {
        grossRevenue: round2(grossRevenue),
        refundedAmount: round2(refundedAmount),
        orders: orders.length,
        averageOrderValue: validOrders > 0 ? round2(grossRevenue / validOrders) : 0,
        unitsSold: unitGroups.reduce((sum, group) => sum + (group._sum.quantity ?? 0), 0),
        discountTotal: round2(discountTotal),
        cancellationRate: orders.length > 0 ? round2((cancelled / orders.length) * 100) : 0,
        refundRate: grossRevenue > 0 ? round2((refundedAmount / grossRevenue) * 100) : 0,
        byOrigin: [...originMap.values()]
            .map((row) => {
            const paidOrders = row.orders - row.cancelledOrders;
            return {
                ...row,
                revenue: round2(row.revenue),
                netRevenue: round2(row.revenue - row.refundedAmount),
                averageOrderValue: paidOrders > 0 ? round2(row.revenue / paidOrders) : 0,
                discountTotal: round2(row.discountTotal),
                refundedAmount: round2(row.refundedAmount),
                cancellationRate: row.orders > 0
                    ? round2((row.cancelledOrders / row.orders) * 100)
                    : 0,
            };
        })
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
const computeVisitorsWindow = async (storeId, gte, lt) => {
    const events = await loadAnalyticsEvents(storeId, gte, lt);
    const scope = accumulateEvents(events);
    return {
        visitors: scope.visitorIds.size,
        sessions: scope.sessions.size,
        pageViews: scope.pageViews,
        productViews: scope.productViews,
        productClicks: scope.productClicks,
        storefrontOpens: scope.storefrontOpenSessions.size,
        bounceRate: bounceRateOf(scope.sessions),
        averageSessionSeconds: averageSessionSecondsOf(scope.sessions),
        byChannel: buildChannelRows(scope),
        topProducts: await buildProductRows(storeId, scope),
    };
};
export const getAnalyticsVisitors = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const current = await computeVisitorsWindow(storeId, range.start, range.endExclusive);
    const previous = range.prevStart && range.prevEnd
        ? await computeVisitorsWindow(storeId, range.prevStart, range.prevEnd)
        : null;
    return {
        range: serializeRange(range),
        visitors: analyticsMetric(current.visitors, previous?.visitors),
        sessions: analyticsMetric(current.sessions, previous?.sessions),
        pageViews: analyticsMetric(current.pageViews, previous?.pageViews),
        productViews: analyticsMetric(current.productViews, previous?.productViews),
        productClicks: analyticsMetric(current.productClicks, previous?.productClicks),
        storefrontOpens: analyticsMetric(current.storefrontOpens, previous?.storefrontOpens),
        bounceRate: analyticsMetric(current.bounceRate, previous?.bounceRate),
        averageSessionSeconds: analyticsMetric(current.averageSessionSeconds, previous?.averageSessionSeconds),
        byChannel: current.byChannel,
        topProducts: current.topProducts,
    };
};
export const getAnalyticsTrafficSources = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const currentEvents = await loadAnalyticsEvents(storeId, range.start, range.endExclusive);
    const current = accumulateEvents(currentEvents);
    const previous = range.prevStart && range.prevEnd
        ? accumulateEvents(await loadAnalyticsEvents(storeId, range.prevStart, range.prevEnd))
        : null;
    return {
        range: serializeRange(range),
        summary: {
            visitors: analyticsMetric(current.visitorIds.size, previous?.visitorIds.size),
            sessions: analyticsMetric(current.sessions.size, previous?.sessions.size),
            pageViews: analyticsMetric(current.pageViews, previous?.pageViews),
            productViews: analyticsMetric(current.productViews, previous?.productViews),
            productClicks: analyticsMetric(current.productClicks, previous?.productClicks),
            bounceRate: analyticsMetric(bounceRateOf(current.sessions), previous ? bounceRateOf(previous.sessions) : null),
        },
        sources: buildSourceRows(current),
        campaigns: buildCampaignRows(current),
        byChannel: buildChannelRows(current),
    };
};
export const getAnalyticsStorefront = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const currentEvents = await loadAnalyticsEvents(storeId, range.start, range.endExclusive, "STOREFRONT");
    const current = accumulateEvents(currentEvents);
    let previous = null;
    if (range.prevStart && range.prevEnd) {
        previous = accumulateEvents(await loadAnalyticsEvents(storeId, range.prevStart, range.prevEnd, "STOREFRONT"));
    }
    const visitors = current.visitorIds.size;
    const clickedVisitors = current.productClickVisitorIds.size;
    const previousVisitors = previous?.visitorIds.size ?? 0;
    const previousClickedVisitors = previous?.productClickVisitorIds.size ?? 0;
    const clickedVisitorRate = visitors > 0 ? round2((clickedVisitors / visitors) * 100) : 0;
    const previousClickedVisitorRate = previousVisitors > 0
        ? round2((previousClickedVisitors / previousVisitors) * 100)
        : 0;
    const trend = buildStorefrontTrend(currentEvents, range);
    return {
        range: serializeRange(range),
        granularity: trend.granularity,
        storefrontOpens: analyticsMetric(current.storefrontOpenSessions.size, previous?.storefrontOpenSessions.size),
        visitors: analyticsMetric(visitors, previous?.visitorIds.size),
        sessions: analyticsMetric(current.sessions.size, previous?.sessions.size),
        pageViews: analyticsMetric(current.pageViews, previous?.pageViews),
        productViews: analyticsMetric(current.productViews, previous?.productViews),
        productClicks: analyticsMetric(current.productClicks, previous?.productClicks),
        bounceRate: analyticsMetric(bounceRateOf(current.sessions), previous ? bounceRateOf(previous.sessions) : null),
        averageSessionSeconds: analyticsMetric(averageSessionSecondsOf(current.sessions), previous ? averageSessionSecondsOf(previous.sessions) : null),
        clickedVisitorRate: analyticsMetric(clickedVisitorRate, previous ? previousClickedVisitorRate : null),
        byChannel: buildChannelRows(current),
        topPages: buildTopPages(current),
        topProducts: await buildProductRows(storeId, current),
        sources: buildStorefrontSources(current),
        points: trend.points,
    };
};
export const getAnalyticsDailyStats = async (storeId, start, endExclusive) => {
    const range = await resolveAnalyticsRange(storeId, start, endExclusive);
    const points = await loadStoreDailyStats(storeId, range.start, range.endExclusive);
    return {
        range: serializeRange(range),
        granularity: "day",
        points,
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
