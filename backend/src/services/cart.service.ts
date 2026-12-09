import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";

const MAX_CART_QUANTITY = 99;

const toHttps = (url: string | null | undefined): string | null =>
  url ? url.replace(/^http:\/\//, "https://") : null;

const round2 = (n: number): number => Math.round(n * 100) / 100;

const normalizeQty = (value: unknown): number => {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, MAX_CART_QUANTITY);
};

export interface CartLine {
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

export interface CartDTO {
  items: CartLine[];
  count: number;
  subtotal: number;
}

interface CartItemRow {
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

const mapCart = (rows: CartItemRow[]): CartDTO => {
  let count = 0;
  let subtotal = 0;

  const items: CartLine[] = rows.map((row) => {
    const selling = Number(row.variant.sellingPrice);
    const actual = Number(row.variant.actualPrice);
    const stock = Math.max(0, row.variant.inventory?.quantity ?? 0);
    const maxQuantity = Math.min(stock, MAX_CART_QUANTITY);
    const quantity = Math.max(1, Math.min(row.quantity, maxQuantity || row.quantity));
    const cover = row.variant.images.find((i) => i.isCover) ?? row.variant.images[0];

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

const ensureCart = async (userId: string) =>
  prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });

const includeForCart = {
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

export const getCart = async (userId: string): Promise<CartDTO> => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) return { items: [], count: 0, subtotal: 0 };

  const rows = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    orderBy: { createdAt: "asc" },
    include: includeForCart,
  });

  return mapCart(rows as unknown as CartItemRow[]);
};

const availableStock = (quantity: number | null): number =>
  Math.max(0, Math.min(quantity ?? 0, MAX_CART_QUANTITY));

export const addItem = async (
  userId: string,
  variantId: string,
  quantity?: unknown,
): Promise<CartDTO> => {
  const qty = normalizeQty(quantity);

  const variant = await prisma.productVariant.findFirst({
    where: {
      id: variantId,
      status: "PUBLISHED",
      productGroup: { status: "PUBLISHED" },
    },
    include: { inventory: { select: { quantity: true } } },
  });

  if (!variant) {
    throw new AppError("Variant not found or unavailable.", "VARIANT_NOT_FOUND", 404);
  }

  const available = availableStock(variant.inventory?.quantity ?? 0);
  if (variant.variantStatus === "OUT_OF_STOCK" || available <= 0) {
    throw new AppError("This variant is currently out of stock.", "VARIANT_OUT_OF_STOCK", 409);
  }

  const cart = await ensureCart(userId);
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
  });

  const nextQuantity = Math.min((existing?.quantity ?? 0) + qty, available);

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    create: { cartId: cart.id, variantId, quantity: Math.min(qty, available) },
    update: { quantity: nextQuantity },
  });

  return getCart(userId);
};

export const updateQuantity = async (
  userId: string,
  variantId: string,
  quantity?: unknown,
): Promise<CartDTO> => {
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty)) {
    throw new AppError("Quantity must be a number.", "INVALID_QUANTITY", 400);
  }

  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    throw new AppError("Cart is empty.", "CART_EMPTY", 404);
  }

  const item = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
  });
  if (!item) {
    throw new AppError("Item is not in the cart.", "CART_ITEM_NOT_FOUND", 404);
  }

  if (qty <= 0) {
    await prisma.cartItem.delete({ where: { id: item.id } });
    return getCart(userId);
  }

  const variant = await prisma.productVariant.findFirst({
    where: {
      id: variantId,
      status: "PUBLISHED",
      productGroup: { status: "PUBLISHED" },
    },
    include: { inventory: { select: { quantity: true } } },
  });

  if (!variant) {
    throw new AppError("Variant not found or unavailable.", "VARIANT_NOT_FOUND", 404);
  }

  const available = availableStock(variant.inventory?.quantity ?? 0);
  if (variant.variantStatus === "OUT_OF_STOCK" || available <= 0) {
    throw new AppError("This variant is currently out of stock.", "VARIANT_OUT_OF_STOCK", 409);
  }

  // The database inventory is the source of truth; never accept a cart
  // quantity above what is actually available.
  const clamped = Math.min(qty, available);

  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: clamped } });
  return getCart(userId);
};

export const removeItem = async (
  userId: string,
  variantId: string,
): Promise<CartDTO> => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, variantId } });
  }
  return getCart(userId);
};

export const clearCart = async (userId: string): Promise<CartDTO> => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }
  return { items: [], count: 0, subtotal: 0 };
};

export interface MergeCartItem {
  variantId: string;
  quantity: number;
}

export const mergeCart = async (
  userId: string,
  items: MergeCartItem[],
): Promise<CartDTO> => {
  const cart = await ensureCart(userId);

  await prisma.$transaction(async (tx) => {
    for (const entry of items) {
      const qty = normalizeQty(entry.quantity);
      const variant = await tx.productVariant.findFirst({
        where: {
          id: entry.variantId,
          status: "PUBLISHED",
          productGroup: { status: "PUBLISHED" },
        },
        include: { inventory: { select: { quantity: true } } },
      });
      if (!variant) continue;

      const available = availableStock(variant.inventory?.quantity ?? 0);
      if (variant.variantStatus === "OUT_OF_STOCK" || available <= 0) continue;

      const existing = await tx.cartItem.findUnique({
        where: { cartId_variantId: { cartId: cart.id, variantId: entry.variantId } },
      });

      await tx.cartItem.upsert({
        where: { cartId_variantId: { cartId: cart.id, variantId: entry.variantId } },
        create: { cartId: cart.id, variantId: entry.variantId, quantity: Math.min(qty, available) },
        update: {
          quantity: existing
            ? Math.min(existing.quantity + qty, available)
            : Math.min(qty, available),
        },
      });
    }
  });

  return getCart(userId);
};