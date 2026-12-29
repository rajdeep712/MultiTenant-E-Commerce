import { Prisma } from "../../generated/prisma/index.js";
import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { invalidateCartVariantMetadata } from "./cart-cache.service.js";
import { searchSyncQueue } from "../queues/searchSync.queue.js";
import { refreshProductStockCaches } from "./product-cache.service.js";

export const CHECKOUT_HOLD_MS = 10 * 60_000;
type HoldLine = Pick<Prisma.CheckoutStockHoldCreateManyInput, "storeId" | "productVariantId" | "sizeLabel" | "quantity">;

export async function lockCheckout(tx: Prisma.TransactionClient, checkoutId: string) {
  await tx.$queryRaw`SELECT id FROM "Checkout" WHERE id = ${checkoutId} FOR UPDATE`;
}

export async function createStockHolds(tx: Prisma.TransactionClient, checkoutId: string, lines: HoldLine[]) {
  const grouped = new Map<string, Required<HoldLine>>();
  for (const line of lines) {
    const sizeLabel = line.sizeLabel ?? "";
    const key = JSON.stringify([line.productVariantId, sizeLabel]);
    const previous = grouped.get(key);
    if (previous) previous.quantity += line.quantity;
    else grouped.set(key, { ...line, sizeLabel });
  }
  const data = [...grouped.values()].sort((a, b) =>
    a.productVariantId.localeCompare(b.productVariantId) || a.sizeLabel.localeCompare(b.sizeLabel));
  try {
    await tx.checkoutStockHold.createMany({ data: data.map((line) => ({ ...line, checkoutId })) });
  } catch (error) {
    if (error instanceof Error && error.message.includes("STOCK_HOLD_UNAVAILABLE")) {
      throw new AppError("Some items are no longer available. Review your cart and try again.", "INSUFFICIENT_STOCK", 409);
    }
    throw error;
  }
}

export async function releaseStockHolds(
  tx: Prisma.TransactionClient,
  checkoutId: string,
  status: "HELD" | "RESERVED",
  storeId?: string,
) {
  const where = { checkoutId, status, ...(storeId ? { storeId } : {}) };
  const rows = await tx.checkoutStockHold.findMany({
    where,
    select: { productVariantId: true, sizeLabel: true },
    orderBy: [{ productVariantId: "asc" }, { sizeLabel: "asc" }],
  });
  for (const row of rows) {
    await tx.checkoutStockHold.updateMany({ where: { ...where, ...row }, data: { status: "RELEASED" } });
  }
}

export function refreshCheckoutAvailability(checkoutId: string, storeId?: string) {
  void (async () => {
    const items = await prisma.checkoutItem.findMany({
      where: { checkoutId, ...(storeId ? { checkoutStore: { storeId } } : {}) },
      select: { productGroupId: true, variantId: true },
    });
    await invalidateCartVariantMetadata(items.flatMap(({ variantId }) => variantId ? [variantId] : []));
    const groupIds = [...new Set(items.map(({ productGroupId }) => productGroupId))];
    if (!groupIds.length) return;
    try {
      await refreshProductStockCaches(groupIds);
    } catch (error) {
      await searchSyncQueue.add("REFRESH_AFTER_ORDER", { type: "REFRESH_AFTER_ORDER", groupIds });
      console.error("Checkout availability refresh queued for retry:", error);
    }
  })().catch((error) => console.error("Could not refresh checkout availability:", error));
}
