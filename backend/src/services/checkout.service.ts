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
import { effectiveSizePrices } from "../utils/sizePricing.js";
import { createOrderNotification } from "./notification.service.js";
import {
  acceptanceDeadlineFor,
  enqueueOrderAcceptanceSla,
} from "../queues/acceptanceSla.queue.js";
import { refreshStoreDailyStatsForOrdersSafely } from "./storeDailyStat.service.js";
import { searchSyncQueue } from "../queues/searchSync.queue.js";
import { refreshProductStockCaches } from "./product-cache.service.js";
import {
  CartCacheUnavailableError,
  cartCacheItemField,
  cartScopeDbKey,
  normalizeSizeLabel,
  readCachedCartState,
  removeCartItemsFromCache,
  type CartScope,
} from "./cart-cache.service.js";
import { scheduleCartSync } from "./cartSync.service.js";
import { deriveStockStatus } from "../utils/stockStatus.js";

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

export interface CheckoutCouponSelection {
  storeId: string;
  code: string;
}

interface CheckoutCreationInput {
  userId: string;
  addressId: string;
  idempotencyKey?: string;
  storeId?: string;
  coupons?: CheckoutCouponSelection[];
}

const checkoutVariantInclude =
  Prisma.validator<Prisma.ProductVariantInclude>()({
    inventory: { select: { quantity: true } },
    sizeInventories: {
      select: {
        sku: true,
        sizeLabel: true,
        quantity: true,
        lowStockThreshold: true,
        variantStatus: true,
        sellingPrice: true,
        actualPrice: true,
      },
    },
    images: {
      orderBy: { isCover: "desc" },
      select: { url: true, isCover: true },
    },
    productGroup: {
      include: {
        category: { select: { id: true, parentId: true } },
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
  sizeLabel: string;
  quantity: number;
  variant: CheckoutVariant;
}

const checkoutItemPrices = (item: CheckoutSourceItem) => {
  const label = normalizeSizeLabel(item.sizeLabel);
  const sizeEntry = label
    ? item.variant.sizeInventories.find(
        (entry) => entry.sizeLabel === label,
      )
    : undefined;
  return effectiveSizePrices(item.variant, sizeEntry);
};

const checkoutItemSku = (item: CheckoutSourceItem) => {
  const label = normalizeSizeLabel(item.sizeLabel);
  const sizeEntry = label
    ? item.variant.sizeInventories.find(
        (entry) => entry.sizeLabel === label,
      )
    : undefined;
  return sizeEntry?.sku ?? item.variant.sku;
};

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
  discountAmount: number;
  couponCode: string | null;
  totalAmount: number;
  maxReturnDays: number;
}

export interface CheckoutCouponItemAllocation {
  variantId: string;
  sizeLabel: string | null;
  eligible: boolean;
  discountAmount: number;
}

export interface CheckoutCouponOffer {
  couponId: string;
  storeId: string;
  storeName: string;
  code: string;
  name: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  maxDiscountAmount: number | null;
  scope: "ALL" | "CATEGORIES" | "VARIANTS";
  eligibleSubtotal: number;
  eligibleItemCount: number;
  discountAmount: number;
  itemAllocations: CheckoutCouponItemAllocation[];
  endsAt: string | null;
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
  discountAmount: number;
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
  discountAmount: unknown;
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
    discountAmount: unknown;
    couponCode: string | null;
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
  discountAmount: round2(Number(checkout.discountAmount)),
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
    discountAmount: round2(Number(store.discountAmount)),
    couponCode: store.couponCode,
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

const loadCachedCheckoutItems = async (
  scope: CartScope,
  emptyMessage: string,
): Promise<CheckoutSourceItem[]> => {
  const state = await readCachedCartState(scope);
  if (!state) {
    throw new CartCacheUnavailableError("Cart snapshot is not cached.");
  }

  if (state.items.length === 0) {
    throw new AppError(emptyMessage, "CART_EMPTY", 409);
  }

  const variantIds = [...new Set(state.items.map((item) => item.variantId))];
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: checkoutVariantInclude,
  });
  const variantsById = new Map<string, CheckoutVariant>(
    variants.map((variant) => [variant.id, variant]),
  );

  const items = state.items.flatMap<CheckoutSourceItem>((entry) => {
    const variant = variantsById.get(entry.variantId);
    if (!variant) return [];
    return [
      {
        variantId: entry.variantId,
        sizeLabel: normalizeSizeLabel(entry.sizeLabel),
        quantity: entry.quantity,
        variant,
      },
    ];
  });

  if (items.length === 0) {
    throw new AppError(emptyMessage, "CART_EMPTY", 409);
  }

  return items;
};

const loadCheckoutSourceItems = async (
  userId: string,
  storeId?: string,
): Promise<CheckoutSourceItem[]> => {
  if (storeId) {
    const store = await prisma.store.findFirst({
      where: { id: storeId, isActive: true },
      select: { id: true },
    });

    if (!store) {
      throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
    }

    try {
      return await loadCachedCheckoutItems(
        { type: "store", storeId, userId },
        "Your cart for this store is empty.",
      );
    } catch (error) {
      if (!(error instanceof CartCacheUnavailableError)) throw error;
    }

    const items = await prisma.storeCartItem.findMany({
      where: { userId, storeId },
      orderBy: { createdAt: "asc" },
      include: { variant: { include: checkoutVariantInclude } },
    });

    if (items.length === 0) {
      throw new AppError(
        "Your cart for this store is empty.",
        "CART_EMPTY",
        409,
      );
    }

    return items;
  }

  try {
    return await loadCachedCheckoutItems(
      { type: "market", userId },
      "Your cart is empty.",
    );
  } catch (error) {
    if (!(error instanceof CartCacheUnavailableError)) throw error;
  }

  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: { include: { variant: { include: checkoutVariantInclude } } },
    },
  });

  if (!cart || cart.items.length === 0) {
    throw new AppError("Your cart is empty.", "CART_EMPTY", 409);
  }

  return cart.items;
};

