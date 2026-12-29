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
  normalizeSizeLabel,
  readCartState,
  removeCartItemsFromCache,
  updateCartItemInCache,
  type CartCacheState,
  type CartScope,
  type CartVariantMetadata,
} from "./cart-cache.service.js";
import { scheduleCartSync } from "./cartSync.service.js";
import {
  getStorefrontStoreById,
  type StorefrontStoreSummary,
} from "./marketplace.service.js";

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

export interface StoreCartDTO {
  store: StorefrontStoreSummary;
  items: StoreCartLine[];
  count: number;
  subtotal: number;
}

interface StoreCartItemRow {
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

const mapStoreCart = (rows: StoreCartItemRow[]) => {
  let count = 0;
  let subtotal = 0;

  const items: StoreCartLine[] = rows.map((row) => {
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

const requireStore = async (storeId: string): Promise<StorefrontStoreSummary> => {
  const store = await getStorefrontStoreById(storeId);
  if (!store) {
    throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
  }
  return store;
};

const availableStock = (quantity: number | null): number =>
  Math.max(0, Math.min(quantity ?? 0, MAX_CART_QUANTITY));

interface StoreSelectionSource {
  variantStatus: string;
  inventory: { availableQuantity: number } | null;
  sizeInventories: Array<{
    sizeLabel: string;
    availableQuantity: number;
    variantStatus: string;
  }>;
}

type StoreSelectionResult =
  | { ok: true; sizeLabel: string; available: number }
  | {
      ok: false;
      code: "SIZE_SELECTION_REQUIRED" | "SIZE_NOT_FOUND" | "VARIANT_OUT_OF_STOCK";
      message: string;
    };

const resolveStoreSelection = (
  variant: StoreSelectionSource,
  sizeLabel?: string | null,
): StoreSelectionResult => {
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

const requireStoreSelection = (
  variant: StoreSelectionSource,
  sizeLabel?: string | null,
) => {
  const selection = resolveStoreSelection(variant, sizeLabel);
  if (!selection.ok) {
    throw new AppError(
      selection.message,
      selection.code,
      selection.code === "VARIANT_OUT_OF_STOCK" ? 409 : 400,
    );
  }
  return selection;
};

const requireAvailableVariant = async (
  storeId: string,
  variantId: string,
  sizeLabel?: string | null,
) => {
  const variant = await prisma.productVariant.findFirst({
    where: {
      id: variantId,
      status: "PUBLISHED",
      productGroup: { status: "PUBLISHED", storeId },
    },
    include: {
      inventory: { select: { availableQuantity: true } },
      sizeInventories: {
        select: { sizeLabel: true, availableQuantity: true, variantStatus: true },
      },
    },
  });

  if (!variant) {
    throw new AppError(
      "This product is not available in this store.",
      "VARIANT_NOT_FOUND",
      404,
    );
  }

  return { variant, ...requireStoreSelection(variant, sizeLabel) };
};

const requireAvailableMetadata = (
  storeId: string,
  metadata: CartVariantMetadata | undefined,
  sizeLabel?: string | null,
): { metadata: CartVariantMetadata; sizeLabel: string; available: number } => {
  if (!metadata || !isMetadataPublished(metadata) || metadata.group.storeId !== storeId) {
    throw new AppError(
      "This product is not available in this store.",
      "VARIANT_NOT_FOUND",
      404,
    );
  }

  return {
    metadata,
    ...requireStoreSelection(
      {
        variantStatus: metadata.variantStatus,
        inventory: { availableQuantity: metadata.stock },
        sizeInventories: metadata.sizeInventories.map((entry) => ({ ...entry, availableQuantity: entry.quantity })),
      },
      sizeLabel,
    ),
  };
};

const getStoreCartFromPostgres = async (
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

const addStoreCartItemFromPostgres = async (
  userId: string,
  storeId: string,
  variantId: string,
  sizeLabel: string | null | undefined,
  qty: number,
): Promise<StoreCartDTO> => {
  const { sizeLabel: selectedSize, available } = await requireAvailableVariant(
    storeId,
    variantId,
    sizeLabel,
  );
  await requireStore(storeId);

  const existing = await prisma.storeCartItem.findUnique({
    where: {
      userId_storeId_variantId_sizeLabel: {
        userId,
        storeId,
        variantId,
        sizeLabel: selectedSize,
      },
    },
  });

  const nextQuantity = Math.min((existing?.quantity ?? 0) + qty, available);

  await prisma.storeCartItem.upsert({
    where: {
      userId_storeId_variantId_sizeLabel: {
        userId,
        storeId,
        variantId,
        sizeLabel: selectedSize,
      },
    },
    create: {
      userId,
      storeId,
      variantId,
      sizeLabel: selectedSize,
      quantity: Math.min(qty, available),
    },
    update: { quantity: nextQuantity },
  });
  markCartCacheDirty({ type: "store", storeId, userId });

  return getStoreCartFromPostgres(userId, storeId);
};

const updateStoreCartItemFromPostgres = async (
  userId: string,
  storeId: string,
  variantId: string,
  sizeLabel: string | null | undefined,
  qty: number,
): Promise<StoreCartDTO> => {
  const normalizedSize = normalizeSizeLabel(sizeLabel);
  const item = await prisma.storeCartItem.findUnique({
    where: {
      userId_storeId_variantId_sizeLabel: {
        userId,
        storeId,
        variantId,
        sizeLabel: normalizedSize,
      },
    },
  });
  if (!item) {
    throw new AppError("Item is not in the cart.", "CART_ITEM_NOT_FOUND", 404);
  }

  if (qty <= 0) {
    await requireStore(storeId);
    await prisma.storeCartItem.delete({ where: { id: item.id } });
    markCartCacheDirty({ type: "store", storeId, userId });
    return getStoreCartFromPostgres(userId, storeId);
  }

  const { available } = await requireAvailableVariant(
    storeId,
    variantId,
    normalizedSize,
  );
  await requireStore(storeId);
  const clamped = Math.min(qty, available);

  await prisma.storeCartItem.update({
    where: { id: item.id },
    data: { quantity: clamped },
  });
  markCartCacheDirty({ type: "store", storeId, userId });
  return getStoreCartFromPostgres(userId, storeId);
};

const removeStoreCartItemFromPostgres = async (
  userId: string,
  storeId: string,
  variantId: string,
  sizeLabel: string | null | undefined,
): Promise<StoreCartDTO> => {
  await requireStore(storeId);
  await prisma.storeCartItem.deleteMany({
    where: {
      userId,
      storeId,
      variantId,
      sizeLabel: normalizeSizeLabel(sizeLabel),
    },
  });
  markCartCacheDirty({ type: "store", storeId, userId });
  return getStoreCartFromPostgres(userId, storeId);
};

const clearStoreCartFromPostgres = async (
  userId: string,
  storeId: string,
): Promise<StoreCartDTO> => {
  await requireStore(storeId);
  await prisma.storeCartItem.deleteMany({ where: { userId, storeId } });
  markCartCacheDirty({ type: "store", storeId, userId });
  return getStoreCartFromPostgres(userId, storeId);
};

const emptyStoreCart = (store: StorefrontStoreSummary): StoreCartDTO => ({
  store,
  items: [],
  count: 0,
  subtotal: 0,
});

const buildStoreCartDTO = (
  store: StorefrontStoreSummary,
  state: CartCacheState,
  metadata: Map<string, CartVariantMetadata>,
): StoreCartDTO => ({
  store,
  ...buildCartResult(state.items, metadata),
});

export const getStoreCart = async (
  userId: string,
  storeId: string,
): Promise<StoreCartDTO> => {
  const store = await requireStore(storeId);
  const scope: CartScope = { type: "store", storeId, userId };

  try {
    const state = await readCartState(scope);
    if (state.items.length === 0) return emptyStoreCart(store);

    const metadata = await getVariantMetadata(
      state.items.map((item) => item.variantId),
    );
    return buildStoreCartDTO(store, state, metadata);
  } catch (error) {
    if (error instanceof CartCacheUnavailableError) {
      return getStoreCartFromPostgres(userId, storeId);
    }
    throw error;
  }
};

export const addStoreCartItem = async (
  userId: string,
  storeId: string,
  variantId: string,
  quantity?: unknown,
  sizeLabel?: string | null,
): Promise<StoreCartDTO> => {
  const qty = normalizeQty(quantity);
  const scope: CartScope = { type: "store", storeId, userId };
  let mutationStarted = false;

  try {
    const [state, initialMetadata] = await Promise.all([
      readCartState(scope),
      getVariantMetadata([variantId]),
    ]);
    const { sizeLabel: selectedSize, available } = requireAvailableMetadata(
      storeId,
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

    const store = await requireStore(storeId);

    mutationStarted = true;
    const nextState = await addCartItemToCache(
      scope,
      variantId,
      selectedSize,
      qty,
      available,
    );
    scheduleCartSync(scope);
    return buildStoreCartDTO(store, nextState, metadata);
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return addStoreCartItemFromPostgres(
        userId,
        storeId,
        variantId,
        sizeLabel,
        qty,
      );
    }
    throw error;
  }
};

export const updateStoreCartItem = async (
  userId: string,
  storeId: string,
  variantId: string,
  quantity?: unknown,
  sizeLabel?: string | null,
): Promise<StoreCartDTO> => {
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty)) {
    throw new AppError("Quantity must be a number.", "INVALID_QUANTITY", 400);
  }
  const normalizedSize = normalizeSizeLabel(sizeLabel);

  const scope: CartScope = { type: "store", storeId, userId };
  let mutationStarted = false;

  try {
    const state = await readCartState(scope);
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
        ? requireAvailableMetadata(
            storeId,
            metadata.get(variantId),
            normalizedSize,
          ).available
        : 0;

    const store = await requireStore(storeId);

    mutationStarted = true;
    const result = await updateCartItemInCache(
      scope,
      variantId,
      normalizedSize,
      qty,
      available,
    );
    if (result.status !== "OK") {
      throw new AppError("Item is not in the cart.", "CART_ITEM_NOT_FOUND", 404);
    }
    if (result.changed) {
      scheduleCartSync(scope);
    }
    return buildStoreCartDTO(store, result.state, metadata);
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return updateStoreCartItemFromPostgres(
        userId,
        storeId,
        variantId,
        normalizedSize,
        qty,
      );
    }
    throw error;
  }
};

export const removeStoreCartItem = async (
  userId: string,
  storeId: string,
  variantId: string,
  sizeLabel?: string | null,
): Promise<StoreCartDTO> => {
  const normalizedSize = normalizeSizeLabel(sizeLabel);
  const store = await requireStore(storeId);
  const scope: CartScope = { type: "store", storeId, userId };
  let mutationStarted = false;

  try {
    const state = await readCartState(scope);
    if (state.items.length === 0) return emptyStoreCart(store);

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
    return buildStoreCartDTO(
      store,
      result.status === "OK" ? result.state : { exists: false, version: 0, items: [] },
      metadata,
    );
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return removeStoreCartItemFromPostgres(
        userId,
        storeId,
        variantId,
        normalizedSize,
      );
    }
    throw error;
  }
};

export const clearStoreCart = async (
  userId: string,
  storeId: string,
): Promise<StoreCartDTO> => {
  const store = await requireStore(storeId);
  const scope: CartScope = { type: "store", storeId, userId };
  let mutationStarted = false;

  try {
    const state = await readCartState(scope);
    if (!state.exists || state.items.length === 0) return emptyStoreCart(store);

    mutationStarted = true;
    await clearCartInCache(scope);
    scheduleCartSync(scope);
    return emptyStoreCart(store);
  } catch (error) {
    if (!mutationStarted && error instanceof CartCacheUnavailableError) {
      return clearStoreCartFromPostgres(userId, storeId);
    }
    throw error;
  }
};
