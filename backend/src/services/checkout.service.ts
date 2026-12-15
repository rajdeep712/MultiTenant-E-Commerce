import { randomBytes } from "crypto";

import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";
import {
  createCashfreeOrder,
  getCashfreeEnvironment,
  getCashfreeOrder,
  getCashfreeOrderPayments,
} from "../integrations/cashfree/client.js";
import type {
  CashfreeOrderResponse,
  CashfreePaymentEntity,
  CashfreeVendorSplit,
} from "../integrations/cashfree/types.js";
import { AppError } from "../utils/appError.js";
import { createOrderNotification } from "./notification.service.js";
import { refreshStoreDailyStatsForOrdersSafely } from "./storeDailyStat.service.js";
import { invalidateProductGroups } from "./catalog-cache.service.js";

const CURRENCY = "INR";
const FREE_SHIPPING_THRESHOLD_PAISE = 49900;
const FLAT_SHIPPING_PAISE = 4900;
const MAX_CASHFREE_VENDORS = 5;

const round2 = (n: number): number => Math.round(n * 100) / 100;
const toPaise = (n: number): number => Math.round(n * 100);

export const shippingForSubtotal = (subtotal: number): number =>
  subtotal > 0 && toPaise(subtotal) >= FREE_SHIPPING_THRESHOLD_PAISE
    ? 0
    : FLAT_SHIPPING_PAISE / 100;

/**
 * Splits an integer paise amount proportionally across weights using the
 * largest-remainder method so the allocations always add up exactly.
 */
export function allocateProportionally(
  totalPaise: number,
  weights: number[],
): number[] {
  const sum = weights.reduce((acc, weight) => acc + weight, 0);
  if (totalPaise <= 0 || sum <= 0) return weights.map(() => 0);

  const exact = weights.map((weight) => (totalPaise * weight) / sum);
  const floors = exact.map((value) => Math.floor(value));
  let remainder = totalPaise - floors.reduce((acc, value) => acc + value, 0);

  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);

  for (const entry of order) {
    if (remainder <= 0) break;
    floors[entry.index] += 1;
    remainder -= 1;
  }

  return floors;
}

const generateOrderNumber = (index: number): string =>
  `MKT-${Date.now().toString(36).toUpperCase()}-${randomBytes(2)
    .toString("hex")
    .toUpperCase()}-${index + 1}`;

const sanitizePhone = (value: string | null | undefined): string =>
  (value || "").replace(/\D/g, "").slice(-10);