const assertCheckoutItemsAvailable = (items: CheckoutSourceItem[]) => {
  const requiredByVariant = new Map<
    string,
    { quantity: number; title: string; variant: CheckoutVariant }
  >();

  for (const item of items) {
    const variant = item.variant;
    const sizeLabel = normalizeSizeLabel(item.sizeLabel);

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

    const nested = variant.sizeInventories.length > 0;
    if (nested) {
      if (!sizeLabel) {
        throw new AppError(
          `Select a size for ${variant.productGroup.title}.`,
          "SIZE_SELECTION_REQUIRED",
          409,
        );
      }

      const sizeEntry = variant.sizeInventories.find(
        (entry) => entry.sizeLabel === sizeLabel,
      );
      if (!sizeEntry) {
        throw new AppError(
          `The selected size for ${variant.productGroup.title} is no longer available.`,
          "SIZE_NOT_FOUND",
          409,
        );
      }

      const stock = Math.max(
        0,
        Math.min(sizeEntry.quantity, variant.inventory?.quantity ?? 0),
      );
      if (sizeEntry.variantStatus === "OUT_OF_STOCK" || stock < item.quantity) {
        throw new AppError(
          `Only ${stock} unit(s) of ${variant.productGroup.title} (${sizeLabel}) are available.`,
          "INSUFFICIENT_STOCK",
          409,
        );
      }
    } else {
      if (sizeLabel) {
        throw new AppError(
          `${variant.productGroup.title} does not use size-level stock.`,
          "SIZE_NOT_FOUND",
          409,
        );
      }

      const stock = Math.max(0, variant.inventory?.quantity ?? 0);
      if (variant.variantStatus === "OUT_OF_STOCK" || stock < item.quantity) {
        throw new AppError(
          `Only ${stock} unit(s) of ${variant.productGroup.title} are available.`,
          "INSUFFICIENT_STOCK",
          409,
        );
      }
    }

    const existing = requiredByVariant.get(item.variantId);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      requiredByVariant.set(item.variantId, {
        quantity: item.quantity,
        title: variant.productGroup.title,
        variant,
      });
    }
  }

  for (const required of requiredByVariant.values()) {
    if (required.variant.sizeInventories.length === 0) continue;
    const parentStock = Math.max(
      0,
      required.variant.inventory?.quantity ?? 0,
    );
    if (parentStock < required.quantity) {
      throw new AppError(
        `Only ${parentStock} unit(s) of ${required.title} are available.`,
        "INSUFFICIENT_STOCK",
        409,
      );
    }
  }
};

