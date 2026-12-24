import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";
import { enqueueCartSync } from "../queues/cartSync.queue.js";
import {
  MAX_CART_QUANTITY,
  cartScopeDbKey,
  readCachedCartState,
  type CartCacheItem,
  type CartScope,
} from "./cart-cache.service.js";

export interface CartSyncResult {
  status: "applied" | "up_to_date" | "no_cache";
  version: number | null;
}

const clampQuantity = (quantity: number): number =>
  Math.max(1, Math.min(MAX_CART_QUANTITY, Math.floor(quantity)));

const replaceCartSnapshot = async (
  tx: Prisma.TransactionClient,
  scope: CartScope,
  items: CartCacheItem[],
): Promise<void> => {
  const requestedIds = items.map((item) => item.variantId);
  const existingVariants =
    requestedIds.length > 0
      ? await tx.productVariant.findMany({
          where: { id: { in: requestedIds } },
          select: { id: true },
        })
      : [];
  const existingIds = new Set(existingVariants.map((variant) => variant.id));
  const validItems = items.filter((item) => existingIds.has(item.variantId));

  if (scope.type === "market") {
    const cart = await tx.cart.upsert({
      where: { userId: scope.userId },
      create: { userId: scope.userId },
      update: {},
      select: { id: true },
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    if (validItems.length > 0) {
      await tx.cartItem.createMany({
        data: validItems.map((item) => ({
          cartId: cart.id,
          variantId: item.variantId,
          sizeLabel: item.sizeLabel,
          quantity: clampQuantity(item.quantity),
          createdAt: new Date(item.addedAt),
        })),
      });
    }
    return;
  }

  await tx.storeCartItem.deleteMany({
    where: { userId: scope.userId, storeId: scope.storeId },
  });
  if (validItems.length > 0) {
    await tx.storeCartItem.createMany({
      data: validItems.map((item) => ({
        userId: scope.userId,
        storeId: scope.storeId,
        variantId: item.variantId,
        sizeLabel: item.sizeLabel,
        quantity: clampQuantity(item.quantity),
        createdAt: new Date(item.addedAt),
      })),
    });
  }
};

export const applyLatestCartSnapshot = async (
  scope: CartScope,
): Promise<CartSyncResult> => {
  const state = await readCachedCartState(scope);
  if (!state) {
    return { status: "no_cache", version: null };
  }

  const scopeKey = cartScopeDbKey(scope);

  return prisma.$transaction(async (tx) => {
    await tx.cartSyncState.upsert({
      where: { scope: scopeKey },
      create: { scope: scopeKey, version: 0 },
      update: {},
    });
    const locked = await tx.$queryRaw<Array<{ version: number }>>`
      SELECT "version" FROM "CartSyncState"
      WHERE "scope" = ${scopeKey}
      FOR UPDATE
    `;
    const currentVersion = locked[0]?.version ?? 0;

    if (state.version <= currentVersion) {
      return { status: "up_to_date", version: currentVersion };
    }

    await replaceCartSnapshot(tx, scope, state.items);
    const updated = await tx.cartSyncState.update({
      where: { scope: scopeKey },
      data: { version: state.version },
      select: { version: true },
    });

    return { status: "applied", version: updated.version };
  });
};

export const scheduleCartSync = (scope: CartScope): void => {
  void enqueueCartSync(scope).catch((error) => {
    console.error(
      `Failed to enqueue cart snapshot sync for ${cartScopeDbKey(scope)}:`,
      error instanceof Error ? error.message : error,
    );
  });
};