const getFrontendUrl = (): string =>
  (
    process.env.FRONTEND_URL ||
    process.env.CLIENT_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");

const getBackendUrl = (): string =>
  (
    process.env.BACKEND_PUBLIC_URL ||
    process.env.API_PUBLIC_URL ||
    "http://localhost:5000"
  ).replace(/\/$/, "");

interface CheckoutCreationInput {
  userId: string;
  addressId: string;
  idempotencyKey?: string;
  storeId?: string;
}

const checkoutVariantInclude =
  Prisma.validator<Prisma.ProductVariantInclude>()({
    inventory: { select: { quantity: true } },
    images: {
      orderBy: { isCover: "desc" },
      select: { url: true, isCover: true },
    },
    productGroup: {
      include: {
        store: {
          include: {
            owner: {
              include: {
                sellerApplication: {
                  select: {
                    cashfreeVendorId: true,
                    cashfreeVendorStatus: true,
                  },
                },
              },
            },
          },
        },
      },
    },
  });

type CheckoutVariant = Prisma.ProductVariantGetPayload<{
  include: typeof checkoutVariantInclude;
}>;

interface CheckoutSourceItem {
  variantId: string;
  quantity: number;
  variant: CheckoutVariant;
}

const currentCashfreeEnv = (): string =>
  getCashfreeEnvironment().toUpperCase();

/**
 * Manually configured vendor IDs may not have a local status yet. Treat a
 * null status as eligible (Cashfree validates the vendor when the order is
 * created) but never use a vendor explicitly marked inactive/deleted.
 */
const usableVendorId = (application: {
  cashfreeVendorId: string | null;
  cashfreeVendorStatus: string | null;
} | null | undefined): string | null => {
  if (!application?.cashfreeVendorId) return null;
  const status = application.cashfreeVendorStatus?.trim().toUpperCase();
  if (status && status !== "ACTIVE") return null;
  return application.cashfreeVendorId;
};

export interface CheckoutStoreSummary {
  storeId: string;
  storeName: string;
  storeSlug: string;
  subtotal: number;
  shippingAmount: number;
  totalAmount: number;
  maxReturnDays: number;
}

export interface CheckoutSummary {
  checkoutId: string;
  status: string;
  origin: string;
  cashfreeOrderId: string | null;
  paymentSessionId: string | null;
  cashfreeEnv: string | null;
  subtotal: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  paidAt: string | null;
  expiresAt: string | null;
  stores: CheckoutStoreSummary[];
  orders: {
    orderNumber: string;
    storeId: string;
    storeName: string;
    status: string;
    paymentStatus: string;
    totalAmount: number;
  }[];
}

const serializeCheckout = (checkout: {
  id: string;
  status: string;
  origin: string;
  cashfreeOrderId: string | null;
  paymentSessionId: string | null;
  cashfreeEnv: string | null;
  subtotal: unknown;
  shippingAmount: unknown;
  taxAmount: unknown;
  totalAmount: unknown;
  currency: string;
  paidAt: Date | null;
  expiresAt: Date | null;
  stores: {
    storeId: string;
    storeName: string;
    storeSlug: string;
    subtotal: unknown;
    shippingAllocation: unknown;
    totalAmount: unknown;
    maxReturnDays: number;
  }[];
  orders: {
    orderNumber: string;
    storeId: string;
    status: string;
    paymentStatus: string;
    totalAmount: unknown;
    store: { name: string };
  }[];
}): CheckoutSummary => ({
  checkoutId: checkout.id,
  status: checkout.status,
  origin: checkout.origin,
  cashfreeOrderId: checkout.cashfreeOrderId,
  paymentSessionId: checkout.paymentSessionId,
  cashfreeEnv: checkout.cashfreeEnv,
  subtotal: round2(Number(checkout.subtotal)),
  shippingAmount: round2(Number(checkout.shippingAmount)),
  taxAmount: round2(Number(checkout.taxAmount)),
  totalAmount: round2(Number(checkout.totalAmount)),
  currency: checkout.currency,
  paidAt: checkout.paidAt?.toISOString() ?? null,
  expiresAt: checkout.expiresAt?.toISOString() ?? null,
  stores: checkout.stores.map((store) => ({
    storeId: store.storeId,
    storeName: store.storeName,
    storeSlug: store.storeSlug,
    subtotal: round2(Number(store.subtotal)),
    shippingAmount: round2(Number(store.shippingAllocation)),
    totalAmount: round2(Number(store.totalAmount)),
    maxReturnDays: store.maxReturnDays,
  })),
  orders: checkout.orders.map((order) => ({
    orderNumber: order.orderNumber,
    storeId: order.storeId,
    storeName: order.store.name,
    status: order.status,
    paymentStatus: order.paymentStatus,
    totalAmount: round2(Number(order.totalAmount)),
  })),
});

export const getCheckoutSummary = async (
  userId: string,
  key: string,
): Promise<CheckoutSummary> => {
  const checkout = await prisma.checkout.findFirst({
    where: {
      buyerId: userId,
      OR: [{ id: key }, { cashfreeOrderId: key }],
    },
    include: {
      stores: true,
      orders: {
        include: { store: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!checkout) {
    throw new AppError("Checkout not found.", "CHECKOUT_NOT_FOUND", 404);
  }

  return serializeCheckout(checkout);
};

/**
 * Creates the local checkout snapshot, then creates one Cashfree order for the
 * whole cart. Internal orders are only created once payment is confirmed.
 */
export const createCheckout = async ({
  userId,
  addressId,
  idempotencyKey,
  storeId,
}: CheckoutCreationInput): Promise<CheckoutSummary> => {
  const assertCheckoutIntent = (existing: {
    origin: string;
    stores: { storeId: string }[];
  }) => {
    if (storeId) {
      if (
        existing.origin !== "TENANT" ||
        existing.stores.length !== 1 ||
        existing.stores[0].storeId !== storeId
      ) {
        throw new AppError(
          "This checkout was created for a different store.",
          "IDEMPOTENCY_STORE_MISMATCH",
          409,
        );
      }
      return;
    }

    if (existing.origin !== "MARKETPLACE") {
      throw new AppError(
        "This checkout was created for a different cart.",
        "IDEMPOTENCY_STORE_MISMATCH",
        409,
      );
    }
  };

  if (idempotencyKey) {
    const existing = await prisma.checkout.findFirst({
      where: { buyerId: userId, idempotencyKey },
      select: {
        id: true,
        origin: true,
        stores: { select: { storeId: true } },
      },
    });
    if (existing) {
      assertCheckoutIntent(existing);
      return getCheckoutSummary(userId, existing.id);
    }
  }

  const [user, address] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true },
    }),
    prisma.address.findFirst({ where: { id: addressId, userId } }),
  ]);

  if (!user) {
    throw new AppError("User not found.", "USER_NOT_FOUND", 404);
  }

  if (!address) {
    throw new AppError(
      "Select a valid delivery address.",
      "ADDRESS_NOT_FOUND",
      400,
    );
  }

  let scopedItems: CheckoutSourceItem[];

  if (storeId) {
    const store = await prisma.store.findFirst({
      where: { id: storeId, isActive: true },
      select: { id: true },
    });

    if (!store) {
      throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
    }

    scopedItems = await prisma.storeCartItem.findMany({
      where: { userId, storeId },
      orderBy: { createdAt: "asc" },
      include: { variant: { include: checkoutVariantInclude } },
    });

    if (scopedItems.length === 0) {
      throw new AppError(
        "Your cart for this store is empty.",
        "CART_EMPTY",
        409,
      );
    }
  } else {
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { variant: { include: checkoutVariantInclude } } } },
    });

    if (!cart || cart.items.length === 0) {
      throw new AppError("Your cart is empty.", "CART_EMPTY", 409);
    }

    scopedItems = cart.items;
  }

  for (const item of scopedItems) {
    const variant = item.variant;
    const stock = variant.inventory?.quantity ?? 0;

    if (
      variant.status !== "PUBLISHED" ||
      variant.productGroup.status !== "PUBLISHED"
    ) {
      throw new AppError(
        `${variant.productGroup.title} is no longer available.`,
        "VARIANT_UNAVAILABLE",
        409,
      );
    }

    if (
      variant.variantStatus === "OUT_OF_STOCK" ||
      stock < item.quantity
    ) {
      throw new AppError(
        `Only ${stock} unit(s) of ${variant.productGroup.title} are available.`,
        "INSUFFICIENT_STOCK",
        409,
      );
    }
  }

  const subtotal = scopedItems.reduce(
    (sum, item) => sum + Number(item.variant.sellingPrice) * item.quantity,
    0,
  );
  const shipping = shippingForSubtotal(subtotal);
  const tax = 0;

  type StoreGroup = {
    store: CheckoutSourceItem["variant"]["productGroup"]["store"];
    items: CheckoutSourceItem[];
    subtotal: number;
    maxReturnDays: number;
  };

  const groups = new Map<string, StoreGroup>();
  for (const item of scopedItems) {
    const store = item.variant.productGroup.store;
    const existing = groups.get(store.id);
    const lineTotal = Number(item.variant.sellingPrice) * item.quantity;

    if (existing) {
      existing.items.push(item);
      existing.subtotal += lineTotal;
      existing.maxReturnDays = Math.max(
        existing.maxReturnDays,
        item.variant.returnPeriodDays,
      );
    } else {
      groups.set(store.id, {
        store,
        items: [item],
        subtotal: lineTotal,
        maxReturnDays: item.variant.returnPeriodDays,
      });
    }
  }

  const groupList = [...groups.values()];
  const storeSubtotalsPaise = groupList.map((group) =>
    toPaise(group.subtotal),
  );
  const shippingAllocations = allocateProportionally(
    toPaise(shipping),
    storeSubtotalsPaise,
  );

  const total = round2(subtotal + shipping + tax);
  const checkoutId = `co_${randomBytes(12).toString("hex")}`;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.checkout.create({
        data: {
          id: checkoutId,
          buyerId: userId,
          idempotencyKey: idempotencyKey ?? null,
          origin: storeId ? "TENANT" : "MARKETPLACE",
          status: "PENDING",
          subtotal: round2(subtotal),
          shippingAmount: shipping,
          taxAmount: tax,
          discountAmount: 0,
          totalAmount: total,
          currency: CURRENCY,
          addressSnapshot: {
            id: address.id,
            name: address.name,
            phone: address.phone,
            line1: address.line1,
            area: address.area,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
            country: address.country,
          },
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });

      for (let index = 0; index < groupList.length; index += 1) {
        const group = groupList[index];
        const shippingPaise = shippingAllocations[index] ?? 0;
        const storeTotal = group.subtotal + shippingPaise / 100;
        const vendorId = usableVendorId(group.store.owner.sellerApplication);

        const checkoutStore = await tx.checkoutStore.create({
          data: {
            checkoutId,
            storeId: group.store.id,
            vendorId,
            storeName: group.store.name,
            storeSlug: group.store.slug,
            subtotal: round2(group.subtotal),
            shippingAllocation: round2(shippingPaise / 100),
            taxAmount: 0,
            totalAmount: round2(storeTotal),
            maxReturnDays: group.maxReturnDays,
            splitAmountPaise: toPaise(storeTotal),
          },
        });

        await tx.checkoutItem.createMany({
          data: group.items.map((item) => ({
            checkoutId,
            checkoutStoreId: checkoutStore.id,
            variantId: item.variantId,
            productGroupId: item.variant.productGroupId,
            title: item.variant.productGroup.title,
            variantName: item.variant.name,
            sku: item.variant.sku,
            image:
              item.variant.images.find((image) => image.isCover)?.url ??
              item.variant.images[0]?.url ??
              null,
            sellingPrice: item.variant.sellingPrice,
            actualPrice: item.variant.actualPrice,
            quantity: item.quantity,
            lineTotal: round2(
              Number(item.variant.sellingPrice) * item.quantity,
            ),
            returnPeriodDays: item.variant.returnPeriodDays,
          })),
        });
      }
    });
  } catch (error) {
    if (
      idempotencyKey &&
      (error as { code?: string }).code === "P2002"
    ) {
      const existing = await prisma.checkout.findFirst({
        where: { buyerId: userId, idempotencyKey },
        select: {
          id: true,
          origin: true,
          paymentSessionId: true,
          stores: { select: { storeId: true } },
        },
      });
      if (existing?.paymentSessionId) {
        assertCheckoutIntent(existing);
        return getCheckoutSummary(userId, existing.id);
      }
      throw new AppError(
        "This checkout is already being created. Please retry in a moment.",
        "CHECKOUT_IN_PROGRESS",
        409,
      );
    }
    throw error;
  }

  const vendorTotals = new Map<string, number>();
  for (const [index, group] of groupList.entries()) {
    const vendorId = usableVendorId(group.store.owner.sellerApplication);
    if (!vendorId) continue;
    const value = vendorTotals.get(vendorId) ?? 0;
    vendorTotals.set(
      vendorId,
      value + (storeSubtotalsPaise[index] ?? 0) + (shippingAllocations[index] ?? 0),
    );
  }

  if (vendorTotals.size > MAX_CASHFREE_VENDORS) {
    await prisma.checkout.update({
      where: { id: checkoutId },
      data: { status: "FAILED" },
    });
    throw new AppError(
      "A single payment can be split across at most five sellers.",
      "TOO_MANY_VENDORS",
      409,
    );
  }

  const splitPaise = [...vendorTotals.values()].reduce(
    (sum, paise) => sum + paise,
    0,
  );
  if (splitPaise > toPaise(total)) {
    await prisma.checkout.update({
      where: { id: checkoutId },
      data: { status: "FAILED" },
    });
    throw new AppError(
      "The seller payment split exceeds the checkout total.",
      "INVALID_PAYMENT_SPLIT",
      409,
    );
  }

  const splits: CashfreeVendorSplit[] = [...vendorTotals.entries()].map(
    ([vendorId, paise]) => ({ vendor_id: vendorId, amount: round2(paise / 100) }),
  );

  const cashfreeOrderId = `chk_${checkoutId.replace(/^co_/, "")}`;
  const customerPhone = sanitizePhone(address.phone || user.phone);
  if (customerPhone.length !== 10) {
    await prisma.checkout.update({
      where: { id: checkoutId },
      data: { status: "FAILED" },
    });
    throw new AppError(
      "A valid 10-digit phone number is required for payment.",
      "INVALID_PHONE",
      400,
    );
  }

  try {
    const order = await createCashfreeOrder(
      {
        order_id: cashfreeOrderId,
        order_amount: total,
        order_currency: "INR",
        customer_details: {
          customer_id: userId,
          customer_name: address.name || user.name,
          customer_email: user.email,
          customer_phone: customerPhone,
        },
        order_meta: {
          return_url: `${getFrontendUrl()}/checkout/verify?checkout_id=${checkoutId}&order_id={order_id}`,
          notify_url: `${getBackendUrl()}/api/webhooks/cashfree`,
        },
        order_note: `Marketly checkout ${checkoutId.slice(-8)}`,
        ...(splits.length > 0 ? { order_splits: splits } : {}),
      },
      checkoutId,
    );

    await prisma.checkout.update({
      where: { id: checkoutId },
      data: {
        cashfreeOrderId: order.order_id ?? cashfreeOrderId,
        paymentSessionId: order.payment_session_id ?? null,
        cashfreeEnv: currentCashfreeEnv(),
      },
    });
  } catch (error) {
    await prisma.checkout.update({
      where: { id: checkoutId },
      data: { status: "FAILED" },
    });

    throw new AppError(
      error instanceof Error
        ? error.message
        : "Could not start the payment. Please try again.",
      "PAYMENT_INIT_FAILED",
      502,
    );
  }

  return getCheckoutSummary(userId, checkoutId);
};

