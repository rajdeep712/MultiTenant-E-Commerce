import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { effectiveSizePrices } from "../utils/sizePricing.js";
import {
  CartCacheUnavailableError,
  MAX_CART_QUANTITY,
  addCartItemToCache,
  buildCartResult,
  cartCacheItemField,
  clearCartInCache,
  getVariantMetadata,
  isMetadataPublished,
  markCartCacheDirty,
  mergeCartItemsInCache,
  normalizeSizeLabel,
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
  sizeLabel: string | null;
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
  sizeLabel: string;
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
    inventory: { availableQuantity: number } | null;
    sizeInventories: Array<{
      sizeLabel: string;
      availableQuantity: number;
      variantStatus: string;
      sellingPrice?: unknown;
      actualPrice?: unknown;
    }>;
  };
}

const mapCart = (rows: CartItemRow[]): CartDTO => {
  let count = 0;
  let subtotal = 0;

  const items: CartLine[] = rows.map((row) => {
    const nested = row.variant.sizeInventories.length > 0;
    const sizeEntry = nested
      ? row.variant.sizeInventories.find(
          (entry) => entry.sizeLabel === row.sizeLabel,
        )
      : undefined;
    const { sellingPrice: selling, actualPrice: actual } = effectiveSizePrices(
      row.variant,
      sizeEntry,
    );
    const stock = nested
      ? Math.max(
          0,
          Math.min(
            sizeEntry?.availableQuantity ?? 0,
            row.variant.inventory?.availableQuantity ?? 0,
          ),
        )
      : Math.max(0, row.variant.inventory?.availableQuantity ?? 0);
    const maxQuantity = Math.min(stock, MAX_CART_QUANTITY);
    const quantity = Math.max(1, Math.min(row.quantity, maxQuantity || row.quantity));
    const cover = row.variant.images.find((i) => i.isCover) ?? row.variant.images[0];

    count += quantity;
    subtotal += selling * quantity;

    return {
      variantId: row.variantId,
      sizeLabel: row.sizeLabel || null,
      quantity,
      maxQuantity,
      variantStatus: maxQuantity === 0 ? "OUT_OF_STOCK" : nested
        ? (sizeEntry?.variantStatus ?? "OUT_OF_STOCK")
        : row.variant.variantStatus,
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
      inventory: { select: { availableQuantity: true } },
      sizeInventories: {
        select: {
          sizeLabel: true,
          availableQuantity: true,
          variantStatus: true,
          sellingPrice: true,
          actualPrice: true,
        },
      },
      images: {
        select: { url: true, isCover: true },
      },
    },
  },
};

const availableStock = (quantity: number | null): number =>
  Math.max(0, Math.min(quantity ?? 0, MAX_CART_QUANTITY));

interface SelectionStockSource {
  variantStatus: string;
  inventory: { availableQuantity: number } | null;
  sizeInventories: Array<{
    sizeLabel: string;
    availableQuantity: number;
    variantStatus: string;
  }>;
}

type SelectionResult =
  | { ok: true; sizeLabel: string; available: number }
  | {
      ok: false;
      code: "SIZE_SELECTION_REQUIRED" | "SIZE_NOT_FOUND" | "VARIANT_OUT_OF_STOCK";
      message: string;
    };

const resolveSelectionStock = (
  variant: SelectionStockSource,
  sizeLabel?: string | null,
): SelectionResult => {
  const label = normalizeSizeLabel(sizeLabel);
  const nested = variant.sizeInventories.length > 0;

  if (nested) {
    if (!label) {
      return {
        ok: false,
        code: "SIZE_SELECTION_REQUIRED",
        message: "Select a size for this product.",
      };
    }
    const entry = variant.sizeInventories.find(
      (item) => item.sizeLabel === label,
    );
    if (!entry) {
      return {
        ok: false,
        code: "SIZE_NOT_FOUND",
        message: "The selected size is not available for this product.",
      };
    }
    const parentAvailable = availableStock(variant.inventory?.availableQuantity ?? 0);
    const available = Math.min(availableStock(entry.availableQuantity), parentAvailable);
    if (entry.variantStatus === "OUT_OF_STOCK" || available <= 0) {
      return {
        ok: false,
        code: "VARIANT_OUT_OF_STOCK",
        message: "This size is currently out of stock.",
      };
    }
    return { ok: true, sizeLabel: label, available };
  }

  if (label) {
    return {
      ok: false,
      code: "SIZE_NOT_FOUND",
      message: "This product does not use size-level stock.",
    };
  }

  const available = availableStock(variant.inventory?.availableQuantity ?? 0);
  if (variant.variantStatus === "OUT_OF_STOCK" || available <= 0) {
    return {
      ok: false,
      code: "VARIANT_OUT_OF_STOCK",
      message: "This variant is currently out of stock.",
    };
  }
  return { ok: true, sizeLabel: "", available };
};

const requireSelection = (
  variant: SelectionStockSource,
  sizeLabel?: string | null,
) => {
  const selection = resolveSelectionStock(variant, sizeLabel);
  if (!selection.ok) {
    const status = selection.code === "VARIANT_OUT_OF_STOCK" ? 409 : 400;
    throw new AppError(selection.message, selection.code, status);
  }
  return selection;
};

const requireAvailableMetadata = (
  metadata: CartVariantMetadata | undefined,
  sizeLabel?: string | null,
): { metadata: CartVariantMetadata; sizeLabel: string; available: number } => {
  if (!metadata || !isMetadataPublished(metadata)) {
    throw new AppError("Variant not found or unavailable.", "VARIANT_NOT_FOUND", 404);
  }

  const nested = metadata.sizeInventories.length > 0;
  if (nested) {
    const selection = requireSelection(
      {
        variantStatus: metadata.variantStatus,
        inventory: { availableQuantity: metadata.stock },
        sizeInventories: metadata.sizeInventories.map((entry) => ({ ...entry, availableQuantity: entry.quantity })),
      },
      sizeLabel,
    );
    return { metadata, ...selection };
  }

  const selection = requireSelection(
    {
      variantStatus: metadata.variantStatus,
      inventory: { availableQuantity: metadata.stock },
      sizeInventories: [],
    },
    sizeLabel,
  );
  return { metadata, ...selection };
};

const resolveAvailableMetadata = (
  metadata: CartVariantMetadata | undefined,
  sizeLabel?: string | null,
): { metadata: CartVariantMetadata; sizeLabel: string; available: number } | null => {
  if (!metadata || !isMetadataPublished(metadata)) return null;
  const selection = resolveSelectionStock(
    {
      variantStatus: metadata.variantStatus,
      inventory: { availableQuantity: metadata.stock },
      sizeInventories: metadata.sizeInventories.map((entry) => ({ ...entry, availableQuantity: entry.quantity })),
    },
    sizeLabel,
  );
  if (!selection.ok) return null;
  return { metadata, ...selection };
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
  sizeLabel: string | null | undefined,
  qty: number,
): Promise<CartDTO> => {
  const variant = await prisma.productVariant.findFirst({
    where: {
      id: variantId,
      status: "PUBLISHED",
      productGroup: { status: "PUBLISHED" },
    },
    include: {
      inventory: { select: { availableQuantity: true } },
      sizeInventories: {
        select: { sizeLabel: true, availableQuantity: true, variantStatus: true },
      },
    },
  });

  if (!variant) {
    throw new AppError("Variant not found or unavailable.", "VARIANT_NOT_FOUND", 404);
  }

  const selection = requireSelection(variant, sizeLabel);
  const cart = await ensureCart(userId);
  const existing = await prisma.cartItem.findUnique({
    where: {
      cartId_variantId_sizeLabel: {
        cartId: cart.id,
        variantId,
        sizeLabel: selection.sizeLabel,
      },
    },
  });

  const nextQuantity = Math.min((existing?.quantity ?? 0) + qty, selection.available);

  await prisma.cartItem.upsert({
    where: {
      cartId_variantId_sizeLabel: {
        cartId: cart.id,
        variantId,
        sizeLabel: selection.sizeLabel,
      },
    },
    create: {
      cartId: cart.id,
      variantId,
      sizeLabel: selection.sizeLabel,
      quantity: Math.min(qty, selection.available),
    },
    update: { quantity: nextQuantity },
  });
  markCartCacheDirty({ type: "market", userId });

  return getCartFromPostgres(userId);
};

const updateQuantityFromPostgres = async (
  userId: string,
  variantId: string,
  sizeLabel: string | null | undefined,
  qty: number,
): Promise<CartDTO> => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    throw new AppError("Cart is empty.", "CART_EMPTY", 404);
  }

  const normalizedSize = normalizeSizeLabel(sizeLabel);
  const item = await prisma.cartItem.findUnique({
    where: {
      cartId_variantId_sizeLabel: {
        cartId: cart.id,
        variantId,
        sizeLabel: normalizedSize,
      },
    },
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
    include: {
      inventory: { select: { availableQuantity: true } },
      sizeInventories: {
        select: { sizeLabel: true, availableQuantity: true, variantStatus: true },
      },
    },
  });

  if (!variant) {
    throw new AppError("Variant not found or unavailable.", "VARIANT_NOT_FOUND", 404);
  }

  const selection = requireSelection(variant, normalizedSize);
  const clamped = Math.min(qty, selection.available);
  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: clamped } });
  markCartCacheDirty({ type: "market", userId });
  return getCartFromPostgres(userId);
};

