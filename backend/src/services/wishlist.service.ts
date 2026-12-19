import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import {
  getMarketplaceGroupsByIds,
  type MarketplaceGroupDto,
} from "./marketplace.service.js";

const DEFAULT_WISHLIST_LIMIT = 100;
const MAX_WISHLIST_LIMIT = 200;
const MAX_WISHLIST_IDS = 2000;

const visibleWishlistWhere = (productGroupId?: string) => ({
  productGroup: {
    status: "PUBLISHED" as const,
    variants: { some: { status: "PUBLISHED" as const } },
    store: { isActive: true },
  },
  ...(productGroupId ? { productGroupId } : {}),
});

export type WishlistItemDto = {
  productGroupId: string;
  savedAt: string;
  group: MarketplaceGroupDto;
};

export type WishlistDto = {
  items: WishlistItemDto[];
  total: number;
};

export const getWishlistIds = async (userId: string): Promise<string[]> => {
  const rows = await prisma.wishlistItem.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: MAX_WISHLIST_IDS,
    select: { productGroupId: true },
  });

  return rows.map((row) => row.productGroupId);
};

export const getWishlist = async (
  userId: string,
  limit = DEFAULT_WISHLIST_LIMIT,
): Promise<WishlistDto> => {
  const safeLimit = Math.min(
    Math.max(1, Number.isFinite(limit) ? Math.trunc(limit) : DEFAULT_WISHLIST_LIMIT),
    MAX_WISHLIST_LIMIT,
  );
  const where = { userId, ...visibleWishlistWhere() };

  const [rows, total] = await Promise.all([
    prisma.wishlistItem.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: safeLimit,
      select: { productGroupId: true, createdAt: true },
    }),
    prisma.wishlistItem.count({ where }),
  ]);

  const groups = await getMarketplaceGroupsByIds(
    rows.map((row) => row.productGroupId),
  );
  const groupsById = new Map(groups.map((group) => [group.groupId, group]));

  const items = rows.flatMap((row) => {
    const group = groupsById.get(row.productGroupId);
    if (!group) return [];
    return [
      {
        productGroupId: row.productGroupId,
        savedAt: row.createdAt.toISOString(),
        group,
      },
    ];
  });

  return { items, total };
};

export const addWishlistItem = async (
  userId: string,
  productGroupId: string,
): Promise<{ productGroupId: string; wishlisted: true }> => {
  const group = await prisma.productGroup.findFirst({
    where: {
      id: productGroupId,
      status: "PUBLISHED",
      variants: { some: { status: "PUBLISHED" } },
      store: { isActive: true },
    },
    select: { id: true },
  });

  if (!group) {
    throw new AppError("Product not found.", "PRODUCT_NOT_FOUND", 404);
  }

  await prisma.wishlistItem.createMany({
    data: [{ userId, productGroupId }],
    skipDuplicates: true,
  });

  return { productGroupId, wishlisted: true };
};

export const removeWishlistItem = async (
  userId: string,
  productGroupId: string,
): Promise<{ productGroupId: string; wishlisted: false }> => {
  await prisma.wishlistItem.deleteMany({
    where: { userId, productGroupId },
  });

  return { productGroupId, wishlisted: false };
};