interface FinalizePaymentDetails {
  payment?: CashfreePaymentEntity | null;
  cashfreeOrder?: CashfreeOrderResponse | null;
}

/**
 * Finalizes a paid checkout exactly once. Must be called with an authoritative
 * Cashfree PAID status (server verification or a verified webhook).
 */
export const finalizeCheckout = async (
  checkoutId: string,
  details: FinalizePaymentDetails = {},
): Promise<CheckoutSummary> => {
  const existing = await prisma.checkout.findUnique({
    where: { id: checkoutId },
    include: {
      stores: true,
      orders: { include: { store: { select: { name: true } } } },
    },
  });

  if (!existing) {
    throw new AppError("Checkout not found.", "CHECKOUT_NOT_FOUND", 404);
  }

  if (existing.status === "PAID" && existing.orders.length > 0) {
    return serializeCheckout(existing);
  }

  if (existing.cashfreeEnv && existing.cashfreeEnv !== currentCashfreeEnv()) {
    throw new AppError(
      "This checkout belongs to a different payment environment.",
      "PAYMENT_ENV_MISMATCH",
      409,
    );
  }

  const cashfreeOrder = details.cashfreeOrder;
  if (!cashfreeOrder || cashfreeOrder.order_status !== "PAID") {
    throw new AppError(
      "Cashfree has not confirmed this payment.",
      "PAYMENT_NOT_CONFIRMED",
      409,
    );
  }

  if (cashfreeOrder.order_id !== existing.cashfreeOrderId) {
    throw new AppError(
      "The payment order does not match this checkout.",
      "PAYMENT_ORDER_MISMATCH",
      409,
    );
  }

  const expectedPaise = toPaise(Number(existing.totalAmount));
  const paidPaise = toPaise(Number(cashfreeOrder.order_amount));
  if (
    !Number.isFinite(paidPaise) ||
    paidPaise !== expectedPaise ||
    cashfreeOrder.order_currency !== existing.currency
  ) {
    throw new AppError(
      "The paid amount does not match this checkout.",
      "PAYMENT_AMOUNT_MISMATCH",
      409,
    );
  }

  const payment =
    details.payment?.payment_status === "SUCCESS" ? details.payment : null;

  if (
    payment?.payment_amount != null &&
    toPaise(Number(payment.payment_amount)) !== expectedPaise
  ) {
    throw new AppError(
      "The captured payment amount does not match this checkout.",
      "PAYMENT_AMOUNT_MISMATCH",
      409,
    );
  }

  if (
    payment?.payment_currency &&
    payment.payment_currency !== existing.currency
  ) {
    throw new AppError(
      "The captured payment currency does not match this checkout.",
      "PAYMENT_CURRENCY_MISMATCH",
      409,
    );
  }

  const cashfreeOrderId = existing.cashfreeOrderId;
  const paidAt =
    payment?.payment_time && !Number.isNaN(new Date(payment.payment_time).getTime())
      ? new Date(payment.payment_time)
      : new Date();

  const createdOrdersForStats: { storeId: string; createdAt: Date }[] = [];
  const affectedGroupsByStore = new Map<string, Set<string>>();

  await prisma.$transaction(async (tx) => {
    const current = await tx.checkout.findUnique({
      where: { id: checkoutId },
      include: { stores: true, items: true, orders: true },
    });

    if (!current) {
      throw new AppError("Checkout not found.", "CHECKOUT_NOT_FOUND", 404);
    }

    if (current.status === "PAID" && current.orders.length > 0) {
      return;
    }

    // Verify every stored amount before creating orders. These values were
    // computed by the backend at checkout creation and never came from the
    // browser; this check catches corrupt/tampered rows as well.
    const itemsByStore = new Map<string, typeof current.items>();
    const requiredByVariant = new Map<
      string,
      { quantity: number; title: string }
    >();
    let itemSubtotalPaise = 0;

    for (const item of current.items) {
      if (item.quantity < 1) {
        throw new AppError(
          "Checkout contains an invalid quantity.",
          "INVALID_CHECKOUT_QUANTITY",
          409,
        );
      }

      if (!item.variantId) {
        throw new AppError(
          "Checkout contains a product that is no longer available.",
          "CHECKOUT_ITEM_UNAVAILABLE",
          409,
        );
      }

      const linePaise = toPaise(Number(item.lineTotal));
      const expectedLinePaise = toPaise(
        Number(item.sellingPrice) * item.quantity,
      );
      if (linePaise !== expectedLinePaise) {
        throw new AppError(
          "Checkout item totals are inconsistent.",
          "CHECKOUT_TOTAL_MISMATCH",
          409,
        );
      }

      itemSubtotalPaise += linePaise;

      const storeItems = itemsByStore.get(item.checkoutStoreId) ?? [];
      storeItems.push(item);
      itemsByStore.set(item.checkoutStoreId, storeItems);

      const required = requiredByVariant.get(item.variantId);
      if (required) {
        required.quantity += item.quantity;
      } else {
        requiredByVariant.set(item.variantId, {
          quantity: item.quantity,
          title: item.title,
        });
      }
    }

    let storeTotalPaise = 0;
    let storeShippingPaise = 0;
    let storeTaxPaise = 0;

    for (const store of current.stores) {
      const storeItems = itemsByStore.get(store.id) ?? [];
      const storeSubtotalPaise = storeItems.reduce(
        (sum, item) => sum + toPaise(Number(item.lineTotal)),
        0,
      );
      const shippingPaise = toPaise(Number(store.shippingAllocation));
      const taxPaise = toPaise(Number(store.taxAmount));
      const totalPaise = toPaise(Number(store.totalAmount));

      if (
        storeSubtotalPaise !== toPaise(Number(store.subtotal)) ||
        totalPaise !== storeSubtotalPaise + shippingPaise + taxPaise
      ) {
        throw new AppError(
          "Checkout store totals are inconsistent.",
          "CHECKOUT_TOTAL_MISMATCH",
          409,
        );
      }

      storeTotalPaise += totalPaise;
      storeShippingPaise += shippingPaise;
      storeTaxPaise += taxPaise;
    }

    if (
      itemSubtotalPaise !== toPaise(Number(current.subtotal)) ||
      storeShippingPaise !== toPaise(Number(current.shippingAmount)) ||
      storeTaxPaise !== toPaise(Number(current.taxAmount)) ||
      storeTotalPaise !== toPaise(Number(current.totalAmount)) ||
      storeTotalPaise !==
        itemSubtotalPaise + storeShippingPaise + storeTaxPaise
    ) {
      throw new AppError(
        "Checkout totals are inconsistent.",
        "CHECKOUT_TOTAL_MISMATCH",
        409,
      );
    }

    // Stock is checked in the database before any order row is created. The
    // conditional decrement below still protects against concurrent payments.
    const inventories = await tx.inventory.findMany({
      where: {
        productVariantId: { in: [...requiredByVariant.keys()] },
      },
      select: { productVariantId: true, quantity: true },
    });
    const stockByVariant = new Map(
      inventories.map((inventory) => [
        inventory.productVariantId,
        inventory.quantity,
      ]),
    );

    for (const [variantId, required] of requiredByVariant) {
      const available = Math.max(0, stockByVariant.get(variantId) ?? 0);
      if (required.quantity > available) {
        throw new AppError(
          `Only ${available} unit(s) of ${required.title} are available.`,
          "INSUFFICIENT_STOCK",
          409,
        );
      }
    }

    for (let index = 0; index < current.stores.length; index += 1) {
      const store = current.stores[index];
      const items = current.items.filter(
        (item) => item.checkoutStoreId === store.id,
      );

      if (items.length === 0) continue;

      const orderNumber = generateOrderNumber(index);
      const order = await tx.order.create({
        data: {
          orderNumber,
          checkoutId: current.id,
          buyerId: current.buyerId,
          storeId: store.storeId,
          subtotal: store.subtotal,
          taxAmount: store.taxAmount,
          shippingAmount: store.shippingAllocation,
          discountAmount: 0,
          platformFeeAmount: 0,
          totalAmount: store.totalAmount,
          currency: current.currency,
          origin: current.origin,
          status: "PENDING",
          paymentStatus: "PAID",
          paymentMethod: payment?.payment_group ?? payment?.payment_status ?? null,
          paymentReference: payment?.cf_payment_id
            ? String(payment.cf_payment_id)
            : null,
          gatewayOrderId: cashfreeOrderId,
          paidAt,
          returnPeriodDays: store.maxReturnDays,
          shippingAddress: current.addressSnapshot as object,
          items: {
            create: items.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
              unitPrice: item.sellingPrice,
              total: item.lineTotal,
              returnPeriodDays: item.returnPeriodDays,
            })),
          },
        },
      });

      createdOrdersForStats.push({
        storeId: store.storeId,
        createdAt: order.createdAt,
      });

      const eligibleAt = new Date(
        paidAt.getTime() + store.maxReturnDays * 24 * 60 * 60 * 1000,
      );

      await tx.settlement.create({
        data: {
          orderId: order.id,
          storeId: store.storeId,
          amount: store.totalAmount,
          currency: current.currency,
          status: "PENDING",
          eligibleAt,
        },
      });

      await createOrderNotification(tx, store.storeId, order.id);
    }

    // Orders exist at this point; deduct stock once per variant.
    for (const [variantId, required] of requiredByVariant) {
      const updated = await tx.inventory.updateMany({
        where: {
          productVariantId: variantId,
          quantity: { gte: required.quantity },
        },
        data: { quantity: { decrement: required.quantity } },
      });

      if (updated.count === 0) {
        throw new AppError(
          "Stock changed while completing your payment. Contact support.",
          "INVENTORY_CONFLICT",
          409,
        );
      }

      const inventory = await tx.inventory.findUnique({
        where: { productVariantId: variantId },
        select: { quantity: true },
      });

      if (inventory && inventory.quantity <= 0) {
        await tx.productVariant.update({
          where: { id: variantId },
          data: { variantStatus: "OUT_OF_STOCK" },
        });
      }
    }

    if (payment?.cf_payment_id) {
      await tx.payment.upsert({
        where: { cfPaymentId: String(payment.cf_payment_id) },
        create: {
          checkoutId: current.id,
          cfPaymentId: String(payment.cf_payment_id),
          cfOrderId: cashfreeOrderId,
          amount: current.totalAmount,
          currency: current.currency,
          status: payment.payment_status ?? "SUCCESS",
          method: payment.payment_group ?? null,
          rawPayload: payment as object,
          capturedAt: paidAt,
        },
        update: {
          status: payment.payment_status ?? "SUCCESS",
          method: payment.payment_group ?? null,
          rawPayload: payment as object,
          capturedAt: paidAt,
        },
      });
    } else {
      await tx.payment.create({
        data: {
          checkoutId: current.id,
          cfOrderId: cashfreeOrderId,
          amount: current.totalAmount,
          currency: current.currency,
          status: "SUCCESS",
          rawPayload: { source: "order_verification" },
          capturedAt: paidAt,
        },
      });
    }

    const variantIds = current.items
      .map((item) => item.variantId)
      .filter((variantId): variantId is string => Boolean(variantId));

    const variantGroups = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
      select: {
        productGroupId: true,
        productGroup: { select: { storeId: true } },
      },
    });
    for (const variant of variantGroups) {
      const storeId = variant.productGroup.storeId;
      const groups = affectedGroupsByStore.get(storeId) ?? new Set<string>();
      groups.add(variant.productGroupId);
      affectedGroupsByStore.set(storeId, groups);
    }

    if (current.origin === "TENANT") {
      await tx.storeCartItem.deleteMany({
        where: {
          userId: current.buyerId,
          storeId: { in: current.stores.map((store) => store.storeId) },
          variantId: { in: variantIds },
        },
      });
    } else {
      const cart = await tx.cart.findUnique({
        where: { userId: current.buyerId },
        select: { id: true },
      });
      if (cart) {
        await tx.cartItem.deleteMany({
          where: { cartId: cart.id, variantId: { in: variantIds } },
        });
      }
    }

    await tx.checkout.update({
      where: { id: current.id },
      data: { status: "PAID", paidAt },
    });
  });

  await refreshStoreDailyStatsForOrdersSafely(createdOrdersForStats);

  for (const [storeId, groupIds] of affectedGroupsByStore) {
    await invalidateProductGroups(
      storeId,
      [...groupIds].map((groupId) => ({ groupId })),
    );
  }

  return getCheckoutSummary(existing.buyerId, checkoutId);
};