const removeItemFromPostgres = async (
  userId: string,
  variantId: string,
  sizeLabel: string | null | undefined,
): Promise<CartDTO> => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (cart) {
    await prisma.cartItem.deleteMany({
      where: {
        cartId: cart.id,
        variantId,
        sizeLabel: normalizeSizeLabel(sizeLabel),
      },
    });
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
  sizeLabel?: string | null;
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
      const sizeLabel = normalizeSizeLabel(entry.sizeLabel);
      const variant = await tx.productVariant.findFirst({
        where: {
          id: entry.variantId,
          status: "PUBLISHED",
          productGroup: { status: "PUBLISHED" },
        },
        include: {
          inventory: { select: { availableQuantity: true } },
          sizeInventories: {
            select: { sizeLabel: true, availableQuantity: true, variantStatus: true },
          },
        },
      });
      if (!variant) continue;

      const selection = resolveSelectionStock(variant, sizeLabel);
      if (!selection.ok) continue;

      const existing = await tx.cartItem.findUnique({
        where: {
          cartId_variantId_sizeLabel: {
            cartId: cart.id,
            variantId: entry.variantId,
            sizeLabel: selection.sizeLabel,
          },
        },
      });

      await tx.cartItem.upsert({
        where: {
          cartId_variantId_sizeLabel: {
            cartId: cart.id,
            variantId: entry.variantId,
            sizeLabel: selection.sizeLabel,
          },
        },
        create: {
          cartId: cart.id,
          variantId: entry.variantId,
          sizeLabel: selection.sizeLabel,
          quantity: Math.min(qty, selection.available),
        },
        update: {
          quantity: existing
            ? Math.min(existing.quantity + qty, selection.available)
            : Math.min(qty, selection.available),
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
  sizeLabel?: string | null,
): Promise<CartDTO> => {
  const qty = normalizeQty(quantity);
  const scope: CartScope = { type: "market", userId };
  let mutationStarted = false;

  try {
    const [state, initialMetadata] = await Promise.all([
      readCartState(scope),
      getVariantMetadata([variantId]),
    ]);
    const { available, sizeLabel: selectedSize } = requireAvailableMetadata(
      initialMetadata.get(variantId),
      sizeLabel,
    );

    const metadata =
      state.items.length > 0
        ? await getVariantMetadata([
            ...state.items.map((item) => item.variantId),
            variantId,
          ])
        : initialMetadata;

    mutationStarted = true;
    const nextState = await addCartItemToCache(
      scope,
      variantId,
      selectedSize,
      qty,
      available,
    );
    scheduleCartSync(scope);
    return buildFromCache(nextState, metadata);
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return addItemFromPostgres(userId, variantId, sizeLabel, qty);
    }
    throw error;
  }
};

export const updateQuantity = async (
  userId: string,
  variantId: string,
  quantity?: unknown,
  sizeLabel?: string | null,
): Promise<CartDTO> => {
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty)) {
    throw new AppError("Quantity must be a number.", "INVALID_QUANTITY", 400);
  }
  const normalizedSize = normalizeSizeLabel(sizeLabel);

  const scope: CartScope = { type: "market", userId };
  let mutationStarted = false;

  try {
    const state = await readCartState(scope);
    if (!state.exists) {
      throw new AppError("Cart is empty.", "CART_EMPTY", 404);
    }
    const existing = state.items.find(
      (item) =>
        item.variantId === variantId &&
        normalizeSizeLabel(item.sizeLabel) === normalizedSize,
    );
    if (!existing) {
      throw new AppError("Item is not in the cart.", "CART_ITEM_NOT_FOUND", 404);
    }

    const metadata = await getVariantMetadata(
      state.items.map((item) => item.variantId),
    );
    const available =
      qty > 0
        ? requireAvailableMetadata(metadata.get(variantId), normalizedSize)
            .available
        : 0;

    mutationStarted = true;
    const result = await updateCartItemInCache(
      scope,
      variantId,
      normalizedSize,
      qty,
      available,
    );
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
      return updateQuantityFromPostgres(userId, variantId, normalizedSize, qty);
    }
    throw error;
  }
};