type CheckoutStore = CheckoutSourceItem["variant"]["productGroup"]["store"];

interface CheckoutStoreGroup {
  store: CheckoutStore;
  items: CheckoutSourceItem[];
  subtotal: number;
  maxReturnDays: number;
  couponId: string | null;
  couponCode: string | null;
  discountAmount: number;
  itemDiscountsPaise: number[];
  itemEligible: boolean[];
}

const groupCheckoutItems = (
  items: CheckoutSourceItem[],
): CheckoutStoreGroup[] => {
  const groups = new Map<string, CheckoutStoreGroup>();

  for (const item of items) {
    const store = item.variant.productGroup.store;
    const existing = groups.get(store.id);
    const lineTotal = checkoutItemPrices(item).sellingPrice * item.quantity;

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
        couponId: null,
        couponCode: null,
        discountAmount: 0,
        itemDiscountsPaise: [],
        itemEligible: [],
      });
    }
  }

  for (const group of groups.values()) {
    group.itemDiscountsPaise = group.items.map(() => 0);
    group.itemEligible = group.items.map(() => false);
  }

  return [...groups.values()];
};

const checkoutCouponInclude = Prisma.validator<Prisma.CouponInclude>()({
  categories: { select: { categoryId: true } },
  variants: { select: { variantId: true } },
});

type CheckoutCoupon = Prisma.CouponGetPayload<{
  include: typeof checkoutCouponInclude;
}>;

const findAvailableCheckoutCoupons = async (
  storeIds: string[],
  userId: string,
): Promise<CheckoutCoupon[]> => {
  if (storeIds.length === 0) return [];

  const now = new Date();

  return prisma.coupon.findMany({
    where: {
      storeId: { in: storeIds },
      isActive: true,
      deletedAt: null,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
      redemptions: { none: { userId } },
    },
    include: checkoutCouponInclude,
    orderBy: { createdAt: "desc" },
  });
};

interface CheckoutCouponApplication {
  offer: CheckoutCouponOffer;
  discountPaise: number;
  itemDiscountsPaise: number[];
  itemEligible: boolean[];
}

const evaluateCouponForGroup = (
  coupon: CheckoutCoupon,
  group: CheckoutStoreGroup,
): CheckoutCouponApplication | null => {
  if (coupon.storeId !== group.store.id) return null;

  const variantIds = new Set(coupon.variants.map((entry) => entry.variantId));
  const categoryIds = new Set(
    coupon.categories.map((entry) => entry.categoryId),
  );

  const itemEligible = group.items.map((item) => {
    if (coupon.scope === "ALL") return true;
    if (coupon.scope === "VARIANTS") {
      return Boolean(item.variantId && variantIds.has(item.variantId));
    }
    const category = item.variant.productGroup.category;
    return (
      categoryIds.has(category.id) ||
      (Boolean(category.parentId) && categoryIds.has(category.parentId!))
    );
  });

  const eligibleItems = group.items.filter((_, index) => itemEligible[index]);
  const eligibleSubtotalPaise = eligibleItems.reduce(
    (sum, item) =>
      sum + toPaise(checkoutItemPrices(item).sellingPrice * item.quantity),
    0,
  );

  if (eligibleItems.length === 0 || eligibleSubtotalPaise <= 0) return null;

  const discountValue = Number(coupon.discountValue);
  const maxDiscountAmount =
    coupon.discountType === "PERCENTAGE" && coupon.maxDiscountAmount != null
      ? Number(coupon.maxDiscountAmount)
      : null;
  const rawDiscountPaise =
    coupon.discountType === "PERCENTAGE"
      ? Math.round((eligibleSubtotalPaise * discountValue) / 100)
      : toPaise(discountValue);
  const cappedDiscountPaise =
    maxDiscountAmount != null
      ? Math.min(rawDiscountPaise, toPaise(maxDiscountAmount))
      : rawDiscountPaise;
  const discountPaise = Math.min(eligibleSubtotalPaise, cappedDiscountPaise);

  if (discountPaise <= 0) return null;

  const itemDiscountsPaise = allocateProportionally(
    discountPaise,
    group.items.map((item, index) =>
      itemEligible[index]
        ? toPaise(checkoutItemPrices(item).sellingPrice * item.quantity)
        : 0,
    ),
  );

  return {
    offer: {
      couponId: coupon.id,
      storeId: coupon.storeId,
      storeName: group.store.name,
      code: coupon.code,
      name: coupon.name,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue,
      maxDiscountAmount,
      scope: coupon.scope,
      eligibleSubtotal: round2(eligibleSubtotalPaise / 100),
      eligibleItemCount: eligibleItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
      ),
      discountAmount: round2(discountPaise / 100),
      itemAllocations: group.items.map((item, index) => ({
        variantId: item.variantId,
        sizeLabel: normalizeSizeLabel(item.sizeLabel) || null,
        eligible: itemEligible[index] ?? false,
        discountAmount: round2((itemDiscountsPaise[index] ?? 0) / 100),
      })),
      endsAt: coupon.endsAt?.toISOString() ?? null,
    },
    discountPaise,
    itemDiscountsPaise,
    itemEligible,
  };
};