const pickSuccessfulPayment = (
  payments: CashfreePaymentEntity[],
): CashfreePaymentEntity | null => {
  const successful = payments.filter(
    (payment) => payment.payment_status === "SUCCESS",
  );
  if (successful.length === 0) return null;

  return successful.sort((a, b) => {
    const aTime = a.payment_time ? new Date(a.payment_time).getTime() : 0;
    const bTime = b.payment_time ? new Date(b.payment_time).getTime() : 0;
    return bTime - aTime;
  })[0];
};

/**
 * Server-side verification used by the return page. Cashfree is authoritative;
 * the browser's query string is never trusted.
 */
export const verifyCheckout = async (
  userId: string,
  key: string,
): Promise<CheckoutSummary> => {
  const checkout = await prisma.checkout.findFirst({
    where: { buyerId: userId, OR: [{ id: key }, { cashfreeOrderId: key }] },
  });

  if (!checkout) {
    throw new AppError("Checkout not found.", "CHECKOUT_NOT_FOUND", 404);
  }

  if (checkout.status === "PAID") {
    return getCheckoutSummary(userId, checkout.id);
  }

  if (checkout.cashfreeEnv && checkout.cashfreeEnv !== currentCashfreeEnv()) {
    throw new AppError(
      "This checkout belongs to a different payment environment.",
      "PAYMENT_ENV_MISMATCH",
      409,
    );
  }

  if (!checkout.cashfreeOrderId) {
    throw new AppError(
      "This checkout has no payment reference.",
      "PAYMENT_NOT_INITIALIZED",
      409,
    );
  }

  const cashfreeOrder = await getCashfreeOrder(checkout.cashfreeOrderId);

  if (cashfreeOrder.order_status === "PAID") {
    let payment: CashfreePaymentEntity | null = null;
    try {
      const payments = await getCashfreeOrderPayments(checkout.cashfreeOrderId);
      payment = pickSuccessfulPayment(payments);
    } catch {
      payment = null;
    }

    return finalizeCheckout(checkout.id, { payment, cashfreeOrder });
  }

  const expiredLocally =
    checkout.status === "PENDING" &&
    checkout.expiresAt instanceof Date &&
    checkout.expiresAt.getTime() <= Date.now();

  if (cashfreeOrder.order_status === "EXPIRED" || expiredLocally) {
    if (checkout.status !== "EXPIRED") {
      await prisma.checkout.update({
        where: { id: checkout.id },
        data: { status: "EXPIRED" },
      });
    }
  }

  return getCheckoutSummary(userId, checkout.id);
};