export const removeItem = async (
  userId: string,
  variantId: string,
  sizeLabel?: string | null,
): Promise<CartDTO> => {
  const normalizedSize = normalizeSizeLabel(sizeLabel);
  const scope: CartScope = { type: "market", userId };
  let mutationStarted = false;

  try {
    const state = await readCartState(scope);
    if (state.items.length === 0) return emptyCart();

    const metadata = await getVariantMetadata(
      state.items.map((item) => item.variantId),
    );

    mutationStarted = true;
    const result = await removeCartItemsFromCache(scope, [
      cartCacheItemField(variantId, normalizedSize),
    ]);
    if (result.status === "OK" && result.changed) {
      scheduleCartSync(scope);
    }
    return buildFromCache(
      result.status === "OK" ? result.state : { exists: false, version: 0, items: [] },
      metadata,
    );
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return removeItemFromPostgres(userId, variantId, normalizedSize);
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

    const entries: Array<{
      variantId: string;
      sizeLabel: string;
      quantity: number;
      available: number;
    }> = [];
    for (const entry of items) {
      const selection = resolveAvailableMetadata(
        metadata.get(entry.variantId),
        entry.sizeLabel,
      );
      if (!selection) continue;

      entries.push({
        variantId: entry.variantId,
        sizeLabel: selection.sizeLabel,
        quantity: normalizeQty(entry.quantity),
        available: selection.available,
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
