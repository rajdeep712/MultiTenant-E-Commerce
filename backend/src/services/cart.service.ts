import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import {
  CartCacheUnavailableError,
  MAX_CART_QUANTITY,
  addCartItemToCache,
  availableStockForMetadata,
  buildCartResult,
  clearCartInCache,
  getVariantMetadata,
  isMetadataPublished,
  markCartCacheDirty,
  mergeCartItemsInCache,
  readCartState,
  removeCartItemsFromCache,
  updateCartItemInCache,
  type CartCacheState,
  type CartScope,
  type CartVariantMetadata,
} from "./cart-cache.service.js";
import { scheduleCartSync } from "./cartSync.service.js";

const toHttps = (url: string | null | undefined): string | null =>
  url ? url.replace(/^http:\/\//, "https://") : null;

const round2 = (n: number): number => Math.round(n * 100) / 100;

const normalizeQty = (value: unknown): number => {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, MAX_CART_QUANTITY);
};

const emptyCart = (): CartDTO => ({ items: [], count: 0, subtotal: 0 });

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

const availableStock = (quantity: number | null): number =>
  Math.max(0, Math.min(quantity ?? 0, MAX_CART_QUANTITY));

const requireAvailableMetadata = (
  metadata: CartVariantMetadata | undefined,
): { metadata: CartVariantMetadata; available: number } => {
  if (!metadata || !isMetadataPublished(metadata)) {
    throw new AppError("Variant not found or unavailable.", "VARIANT_NOT_FOUND", 404);
  }

  const available = availableStockForMetadata(metadata);
  if (metadata.variantStatus === "OUT_OF_STOCK" || available <= 0) {
    throw new AppError("This variant is currently out of stock.", "VARIANT_OUT_OF_STOCK", 409);
  }

  return { metadata, available };
};

const getCartFromPostgres = async (userId: string): Promise<CartDTO> => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) return emptyCart();

  const rows = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    orderBy: { createdAt: "asc" },
    include: includeForCart,
  });

  return mapCart(rows as unknown as CartItemRow[]);
};

const addItemFromPostgres = async (
  userId: string,
  variantId: string,
  qty: number,
): Promise<CartDTO> => {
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
  markCartCacheDirty({ type: "market", userId });

  return getCartFromPostgres(userId);
};

const updateQuantityFromPostgres = async (
  userId: string,
  variantId: string,
  qty: number,
): Promise<CartDTO> => {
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
    markCartCacheDirty({ type: "market", userId });
    return getCartFromPostgres(userId);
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

  const clamped = Math.min(qty, available);
  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: clamped } });
  markCartCacheDirty({ type: "market", userId });
  return getCartFromPostgres(userId);
};

const removeItemFromPostgres = async (
  userId: string,
  variantId: string,
): Promise<CartDTO> => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, variantId } });
  }
  markCartCacheDirty({ type: "market", userId });
  return getCartFromPostgres(userId);
};

const clearCartFromPostgres = async (userId: string): Promise<CartDTO> => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }
  markCartCacheDirty({ type: "market", userId });
  return emptyCart();
};

export interface MergeCartItem {
  variantId: string;
  quantity: number;
}

const mergeCartFromPostgres = async (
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
  markCartCacheDirty({ type: "market", userId });

  return getCartFromPostgres(userId);
};

const buildFromCache = (
  state: CartCacheState,
  metadata: Map<string, CartVariantMetadata>,
): CartDTO => buildCartResult(state.items, metadata);

export const getCart = async (userId: string): Promise<CartDTO> => {
  const scope: CartScope = { type: "market", userId };

  try {
    const state = await readCartState(scope);
    if (state.items.length === 0) return emptyCart();

    const metadata = await getVariantMetadata(
      state.items.map((item) => item.variantId),
    );
    return buildFromCache(state, metadata);
  } catch (error) {
    if (error instanceof CartCacheUnavailableError) {
      return getCartFromPostgres(userId);
    }
    throw error;
  }
};