export const getCheckoutCoupons = async (
  userId: string,
  storeId?: string,
): Promise<CheckoutCouponOffer[]> => {
  const items = await loadCheckoutSourceItems(userId, storeId);
  const groups = groupCheckoutItems(items);
  const coupons = await findAvailableCheckoutCoupons(
    groups.map((group) => group.store.id),
    userId,
  );
  const offers: CheckoutCouponOffer[] = [];

  for (const group of groups) {
    for (const coupon of coupons) {
      const application = evaluateCouponForGroup(coupon, group);
      if (application) offers.push(application.offer);
    }
  }

  return offers;
};

const applyCouponSelections = (
  groups: CheckoutStoreGroup[],
  selections: CheckoutCouponSelection[],
  availableCoupons: CheckoutCoupon[],
) => {
  const groupsByStore = new Map(groups.map((group) => [group.store.id, group]));
  const seenStores = new Set<string>();

  for (const selection of selections) {
    if (seenStores.has(selection.storeId)) {
      throw new AppError(
        "Only one coupon can be applied per store.",
        "DUPLICATE_STORE_COUPON",
        400,
      );
    }
    seenStores.add(selection.storeId);

    const group = groupsByStore.get(selection.storeId);
    if (!group) {
      throw new AppError(
        "A selected coupon belongs to a store that is not in this checkout.",
        "COUPON_STORE_MISMATCH",
        409,
      );
    }

    const coupon = availableCoupons.find(
      (entry) =>
        entry.storeId === selection.storeId && entry.code === selection.code,
    );
    if (!coupon) {
      throw new AppError(
        "This coupon is no longer available for your cart.",
        "COUPON_NOT_AVAILABLE",
        409,
      );
    }

    const application = evaluateCouponForGroup(coupon, group);
    if (!application) {
      throw new AppError(
        "This coupon is no longer available for your cart.",
        "COUPON_NOT_AVAILABLE",
        409,
      );
    }

    group.couponId = coupon.id;
    group.couponCode = coupon.code;
    group.discountAmount = application.offer.discountAmount;
    group.itemDiscountsPaise = application.itemDiscountsPaise;
    group.itemEligible = application.itemEligible;
  }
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
  coupons = [],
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

  const scopedItems = await loadCheckoutSourceItems(userId, storeId);
  assertCheckoutItemsAvailable(scopedItems);

  const subtotal = scopedItems.reduce(
    (sum, item) =>
      sum + checkoutItemPrices(item).sellingPrice * item.quantity,
    0,
  );
  const shipping = shippingForSubtotal(subtotal);
  const tax = 0;

  const groupList = groupCheckoutItems(scopedItems);

  if (coupons.length > 0) {
    const availableCoupons = await findAvailableCheckoutCoupons(
      [...new Set(coupons.map((coupon) => coupon.storeId))],
      userId,
    );
    applyCouponSelections(groupList, coupons, availableCoupons);
  }

  const storeSubtotalsPaise = groupList.map((group) =>
    toPaise(group.subtotal),
  );
  const shippingAllocations = allocateProportionally(
    toPaise(shipping),
    storeSubtotalsPaise,
  );
  const storeDiscountsPaise = groupList.map((group) =>
    toPaise(group.discountAmount),
  );
  const totalDiscountPaise = storeDiscountsPaise.reduce(
    (sum, discount) => sum + discount,
    0,
  );
  const totalPaise =
    toPaise(subtotal) + toPaise(shipping) + toPaise(tax) - totalDiscountPaise;
  const total = round2(totalPaise / 100);

  if (totalPaise <= 0) {
    throw new AppError(
      "This coupon makes the payable amount zero. Remove it or add another item.",
      "CHECKOUT_TOTAL_INVALID",
      409,
    );
  }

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
          discountAmount: round2(totalDiscountPaise / 100),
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
        const discountPaise = storeDiscountsPaise[index] ?? 0;
        const storeTotalPaise =
          (storeSubtotalsPaise[index] ?? 0) + shippingPaise - discountPaise;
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
            discountAmount: round2(discountPaise / 100),
            couponId: group.couponId,
            couponCode: group.couponCode,
            totalAmount: round2(storeTotalPaise / 100),
            maxReturnDays: group.maxReturnDays,
            splitAmountPaise: storeTotalPaise,
          },
        });

        await tx.checkoutItem.createMany({
          data: group.items.map((item, itemIndex) => {
            const prices = checkoutItemPrices(item);
            return {
              checkoutId,
              checkoutStoreId: checkoutStore.id,
              variantId: item.variantId,
              sizeLabel: normalizeSizeLabel(item.sizeLabel),
              productGroupId: item.variant.productGroupId,
              title: item.variant.productGroup.title,
              variantName: item.variant.name,
              sku: checkoutItemSku(item),
              image:
                item.variant.images.find((image) => image.isCover)?.url ??
                item.variant.images[0]?.url ??
                null,
              sellingPrice: prices.sellingPrice,
              actualPrice: prices.actualPrice,
              quantity: item.quantity,
              lineTotal: round2(prices.sellingPrice * item.quantity),
              discountAmount: round2(
                (group.itemDiscountsPaise[itemIndex] ?? 0) / 100,
              ),
              couponEligible: group.itemEligible[itemIndex] ?? false,
              returnPeriodDays: item.variant.returnPeriodDays,
            };
          }),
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
      value +
        (storeSubtotalsPaise[index] ?? 0) +
        (shippingAllocations[index] ?? 0) -
        (storeDiscountsPaise[index] ?? 0),
    );
  }

  for (const [vendorId, paise] of vendorTotals) {
    if (paise <= 0) vendorTotals.delete(vendorId);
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

interface FinalizedCartItem {
  variantId: string;
  sizeLabel: string;
}

interface FinalizedCartCleanup {
  buyerId: string;
  origin: string;
  storeIds: string[];
  items: FinalizedCartItem[];
}

const cleanupFinalizedCarts = async (
  cleanup: FinalizedCartCleanup,
): Promise<void> => {
  if (cleanup.items.length === 0) return;
  const itemFields = cleanup.items.map((item) =>
    cartCacheItemField(item.variantId, item.sizeLabel),
  );

  const scopes: CartScope[] =
    cleanup.origin === "TENANT"
      ? cleanup.storeIds.map((storeId) => ({
          type: "store",
          storeId,
          userId: cleanup.buyerId,
        }))
      : [{ type: "market", userId: cleanup.buyerId }];

  for (const scope of scopes) {
    try {
      const result = await removeCartItemsFromCache(scope, itemFields, {
        forceBump: true,
      });
      if (result.status === "OK" && result.changed) {
        scheduleCartSync(scope);
      }
    } catch (error) {
      console.error(
        `Failed to clean finalized cart cache for ${cartScopeDbKey(scope)}:`,
        error instanceof Error ? error.message : error,
      );
    }
  }
};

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
  const affectedGroupIds = new Set<string>();

  const finalizedCleanup = await prisma.$transaction<FinalizedCartCleanup | null>(async (tx) => {
    const current = await tx.checkout.findUnique({
      where: { id: checkoutId },
      include: { stores: true, items: true, orders: true },
    });

    if (!current) {
      throw new AppError("Checkout not found.", "CHECKOUT_NOT_FOUND", 404);
    }

    if (current.status === "PAID" && current.orders.length > 0) {
      return null;
    }

    // Verify every stored amount before creating orders. These values were
    // computed by the backend at checkout creation and never came from the
    // browser; this check catches corrupt/tampered rows as well.
    const itemsByStore = new Map<string, typeof current.items>();
    const requiredByVariant = new Map<
      string,
      { quantity: number; title: string }
    >();
    const requiredByLine = new Map<
      string,
      { variantId: string; sizeLabel: string; quantity: number; title: string }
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

      const sizeLabel = normalizeSizeLabel(item.sizeLabel);
      const lineKey = cartCacheItemField(item.variantId, sizeLabel);
      const requiredLine = requiredByLine.get(lineKey);
      if (requiredLine) {
        requiredLine.quantity += item.quantity;
      } else {
        requiredByLine.set(lineKey, {
          variantId: item.variantId,
          sizeLabel,
          quantity: item.quantity,
          title: item.title,
        });
      }
    }

    let storeTotalPaise = 0;
    let storeShippingPaise = 0;
    let storeTaxPaise = 0;
    let storeDiscountPaise = 0;

    for (const store of current.stores) {
      const storeItems = itemsByStore.get(store.id) ?? [];
      const storeSubtotalPaise = storeItems.reduce(
        (sum, item) => sum + toPaise(Number(item.lineTotal)),
        0,
      );
      const shippingPaise = toPaise(Number(store.shippingAllocation));
      const taxPaise = toPaise(Number(store.taxAmount));
      const discountPaise = toPaise(Number(store.discountAmount));
      const totalPaise = toPaise(Number(store.totalAmount));
      const itemDiscountPaise = storeItems.reduce(
        (sum, item) => sum + toPaise(Number(item.discountAmount)),
        0,
      );

      if (
        storeSubtotalPaise !== toPaise(Number(store.subtotal)) ||
        itemDiscountPaise !== discountPaise ||
        totalPaise !==
          storeSubtotalPaise + shippingPaise + taxPaise - discountPaise
      ) {
        throw new AppError(
          "Checkout store totals are inconsistent.",
          "CHECKOUT_TOTAL_MISMATCH",
          409,
        );
      }

      if (
        discountPaise > 0 &&
        (!store.couponId || !store.couponCode)
      ) {
        throw new AppError(
          "Checkout coupon totals are inconsistent.",
          "CHECKOUT_TOTAL_MISMATCH",
          409,
        );
      }

      for (const item of storeItems) {
        const itemDiscount = toPaise(Number(item.discountAmount));
        if (
          itemDiscount > toPaise(Number(item.lineTotal)) ||
          (itemDiscount > 0 && !item.couponEligible)
        ) {
          throw new AppError(
            "Checkout item discounts are inconsistent.",
            "CHECKOUT_TOTAL_MISMATCH",
            409,
          );
        }
      }

      storeTotalPaise += totalPaise;
      storeShippingPaise += shippingPaise;
      storeTaxPaise += taxPaise;
      storeDiscountPaise += discountPaise;
    }

    if (
      itemSubtotalPaise !== toPaise(Number(current.subtotal)) ||
      storeShippingPaise !== toPaise(Number(current.shippingAmount)) ||
      storeTaxPaise !== toPaise(Number(current.taxAmount)) ||
      storeDiscountPaise !== toPaise(Number(current.discountAmount)) ||
      storeTotalPaise !== toPaise(Number(current.totalAmount)) ||
      storeTotalPaise !==
        itemSubtotalPaise +
          storeShippingPaise +
          storeTaxPaise -
          storeDiscountPaise
    ) {
      throw new AppError(
        "Checkout totals are inconsistent.",
        "CHECKOUT_TOTAL_MISMATCH",
        409,
      );
    }

    // Stock is checked in the database before any order row is created. The
    // conditional decrement below still protects against concurrent payments.
    const stockVariants = await tx.productVariant.findMany({
      where: { id: { in: [...requiredByVariant.keys()] } },
      select: {
        id: true,
        inventory: { select: { quantity: true, lowStockThreshold: true } },
        sizeInventories: {
          select: {
            sizeLabel: true,
            quantity: true,
            lowStockThreshold: true,
            variantStatus: true,
          },
        },
      },
    });
    const stockVariantsById = new Map(
      stockVariants.map((variant) => [variant.id, variant]),
    );

    for (const line of requiredByLine.values()) {
      const variant = stockVariantsById.get(line.variantId);
      if (!variant) {
        throw new AppError(
          "Checkout contains a product that is no longer available.",
          "CHECKOUT_ITEM_UNAVAILABLE",
          409,
        );
      }

      const nested = variant.sizeInventories.length > 0;
      if (nested) {
        if (!line.sizeLabel) {
          throw new AppError(
            "Checkout contains an item without a selected size.",
            "CHECKOUT_SIZE_INVALID",
            409,
          );
        }

        const sizeEntry = variant.sizeInventories.find(
          (entry) => entry.sizeLabel === line.sizeLabel,
        );
        if (!sizeEntry) {
          throw new AppError(
            "Checkout contains a size that is no longer available.",
            "CHECKOUT_SIZE_INVALID",
            409,
          );
        }

        const available = Math.max(0, sizeEntry.quantity);
        if (line.quantity > available) {
          throw new AppError(
            `Only ${available} unit(s) of ${line.title} (${line.sizeLabel}) are available.`,
            "INSUFFICIENT_STOCK",
            409,
          );
        }
      } else if (line.sizeLabel) {
        throw new AppError(
          "Checkout contains an invalid size selection.",
          "CHECKOUT_SIZE_INVALID",
          409,
        );
      }
    }

    for (const [variantId, required] of requiredByVariant) {
      const variant = stockVariantsById.get(variantId);
      const available = Math.max(0, variant?.inventory?.quantity ?? 0);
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
      const acceptanceDeadline = acceptanceDeadlineFor(paidAt);
      const order = await tx.order.create({
        data: {
          orderNumber,
          checkoutId: current.id,
          buyerId: current.buyerId,
          storeId: store.storeId,
          subtotal: store.subtotal,
          taxAmount: store.taxAmount,
          shippingAmount: store.shippingAllocation,
          discountAmount: store.discountAmount,
          couponCode: store.couponCode,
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
          acceptanceDeadline,
          returnPeriodDays: store.maxReturnDays,
          shippingAddress: current.addressSnapshot as object,
          items: {
            create: items.map((item) => ({
              variantId: item.variantId,
              sizeLabel: normalizeSizeLabel(item.sizeLabel),
              sku: item.sku,
              quantity: item.quantity,
              unitPrice: item.sellingPrice,
              total: item.lineTotal,
              discountAmount: item.discountAmount,
              returnPeriodDays: item.returnPeriodDays,
            })),
          },
        },
        include: {
          items: { select: { id: true, variantId: true, sizeLabel: true } },
        },
      });

      createdOrdersForStats.push({
        storeId: store.storeId,
        createdAt: order.createdAt,
      });

      if (store.couponId && store.couponCode) {
        await tx.couponRedemption.createMany({
          data: [
            {
              couponId: store.couponId,
              storeId: store.storeId,
              userId: current.buyerId,
              orderId: order.id,
              discountAmount: store.discountAmount,
              currency: current.currency,
            },
          ],
          skipDuplicates: true,
        });

        const redemption = await tx.couponRedemption.findUnique({
          where: {
            couponId_userId: {
              couponId: store.couponId,
              userId: current.buyerId,
            },
          },
          select: { id: true, orderId: true },
        });

        if (redemption?.orderId === order.id) {
          const redemptionItems = items
            .filter((item) => item.couponEligible)
            .map((item) => ({
              redemptionId: redemption.id,
              couponId: store.couponId!,
              orderItemId:
                order.items.find(
                  (orderItem) =>
                    orderItem.variantId === item.variantId &&
                    normalizeSizeLabel(orderItem.sizeLabel) ===
                      normalizeSizeLabel(item.sizeLabel),
                )?.id ?? null,
              productGroupId: item.productGroupId,
              variantId: item.variantId,
              productTitle: item.title,
              variantName: item.variantName,
              sku: item.sku,
              quantity: item.quantity,
              lineTotal: item.lineTotal,
              discountAmount: item.discountAmount,
            }));

          if (redemptionItems.length > 0) {
            await tx.couponRedemptionItem.createMany({
              data: redemptionItems,
            });
          }
        }
      }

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

    // Orders exist at this point; deduct stock once per selected size and once
    // from the parent aggregate for the variant.
    for (const line of requiredByLine.values()) {
      const variant = stockVariantsById.get(line.variantId);
      if (!variant || variant.sizeInventories.length === 0) continue;

      const updated = await tx.variantSizeInventory.updateMany({
        where: {
          productVariantId: line.variantId,
          sizeLabel: line.sizeLabel,
          quantity: { gte: line.quantity },
        },
        data: { quantity: { decrement: line.quantity } },
      });

      if (updated.count === 0) {
        throw new AppError(
          "Stock changed while completing your payment. Contact support.",
          "INVENTORY_CONFLICT",
          409,
        );
      }

      const sizeInventory = await tx.variantSizeInventory.findUnique({
        where: {
          productVariantId_sizeLabel: {
            productVariantId: line.variantId,
            sizeLabel: line.sizeLabel,
          },
        },
        select: { quantity: true, lowStockThreshold: true },
      });

      if (sizeInventory) {
        await tx.variantSizeInventory.update({
          where: {
            productVariantId_sizeLabel: {
              productVariantId: line.variantId,
              sizeLabel: line.sizeLabel,
            },
          },
          data: {
            variantStatus: deriveStockStatus(
              sizeInventory.quantity,
              sizeInventory.lowStockThreshold,
            ),
          },
        });
      }
    }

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
        select: { quantity: true, lowStockThreshold: true },
      });

      if (inventory) {
        await tx.productVariant.update({
          where: { id: variantId },
          data: {
            variantStatus: deriveStockStatus(
              inventory.quantity,
              inventory.lowStockThreshold,
            ),
          },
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
    const cartItemsToRemove: FinalizedCartItem[] = [];
    const seenCartLines = new Set<string>();
    for (const item of current.items) {
      if (!item.variantId) continue;
      const sizeLabel = normalizeSizeLabel(item.sizeLabel);
      const lineKey = cartCacheItemField(item.variantId, sizeLabel);
      if (seenCartLines.has(lineKey)) continue;
      seenCartLines.add(lineKey);
      cartItemsToRemove.push({ variantId: item.variantId, sizeLabel });
    }

    const variantGroups = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
      select: {
        productGroupId: true,
        productGroup: { select: { storeId: true } },
      },
    });
    for (const variant of variantGroups) {
      affectedGroupIds.add(variant.productGroupId);
    }

    const cartLineWhere = cartItemsToRemove.map((item) => ({
      variantId: item.variantId,
      sizeLabel: item.sizeLabel,
    }));
    if (cartLineWhere.length > 0) {
      if (current.origin === "TENANT") {
        await tx.storeCartItem.deleteMany({
          where: {
            userId: current.buyerId,
            storeId: { in: current.stores.map((store) => store.storeId) },
            OR: cartLineWhere,
          },
        });
      } else {
        const cart = await tx.cart.findUnique({
          where: { userId: current.buyerId },
          select: { id: true },
        });
        if (cart) {
          await tx.cartItem.deleteMany({
            where: { cartId: cart.id, OR: cartLineWhere },
          });
        }
      }
    }

    await tx.checkout.update({
      where: { id: current.id },
      data: { status: "PAID", paidAt },
    });

    return {
      buyerId: current.buyerId,
      origin: current.origin,
      storeIds: current.stores.map((store) => store.storeId),
      items: cartItemsToRemove,
    };
  });

  if (finalizedCleanup) {
    await cleanupFinalizedCarts(finalizedCleanup);
  }

  const slaOrders = await prisma.order.findMany({
    where: {
      checkoutId,
      paidAt: { not: null },
      acceptanceDeadline: { not: null },
    },
    select: { id: true, paidAt: true, acceptanceDeadline: true },
  });
  const slaEnqueueResults = await Promise.allSettled(
    slaOrders.map((order) =>
      enqueueOrderAcceptanceSla({
        orderId: order.id,
        paidAt: order.paidAt as Date,
        deadline: order.acceptanceDeadline,
      }),
    ),
  );
  for (const result of slaEnqueueResults) {
    if (result.status === "rejected") {
      console.error(
        "Failed to enqueue order acceptance SLA job:",
        result.reason instanceof Error ? result.reason.message : result.reason,
      );
    }
  }

  await refreshStoreDailyStatsForOrdersSafely(createdOrdersForStats);

  const groupIds = [...affectedGroupIds];
  if (groupIds.length > 0) {
    void searchSyncQueue
      .add("REFRESH_AFTER_ORDER", {
        type: "REFRESH_AFTER_ORDER",
        groupIds,
      })
      .catch((error) => {
        console.error("Failed to enqueue post-order cache refresh:", error);
        void refreshProductStockCaches(groupIds).catch(() => undefined);
      });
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
