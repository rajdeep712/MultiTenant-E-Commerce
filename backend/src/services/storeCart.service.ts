import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import {
  getStorefrontStoreById,
  type StorefrontStoreSummary,
} from "./marketplace.service.js";

const MAX_CART_QUANTITY = 99;

const toHttps = (url: string | null | undefined): string | null =>
  url ? url.replace(/^http:\/\//, "https://") : null;

const round2 = (n: number): number => Math.round(n * 100) / 100;

const normalizeQty = (value: unknown): number => {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, MAX_CART_QUANTITY);
};

export interface StoreCartLine {
  variantId: string;
  quantity: number;
  maxQuantity: number;
  variantStatus: string;
  returnPeriodDays: number;
  variant: {
    name: string;
    variantValue: string | null;
    sellingPrice: number;
    actualPrice: number;
    image: string | null;
  };
  group: {
    slug: string;
    title: string;
    brand: string;
    storeId: string;
    storeSlug: string;
    storeName: string;
  };
}

export interface StoreCartDTO {
  store: StorefrontStoreSummary;
  items: StoreCartLine[];
  count: number;
  subtotal: number;
}

interface StoreCartItemRow {
  id: string;
  variantId: string;
  quantity: number;
  variant: {
    name: string;
    variantValue: string | null;
    sellingPrice: unknown;
    actualPrice: unknown;
    variantStatus: string;
    returnPeriodDays: number;
    productGroup: {
      slug: string;
      title: string;
      brand: string;
      store: { id: string; name: string; slug: string };
    };
    images: { url: string; isCover: boolean }[];
    inventory: { quantity: number } | null;
  };
}

const mapStoreCart = (rows: StoreCartItemRow[]) => {
  let count = 0;
  let subtotal = 0;

  const items: StoreCartLine[] = rows.map((row) => {
    const selling = Number(row.variant.sellingPrice);
    const actual = Number(row.variant.actualPrice);
    const stock = Math.max(0, row.variant.inventory?.quantity ?? 0);
    const maxQuantity = Math.min(stock, MAX_CART_QUANTITY);
    const quantity = Math.max(
      1,
      Math.min(row.quantity, maxQuantity || row.quantity),
    );
    const cover =
      row.variant.images.find((image) => image.isCover) ??
      row.variant.images[0];

    count += quantity;
    subtotal += selling * quantity;

    return {
      variantId: row.variantId,
      quantity,
      maxQuantity,
      variantStatus: row.variant.variantStatus,
      returnPeriodDays: row.variant.returnPeriodDays,
      variant: {
        name: row.variant.name,
        variantValue: row.variant.variantValue,
        sellingPrice: round2(selling),
        actualPrice: round2(actual),
        image: toHttps(cover?.url),
      },
      group: {
        slug: row.variant.productGroup.slug,
        title: row.variant.productGroup.title,
        brand: row.variant.productGroup.brand,
        storeId: row.variant.productGroup.store.id,
        storeSlug: row.variant.productGroup.store.slug,
        storeName: row.variant.productGroup.store.name,
      },
    };
  });

  return { items, count, subtotal: round2(subtotal) };
};

const includeForStoreCart = {
  variant: {
    include: {
      productGroup: {
        select: {
          slug: true,
          title: true,
          brand: true,
          store: { select: { id: true, name: true, slug: true } },
        },
      },
      inventory: { select: { quantity: true } },
      images: {
        select: { url: true, isCover: true },
      },
    },
  },
};

const requireStore = async (storeId: string): Promise<StorefrontStoreSummary> => {
  const store = await getStorefrontStoreById(storeId);
  if (!store) {
    throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
  }
  return store;
};

const availableStock = (quantity: number | null): number =>
  Math.max(0, Math.min(quantity ?? 0, MAX_CART_QUANTITY));

const requireAvailableVariant = async (storeId: string, variantId: string) => {
  const variant = await prisma.productVariant.findFirst({
    where: {
      id: variantId,
      status: "PUBLISHED",
      productGroup: { status: "PUBLISHED", storeId },
    },
    include: { inventory: { select: { quantity: true } } },
  });

  if (!variant) {
    throw new AppError(
      "This product is not available in this store.",
      "VARIANT_NOT_FOUND",
      404,
    );
  }

  const available = availableStock(variant.inventory?.quantity ?? 0);
  if (variant.variantStatus === "OUT_OF_STOCK" || available <= 0) {
    throw new AppError(
      "This variant is currently out of stock.",
      "VARIANT_OUT_OF_STOCK",
      409,
    );
  }

  return { variant, available };
};

export const getStoreCart = async (
  userId: string,
  storeId: string,
): Promise<StoreCartDTO> => {
  const store = await requireStore(storeId);

  const rows = await prisma.storeCartItem.findMany({
    where: { userId, storeId },
    orderBy: { createdAt: "asc" },
    include: includeForStoreCart,
  });

  return {
    store,
    ...mapStoreCart(rows as unknown as StoreCartItemRow[]),
  };
};

export const addStoreCartItem = async (
  userId: string,
  storeId: string,
  variantId: string,
  quantity?: unknown,
): Promise<StoreCartDTO> => {
  const qty = normalizeQty(quantity);
  const { available } = await requireAvailableVariant(storeId, variantId);

  const existing = await prisma.storeCartItem.findUnique({
    where: { userId_storeId_variantId: { userId, storeId, variantId } },
  });

  const nextQuantity = Math.min((existing?.quantity ?? 0) + qty, available);

  await prisma.storeCartItem.upsert({
    where: { userId_storeId_variantId: { userId, storeId, variantId } },
    create: { userId, storeId, variantId, quantity: Math.min(qty, available) },
    update: { quantity: nextQuantity },
  });

  return getStoreCart(userId, storeId);
};

export const updateStoreCartItem = async (
  userId: string,
  storeId: string,
  variantId: string,
  quantity?: unknown,
): Promise<StoreCartDTO> => {
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty)) {
    throw new AppError("Quantity must be a number.", "INVALID_QUANTITY", 400);
  }

  const item = await prisma.storeCartItem.findUnique({
    where: { userId_storeId_variantId: { userId, storeId, variantId } },
  });
  if (!item) {
    throw new AppError("Item is not in the cart.", "CART_ITEM_NOT_FOUND", 404);
  }

  if (qty <= 0) {
    await prisma.storeCartItem.delete({ where: { id: item.id } });
    return getStoreCart(userId, storeId);
  }

  const { available } = await requireAvailableVariant(storeId, variantId);
  const clamped = Math.min(qty, available);

  await prisma.storeCartItem.update({
    where: { id: item.id },
    data: { quantity: clamped },
  });
  return getStoreCart(userId, storeId);
};

export const removeStoreCartItem = async (
  userId: string,
  storeId: string,
  variantId: string,
): Promise<StoreCartDTO> => {
  await prisma.storeCartItem.deleteMany({
    where: { userId, storeId, variantId },
  });
  return getStoreCart(userId, storeId);
};

export const clearStoreCart = async (
  userId: string,
  storeId: string,
): Promise<StoreCartDTO> => {
  await requireStore(storeId);
  await prisma.storeCartItem.deleteMany({ where: { userId, storeId } });
  return getStoreCart(userId, storeId);
};