export const addItem = async (
  userId: string,
  variantId: string,
  quantity?: unknown,
): Promise<CartDTO> => {
  const qty = normalizeQty(quantity);
  const scope: CartScope = { type: "market", userId };
  let mutationStarted = false;

  try {
    const [state, initialMetadata] = await Promise.all([
      readCartState(scope),
      getVariantMetadata([variantId]),
    ]);
    const { available } = requireAvailableMetadata(initialMetadata.get(variantId));

    const metadata =
      state.items.length > 0
        ? await getVariantMetadata([
            ...state.items.map((item) => item.variantId),
            variantId,
          ])
        : initialMetadata;

    mutationStarted = true;
    const nextState = await addCartItemToCache(scope, variantId, qty, available);
    scheduleCartSync(scope);
    return buildFromCache(nextState, metadata);
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return addItemFromPostgres(userId, variantId, qty);
    }
    throw error;
  }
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

  const scope: CartScope = { type: "market", userId };
  let mutationStarted = false;

  try {
    const state = await readCartState(scope);
    if (!state.exists) {
      throw new AppError("Cart is empty.", "CART_EMPTY", 404);
    }
    const existing = state.items.find((item) => item.variantId === variantId);
    if (!existing) {
      throw new AppError("Item is not in the cart.", "CART_ITEM_NOT_FOUND", 404);
    }

    const metadata = await getVariantMetadata(
      state.items.map((item) => item.variantId),
    );
    const available =
      qty > 0 ? requireAvailableMetadata(metadata.get(variantId)).available : 0;

    mutationStarted = true;
    const result = await updateCartItemInCache(scope, variantId, qty, available);
    if (result.status === "CART_MISSING") {
      throw new AppError("Cart is empty.", "CART_EMPTY", 404);
    }
    if (result.status === "ITEM_MISSING") {
      throw new AppError("Item is not in the cart.", "CART_ITEM_NOT_FOUND", 404);
    }
    if (result.changed) {
      scheduleCartSync(scope);
    }
    return buildFromCache(result.state, metadata);
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return updateQuantityFromPostgres(userId, variantId, qty);
    }
    throw error;
  }
};

export const removeItem = async (
  userId: string,
  variantId: string,
): Promise<CartDTO> => {
  const scope: CartScope = { type: "market", userId };
  let mutationStarted = false;

  try {
    const state = await readCartState(scope);
    if (state.items.length === 0) return emptyCart();

    const metadata = await getVariantMetadata(
      state.items.map((item) => item.variantId),
    );

    mutationStarted = true;
    const result = await removeCartItemsFromCache(scope, [variantId]);
    if (result.status === "OK" && result.changed) {
      scheduleCartSync(scope);
    }
    return buildFromCache(
      result.status === "OK" ? result.state : { exists: false, version: 0, items: [] },
      metadata,
    );
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return removeItemFromPostgres(userId, variantId);
    }
    throw error;
  }
};

export const clearCart = async (userId: string): Promise<CartDTO> => {
  const scope: CartScope = { type: "market", userId };
  let mutationStarted = false;

  try {
    const state = await readCartState(scope);
    if (!state.exists || state.items.length === 0) return emptyCart();

    mutationStarted = true;
    await clearCartInCache(scope);
    scheduleCartSync(scope);
    return emptyCart();
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return clearCartFromPostgres(userId);
    }
    throw error;
  }
};

export const mergeCart = async (
  userId: string,
  items: MergeCartItem[],
): Promise<CartDTO> => {
  const scope: CartScope = { type: "market", userId };
  let mutationStarted = false;

  try {
    const state = await readCartState(scope);
    const metadata = await getVariantMetadata([
      ...state.items.map((item) => item.variantId),
      ...items.map((item) => item.variantId),
    ]);

    const entries: Array<{ variantId: string; quantity: number; available: number }> = [];
    for (const entry of items) {
      const meta = metadata.get(entry.variantId);
      if (!meta || !isMetadataPublished(meta)) continue;

      const available = availableStockForMetadata(meta);
      if (meta.variantStatus === "OUT_OF_STOCK" || available <= 0) continue;

      entries.push({
        variantId: entry.variantId,
        quantity: normalizeQty(entry.quantity),
        available,
      });
    }

    mutationStarted = true;
    const result = await mergeCartItemsInCache(scope, entries);
    if (result.status === "OK" && result.changed) {
      scheduleCartSync(scope);
    }
    return buildFromCache(result.state, metadata);
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return mergeCartFromPostgres(userId, items);
    }
    throw error;
  }
};
