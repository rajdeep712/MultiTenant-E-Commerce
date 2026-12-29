import { randomBytes } from "crypto";

import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";
import {
  CashfreeApiError,
  createCashfreeOrder,
  getCashfreeEnvironment,
  getCashfreeOrder,
  getCashfreeOrderPayments,
  terminateCashfreeOrder,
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
import { CHECKOUT_HOLD_MS, createStockHolds, lockCheckout, refreshCheckoutAvailability, releaseStockHolds } from "./checkout-stock.service.js";
import { scheduleCheckoutHoldExpiry } from "../queues/checkout-stock-hold.queue.js";
import {
  getSimulatorRates,
  type ShippingService,
  type ShippingSnapshot,
} from "../integrations/shippingSimulator.js";

const CURRENCY = "INR";
const DEFAULT_UNIT_SHIPPING_WEIGHT_GRAMS = 500;
const CHECKOUT_FINALIZATION_TIMEOUT_MS = 30_000;
// Cashfree requires a gateway expiry greater than 15 minutes. Marketly closes
// its payment window at 10 minutes and reconciles termination separately.
const CASHFREE_ORDER_EXPIRY_MS = 16 * 60_000;
const MAX_CASHFREE_VENDORS = 5;

const round2 = (n: number): number => Math.round(n * 100) / 100;
const toPaise = (n: number): number => Math.round(n * 100);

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

export interface CheckoutShippingSelection {
  storeId: string;
  service: ShippingService;
  expectedAmountPaise: number;
}

interface CheckoutCreationInput {
  userId: string;
  addressId: string;
  idempotencyKey?: string;
  storeId?: string;
  coupons?: CheckoutCouponSelection[];
  shippingSelections?: CheckoutShippingSelection[];
}

const checkoutVariantInclude =
  Prisma.validator<Prisma.ProductVariantInclude>()({
    inventory: { select: { availableQuantity: true } },
    sizeInventories: {
      select: {
        sku: true,
        sizeLabel: true,
        availableQuantity: true,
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
                    businessAddress: true,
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
  cashfreePaymentReference: string | null;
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
  cancelRequestedAt: string | null;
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
  cancelRequestedAt: Date | null;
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
    paymentReference: string | null;
    totalAmount: unknown;
    store: { name: string };
  }[];
}): CheckoutSummary => ({
  checkoutId: checkout.id,
  status: checkout.status,
  origin: checkout.origin,
  cashfreeOrderId: checkout.cashfreeOrderId,
  cashfreePaymentReference: checkout.status === "PAID"
    ? checkout.orders.find((order) => order.paymentStatus === "PAID" && order.paymentReference)?.paymentReference ?? null
    : null,
  paymentSessionId: checkout.status === "PENDING" && !checkout.cancelRequestedAt &&
    (!checkout.expiresAt || checkout.expiresAt.getTime() > Date.now()) ? checkout.paymentSessionId : null,
  cashfreeEnv: checkout.cashfreeEnv,
  subtotal: round2(Number(checkout.subtotal)),
  shippingAmount: round2(Number(checkout.shippingAmount)),
  taxAmount: round2(Number(checkout.taxAmount)),
  discountAmount: round2(Number(checkout.discountAmount)),
  totalAmount: round2(Number(checkout.totalAmount)),
  currency: checkout.currency,
  paidAt: checkout.paidAt?.toISOString() ?? null,
  expiresAt: checkout.expiresAt?.toISOString() ?? null,
  cancelRequestedAt: checkout.cancelRequestedAt?.toISOString() ?? null,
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
        Math.min(sizeEntry.availableQuantity, variant.inventory?.availableQuantity ?? 0),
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

      const stock = Math.max(0, variant.inventory?.availableQuantity ?? 0);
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
      required.variant.inventory?.availableQuantity ?? 0,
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

async function quoteStoreDelivery(group: CheckoutStoreGroup, destinationPin: string) {
  const address = group.store.owner.sellerApplication?.businessAddress;
  const rawPin = address && typeof address === "object" && !Array.isArray(address)
    ? address.pinCode ?? address.pincode
    : null;
  const originPin = String(rawPin ?? "").trim();
  if (!/^[1-8]\d{5}$/.test(originPin)) {
    throw new AppError(`${group.store.name} is missing a valid pickup pincode.`, "SHIPPING_PICKUP_REQUIRED", 422);
  }
  let weightGrams = 0;
  for (const item of group.items) {
    const recordedGrams = Math.round(Number(item.variant.productGroup.shippingWeight) * 1000);
    const unitGrams = Number.isSafeInteger(recordedGrams) && recordedGrams > 0
      ? recordedGrams
      : DEFAULT_UNIT_SHIPPING_WEIGHT_GRAMS;
    weightGrams += unitGrams * item.quantity;
  }
  if (weightGrams > 30_000) {
    throw new AppError(`The parcel from ${group.store.name} exceeds 30 kg. Reduce the quantity to continue.`, "SHIPPING_WEIGHT_LIMIT", 422);
  }
  const parcel = { originPin, destinationPin, weightGrams };
  return { ...parcel, ...await getSimulatorRates(parcel) };
}

export async function getCheckoutShipping(userId: string, addressId: string, storeId?: string) {
  const [address, items] = await Promise.all([
    prisma.address.findFirst({ where: { id: addressId, userId }, select: { pincode: true } }),
    loadCheckoutSourceItems(userId, storeId),
  ]);
  if (!address) throw new AppError("Select a valid delivery address.", "ADDRESS_NOT_FOUND", 400);
  assertCheckoutItemsAvailable(items);
  return Promise.all(groupCheckoutItems(items).map(async (group) => {
    const store = { storeId: group.store.id, subtotal: round2(group.subtotal) };
    try {
      const quote = await quoteStoreDelivery(group, address.pincode);
      return { ...store, rates: quote.rates, chargeableGrams: quote.chargeableGrams,
        error: quote.rates.length ? null : quote.unavailableServices[0]?.message || "Delivery is unavailable." };
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      return { ...store, rates: [], chargeableGrams: null, error: error.message };
    }
  }));
}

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
  shippingSelections,
}: CheckoutCreationInput): Promise<CheckoutSummary> => {
  const assertCheckoutIntent = (existing: {
    origin: string;
    addressSnapshot: Prisma.JsonValue;
    stores: { storeId: string; shippingQuote: Prisma.JsonValue }[];
  }) => {
    const address = existing.addressSnapshot;
    if (!address || typeof address !== "object" || Array.isArray(address) || address.id !== addressId ||
        (shippingSelections && (shippingSelections.length !== existing.stores.length ||
          shippingSelections.some((selection) => {
            const quote = existing.stores.find((store) => store.storeId === selection.storeId)?.shippingQuote;
            return !quote || typeof quote !== "object" || Array.isArray(quote) ||
              quote.service !== selection.service || quote.amountPaise !== selection.expectedAmountPaise;
          })))) {
      throw new AppError("Your delivery selection changed. Review checkout and try again.", "SHIPPING_RATE_CHANGED", 409);
    }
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
        addressSnapshot: true,
        stores: { select: { storeId: true, shippingQuote: true } },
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

  const tax = 0;

  const groupList = groupCheckoutItems(scopedItems);
  const selectedByStore = new Map(shippingSelections?.map((selection) => [selection.storeId, selection]));
  if (shippingSelections && (selectedByStore.size !== groupList.length ||
      groupList.some((group) => !selectedByStore.has(group.store.id)))) {
    throw new AppError("Your cart changed. Review the latest delivery options.", "SHIPPING_RATE_CHANGED", 409);
  }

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
  const subtotalPaise = storeSubtotalsPaise.reduce((sum, value) => sum + value, 0);
  const subtotal = subtotalPaise / 100;
  const shippingSnapshots: ShippingSnapshot[] = await Promise.all(groupList.map(async (group) => {
    const { rates, unavailableServices, ...parcel } = await quoteStoreDelivery(group, address.pincode);
    const selection = selectedByStore.get(group.store.id);
    const chosen = selection
      ? rates.find((rate) => rate.service === selection.service)
      : rates.find((rate) => rate.service === "standard") ?? rates[0];
    if (!chosen || (selection && chosen.amountPaise !== selection.expectedAmountPaise)) {
      const unavailable = unavailableServices.find(({ service }) => service === (selection?.service ?? "standard"));
      throw new AppError(
        unavailable?.message ?? `Delivery rates changed for ${group.store.name}. Review your options before paying.`,
        "SHIPPING_RATE_CHANGED",
        409,
      );
    }
    return { ...parcel, ...chosen };
  }));
  const shippingAllocations = shippingSnapshots.map(({ amountPaise }) => amountPaise);
  const shippingTotalPaise = shippingAllocations.reduce((sum, amount) => sum + amount, 0);
  const shipping = shippingTotalPaise / 100;
  const storeDiscountsPaise = groupList.map((group) =>
    toPaise(group.discountAmount),
  );
  const totalDiscountPaise = storeDiscountsPaise.reduce(
    (sum, discount) => sum + discount,
    0,
  );
  const totalPaise =
    subtotalPaise + shippingTotalPaise + toPaise(tax) - totalDiscountPaise;
  const total = round2(totalPaise / 100);

  if (totalPaise <= 0) {
    throw new AppError(
      "This coupon makes the payable amount zero. Remove it or add another item.",
      "CHECKOUT_TOTAL_INVALID",
      409,
    );
  }

  const checkoutId = `co_${randomBytes(12).toString("hex")}`;
  const expiresAt = new Date(Date.now() + CHECKOUT_HOLD_MS);
  const cashfreeOrderId = `chk_${checkoutId.slice(3)}`;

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
          expiresAt,
          holdCheckAfter: expiresAt,
          cashfreeOrderId,
          cashfreeEnv: currentCashfreeEnv(),
        },
      });

      await createStockHolds(tx, checkoutId, groupList.flatMap((group) =>
        group.items.map((item) => ({
          storeId: group.store.id,
          productVariantId: item.variantId,
          sizeLabel: normalizeSizeLabel(item.sizeLabel),
          quantity: item.quantity,
        }))));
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
            shippingQuote: { ...shippingSnapshots[index] },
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
    }, { timeout: CHECKOUT_FINALIZATION_TIMEOUT_MS });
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
          addressSnapshot: true,
          paymentSessionId: true,
          stores: { select: { storeId: true, shippingQuote: true } },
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

  refreshCheckoutAvailability(checkoutId);
  void scheduleCheckoutHoldExpiry(checkoutId, expiresAt).catch((error) =>
    console.error("Could not schedule checkout expiry", checkoutId, error),
  );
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
    await closeUnpaidCheckout(checkoutId, "FAILED");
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
    await closeUnpaidCheckout(checkoutId, "FAILED");
    throw new AppError(
      "The seller payment split exceeds the checkout total.",
      "INVALID_PAYMENT_SPLIT",
      409,
    );
  }

  const splits: CashfreeVendorSplit[] = [...vendorTotals.entries()].map(
    ([vendorId, paise]) => ({ vendor_id: vendorId, amount: round2(paise / 100) }),
  );

  const customerPhone = sanitizePhone(address.phone || user.phone);
  if (customerPhone.length !== 10) {
    await closeUnpaidCheckout(checkoutId, "FAILED");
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
        order_expiry_time: new Date(Date.now() + CASHFREE_ORDER_EXPIRY_MS).toISOString(),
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
    console.error("Cashfree initialization needs reconciliation", checkoutId, error instanceof Error ? error.message : error);
    if (error instanceof CashfreeApiError && error.code === "order_expiry_time_invalid") {
      await closeUnpaidCheckout(checkoutId, "FAILED");
    }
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

  const finalizedCleanup = await prisma.$transaction<FinalizedCartCleanup | null>(async (tx) => {
    await lockCheckout(tx, checkoutId);
    const current = await tx.checkout.findUnique({
      where: { id: checkoutId },
      include: { stores: true, items: true, orders: true, stockHolds: { select: { status: true }, take: 1 } },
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
        (store.shippingQuote != null &&
          (typeof store.shippingQuote !== "object" || Array.isArray(store.shippingQuote) ||
           store.shippingQuote.amountPaise !== shippingPaise)) ||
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

    if (!current.stockHolds.length) {
      // A payment session issued before the hold migration still needs a reservation.
      await createStockHolds(tx, checkoutId, current.stores.flatMap((store) =>
        (itemsByStore.get(store.id) ?? []).map((item) => ({
          storeId: store.storeId,
          productVariantId: item.variantId!,
          sizeLabel: normalizeSizeLabel(item.sizeLabel),
          quantity: item.quantity,
        }))));
    } else if (current.stockHolds[0].status !== "HELD") {
      throw new AppError("This payment needs reconciliation. Contact support with your checkout ID.", "STOCK_HOLD_CLOSED", 409);
    }
    await tx.checkoutStockHold.updateMany({
      where: { checkoutId, status: "HELD" },
      data: { status: "RESERVED" },
    });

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
          ...(store.shippingQuote != null
            ? { shippingQuote: store.shippingQuote as Prisma.InputJsonValue }
            : {}),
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
      data: { status: "PAID", paidAt, holdCheckAfter: null },
    });

    return {
      buyerId: current.buyerId,
      origin: current.origin,
      storeIds: current.stores.map((store) => store.storeId),
      items: cartItemsToRemove,
    };
  }, { timeout: CHECKOUT_FINALIZATION_TIMEOUT_MS });

  if (finalizedCleanup) {
    refreshCheckoutAvailability(checkoutId);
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

async function closeUnpaidCheckout(checkoutId: string, status: "FAILED" | "EXPIRED" | "CANCELLED") {
  const closed = await prisma.$transaction(async (tx) => {
    await lockCheckout(tx, checkoutId);
    const changed = await tx.checkout.updateMany({
      where: { id: checkoutId, status: "PENDING" },
      data: { status, holdCheckAfter: null },
    });
    if (changed.count) await releaseStockHolds(tx, checkoutId, "HELD");
    return changed.count > 0;
  }, { timeout: CHECKOUT_FINALIZATION_TIMEOUT_MS });
  if (closed) refreshCheckoutAvailability(checkoutId);
}

async function reconcileCheckoutPayment(checkout: {
  id: string;
  status: string;
  cashfreeEnv: string | null;
  cashfreeOrderId: string | null;
  paymentSessionId: string | null;
  cancelRequestedAt: Date | null;
  expiresAt: Date | null;
}) {
  if (checkout.status !== "PENDING") return;
  if (checkout.cashfreeEnv && checkout.cashfreeEnv !== currentCashfreeEnv()) {
    throw new AppError("This checkout belongs to a different payment environment.", "PAYMENT_ENV_MISMATCH", 409);
  }
  const expired = checkout.expiresAt !== null && checkout.expiresAt.getTime() <= Date.now();
  if (!checkout.cashfreeOrderId) {
    if (expired) await closeUnpaidCheckout(checkout.id, "EXPIRED");
    return;
  }
  let order;
  try {
    order = await getCashfreeOrder(checkout.cashfreeOrderId);
  } catch (error) {
    if (error instanceof CashfreeApiError && error.status === 404 && !checkout.paymentSessionId) {
      // A create request may still be in flight. Give the gateway time to settle.
      if (expired && checkout.expiresAt!.getTime() + 60_000 <= Date.now()) {
        await closeUnpaidCheckout(checkout.id, checkout.cancelRequestedAt ? "CANCELLED" : "EXPIRED");
      }
      return;
    }
    throw error;
  }
  if (order.order_status === "ACTIVE" && (checkout.cancelRequestedAt || expired)) {
    try {
      order = await terminateCashfreeOrder(checkout.cashfreeOrderId);
    } catch (error) {
      if (!(error instanceof CashfreeApiError) || error.retryable) throw error;
      // The order may have become paid or expired between fetch and termination.
      order = await getCashfreeOrder(checkout.cashfreeOrderId);
    }
  }
  if (order.order_status === "ACTIVE" && order.payment_session_id && !checkout.paymentSessionId && !expired) {
    await prisma.checkout.updateMany({
      where: { id: checkout.id, status: "PENDING", cancelRequestedAt: null, paymentSessionId: null },
      data: { paymentSessionId: order.payment_session_id },
    });
  }
  if (order.order_status === "PAID") {
    const payments = await getCashfreeOrderPayments(checkout.cashfreeOrderId).catch(() => []);
    await finalizeCheckout(checkout.id, { payment: pickSuccessfulPayment(payments), cashfreeOrder: order });
  } else if (order.order_status === "TERMINATED") {
    await closeUnpaidCheckout(checkout.id, checkout.cancelRequestedAt ? "CANCELLED" : "EXPIRED");
  } else if (order.order_status === "EXPIRED") {
    // Cashfree can still authorise a payment attempt started before expiry.
    const attempts = await getCashfreeOrderPayments(checkout.cashfreeOrderId);
    const closedStatuses = new Set(["FAILED", "USER_DROPPED", "VOID", "CANCELLED"]);
    if (attempts.every((attempt) => closedStatuses.has(attempt.payment_status ?? ""))) {
      await closeUnpaidCheckout(checkout.id, checkout.cancelRequestedAt ? "CANCELLED" : "EXPIRED");
    }
  }
}

export async function cancelCheckoutPayment(userId: string, checkoutId: string) {
  const now = new Date();
  const changed = await prisma.checkout.updateMany({
    where: { id: checkoutId, buyerId: userId, status: "PENDING", cancelRequestedAt: null },
    data: { cancelRequestedAt: now, holdCheckAfter: now },
  });
  const checkout = await prisma.checkout.findFirst({ where: { id: checkoutId, buyerId: userId } });
  if (!checkout) throw new AppError("Checkout not found.", "CHECKOUT_NOT_FOUND", 404);
  if (changed.count && checkout.status === "PENDING") {
    try {
      await reconcileCheckoutPayment(checkout);
    } catch (error) {
      console.error("Checkout cancellation pending reconciliation", checkout.id, error instanceof Error ? error.message : error);
    }
  }
  return getCheckoutSummary(userId, checkoutId);
}

export async function sweepCheckoutHolds() {
  const now = new Date();
  const due = await prisma.checkout.findMany({
    where: { status: "PENDING", cashfreeEnv: currentCashfreeEnv(), holdCheckAfter: { lte: now } },
    orderBy: { holdCheckAfter: "asc" },
    take: 25,
  });
  for (const checkout of due) {
    const claim = await prisma.checkout.updateMany({
      where: { id: checkout.id, status: "PENDING", holdCheckAfter: { lte: now } },
      data: { holdCheckAfter: new Date(Date.now() + 60_000) },
    });
    if (!claim.count) continue;
    try {
      await reconcileCheckoutPayment(checkout);
    } catch (error) {
      console.error("Checkout hold reconciliation will retry", checkout.id, error instanceof Error ? error.message : error);
    }
  }
}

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

  if (
    (checkout.status === "FAILED" || checkout.status === "EXPIRED") &&
    !checkout.holdCheckAfter && checkout.cashfreeOrderId &&
    (!checkout.cashfreeEnv || checkout.cashfreeEnv === currentCashfreeEnv()) &&
    !(await prisma.checkoutStockHold.findFirst({ where: { checkoutId: checkout.id }, select: { checkoutId: true } }))
  ) {
    const order = await getCashfreeOrder(checkout.cashfreeOrderId);
    if (order.order_status === "PAID") {
      const payments = await getCashfreeOrderPayments(checkout.cashfreeOrderId).catch(() => []);
      return finalizeCheckout(checkout.id, { payment: pickSuccessfulPayment(payments), cashfreeOrder: order });
    }
  } else {
    await reconcileCheckoutPayment(checkout);
  }
  return getCheckoutSummary(userId, checkout.id);
};
