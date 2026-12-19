import "dotenv/config";
import prisma from "../src/db/prisma.js";
import { refreshStoreDailyStatsForEvents } from "../src/services/storeDailyStat.service.js";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const dayKeyOf = (date: Date): string => {
  const wall = new Date(date.getTime() + IST_OFFSET_MS);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(
    wall.getUTCDate(),
  )}`;
};

const dateValueOfKey = (key: string): Date =>
  new Date(`${key}T00:00:00.000Z`);

const productSlugFromPath = (rawPath: string): string | null => {
  const pathOnly = rawPath.split(/[?#]/)[0] ?? "";
  const segments = pathOnly
    .split("/")
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });
  for (let index = segments.length - 2; index >= 0; index -= 1) {
    if (segments[index] === "products" || segments[index] === "product") {
      return segments[index + 1] ?? null;
    }
  }
  return null;
};

const main = async () => {
  const skStore = await prisma.store.findUnique({
    where: { slug: "sk-traders" },
    select: { id: true, name: true, slug: true },
  });
  const fitProStore = await prisma.store.findUnique({
    where: { slug: "fitpro-sports" },
    select: { id: true, name: true, slug: true },
  });
  const furnitureStore = await prisma.store.findUnique({
    where: { slug: "furniture-gallery" },
    select: { id: true, name: true, slug: true },
  });
  if (!skStore || !fitProStore || !furnitureStore) {
    throw new Error("One or more required stores are missing");
  }

  const sportsParent = await prisma.category.findUnique({
    where: { slug: "sports-fitness" },
    select: { id: true, name: true },
  });
  const furnitureParent = await prisma.category.findUnique({
    where: { slug: "furniture" },
    select: { id: true, name: true },
  });
  if (!sportsParent || !furnitureParent) {
    throw new Error("Missing sports-fitness or furniture parent category");
  }

  const [sportsLeaves, furnitureLeaves] = await Promise.all([
    prisma.category.findMany({
      where: { parentId: sportsParent.id },
      select: { id: true },
    }),
    prisma.category.findMany({
      where: { parentId: furnitureParent.id },
      select: { id: true },
    }),
  ]);
  const sportsLeafIds = new Set(sportsLeaves.map((category) => category.id));
  const furnitureLeafIds = new Set(
    furnitureLeaves.map((category) => category.id),
  );

  const groupsToTransfer = await prisma.productGroup.findMany({
    where: {
      storeId: skStore.id,
      categoryId: { in: [...sportsLeafIds, ...furnitureLeafIds] },
    },
    select: {
      id: true,
      slug: true,
      categoryId: true,
      storeId: true,
    },
  });

  const sportsGroups = groupsToTransfer.filter((group) =>
    sportsLeafIds.has(group.categoryId),
  );
  const furnitureGroups = groupsToTransfer.filter((group) =>
    furnitureLeafIds.has(group.categoryId),
  );

  let movedSportsCount = 0;
  let movedFurnitureCount = 0;
  if (sportsGroups.length > 0 || furnitureGroups.length > 0) {
    if (sportsGroups.length !== 57 || furnitureGroups.length !== 53) {
      throw new Error(
        `Unexpected transfer counts: sports=${sportsGroups.length}, furniture=${furnitureGroups.length}`,
      );
    }

    const [movedSports, movedFurniture] = await prisma.$transaction([
      prisma.productGroup.updateMany({
        where: {
          id: { in: sportsGroups.map((group) => group.id) },
          storeId: skStore.id,
        },
        data: { storeId: fitProStore.id },
      }),
      prisma.productGroup.updateMany({
        where: {
          id: { in: furnitureGroups.map((group) => group.id) },
          storeId: skStore.id,
        },
        data: { storeId: furnitureStore.id },
      }),
    ]);
    movedSportsCount = movedSports.count;
    movedFurnitureCount = movedFurniture.count;
    if (movedSportsCount !== 57 || movedFurnitureCount !== 53) {
      throw new Error(
        `Unexpected moved counts: sports=${movedSportsCount}, furniture=${movedFurnitureCount}`,
      );
    }
  }

  const targetGroups = await prisma.productGroup.findMany({
    where: {
      storeId: { in: [fitProStore.id, furnitureStore.id] },
    },
    select: { id: true, slug: true, storeId: true },
  });
  const fitProGroups = targetGroups.filter(
    (group) => group.storeId === fitProStore.id,
  );
  const furnitureTargetGroups = targetGroups.filter(
    (group) => group.storeId === furnitureStore.id,
  );
  if (fitProGroups.length !== 57 || furnitureTargetGroups.length !== 53) {
    throw new Error(
      `Unexpected target store product counts: fitpro=${fitProGroups.length}, furniture=${furnitureTargetGroups.length}`,
    );
  }

  const transferredIds = new Set(targetGroups.map((group) => group.id));
  const transferredSlugs = new Set(targetGroups.map((group) => group.slug));

  const skEvents = await prisma.storeAnalyticsEvent.findMany({
    where: { storeId: skStore.id },
    select: {
      id: true,
      productGroupId: true,
      path: true,
      createdAt: true,
    },
  });

  const eventsToDelete = skEvents.filter((event) => {
    const groupMatch = event.productGroupId
      ? transferredIds.has(event.productGroupId)
      : false;
    const pathSlug = productSlugFromPath(event.path);
    const pathMatch = pathSlug ? transferredSlugs.has(pathSlug) : false;
    return groupMatch || pathMatch;
  });

  const groupMatchedEvents = eventsToDelete.filter(
    (event) =>
      Boolean(event.productGroupId) &&
      transferredIds.has(event.productGroupId as string),
  );
  const pathOnlyEvents = eventsToDelete.filter((event) => {
    if (
      event.productGroupId &&
      transferredIds.has(event.productGroupId)
    ) {
      return false;
    }
    const slug = productSlugFromPath(event.path);
    return slug ? transferredSlugs.has(slug) : false;
  });

  let deletedEvents = 0;
  if (eventsToDelete.length > 0) {
    const deleted = await prisma.storeAnalyticsEvent.deleteMany({
      where: {
        storeId: skStore.id,
        id: { in: eventsToDelete.map((event) => event.id) },
      },
    });
    deletedEvents = deleted.count;
    if (deletedEvents !== eventsToDelete.length) {
      throw new Error(
        `Deleted event count mismatch: expected ${eventsToDelete.length}, deleted ${deletedEvents}`,
      );
    }
  }

  const existingStats = await prisma.storeDailyStat.findMany({
    where: { storeId: skStore.id },
    select: {
      date: true,
      visitors: true,
      pageViews: true,
      storefrontVisitors: true,
      storefrontPageViews: true,
      orders: true,
      revenue: true,
    },
  });
  const remainingEvents = await prisma.storeAnalyticsEvent.findMany({
    where: { storeId: skStore.id },
    select: {
      id: true,
      type: true,
      channel: true,
      visitorId: true,
      createdAt: true,
    },
  });

  const datesToRefresh = new Map<string, Date>();
  for (const event of remainingEvents) {
    datesToRefresh.set(dayKeyOf(event.createdAt), event.createdAt);
  }
  for (const row of existingStats) {
    if (
      row.visitors > 0 ||
      row.pageViews > 0 ||
      row.storefrontVisitors > 0 ||
      row.storefrontPageViews > 0
    ) {
      const key = row.date.toISOString().slice(0, 10);
      if (!datesToRefresh.has(key)) {
        datesToRefresh.set(key, dateValueOfKey(key));
      }
    }
  }

  const beforeStats = new Map(
    existingStats.map((row) => [row.date.toISOString().slice(0, 10), row]),
  );

  if (datesToRefresh.size > 0) {
    await refreshStoreDailyStatsForEvents(
      skStore.id,
      [...datesToRefresh.values()],
    );
  }

  const afterStats = await prisma.storeDailyStat.findMany({
    where: {
      storeId: skStore.id,
      date: {
        in: [...datesToRefresh.keys()].map(dateValueOfKey),
      },
    },
    select: {
      date: true,
      visitors: true,
      pageViews: true,
      storefrontVisitors: true,
      storefrontPageViews: true,
      orders: true,
      revenue: true,
    },
  });

  const expectedEventStats = new Map<
    string,
    {
      visitors: Set<string>;
      pageViews: number;
      storefrontVisitors: Set<string>;
      storefrontPageViews: number;
    }
  >();
  for (const event of remainingEvents) {
    const key = dayKeyOf(event.createdAt);
    const acc = expectedEventStats.get(key) ?? {
      visitors: new Set<string>(),
      pageViews: 0,
      storefrontVisitors: new Set<string>(),
      storefrontPageViews: 0,
    };
    acc.visitors.add(event.visitorId);
    if (event.type === "PAGE_VIEW") {
      acc.pageViews += 1;
      if (event.channel === "STOREFRONT") acc.storefrontPageViews += 1;
    }
    if (event.channel === "STOREFRONT") {
      acc.storefrontVisitors.add(event.visitorId);
    }
    expectedEventStats.set(key, acc);
  }

  const statChanges: Array<Record<string, unknown>> = [];
  for (const row of afterStats) {
    const key = row.date.toISOString().slice(0, 10);
    const expected = expectedEventStats.get(key);
    const expectedVisitors = expected?.visitors.size ?? 0;
    const expectedPageViews = expected?.pageViews ?? 0;
    const expectedStorefrontVisitors = expected?.storefrontVisitors.size ?? 0;
    const expectedStorefrontPageViews = expected?.storefrontPageViews ?? 0;
    if (
      row.visitors !== expectedVisitors ||
      row.pageViews !== expectedPageViews ||
      row.storefrontVisitors !== expectedStorefrontVisitors ||
      row.storefrontPageViews !== expectedStorefrontPageViews
    ) {
      throw new Error(
        `Daily stat mismatch for ${key}: got ${JSON.stringify(row)}, expected event stats visitors=${expectedVisitors} pageViews=${expectedPageViews} sfVisitors=${expectedStorefrontVisitors} sfPageViews=${expectedStorefrontPageViews}`,
      );
    }
    const before = beforeStats.get(key);
    if (
      before &&
      (before.orders !== row.orders ||
        String(before.revenue) !== String(row.revenue))
    ) {
      throw new Error(
        `Orders/revenue changed unexpectedly for ${key}: before=${JSON.stringify(before)} after=${JSON.stringify(row)}`,
      );
    }
    statChanges.push({
      date: key,
      before: before
        ? {
            visitors: before.visitors,
            pageViews: before.pageViews,
            storefrontVisitors: before.storefrontVisitors,
            storefrontPageViews: before.storefrontPageViews,
            orders: before.orders,
            revenue: String(before.revenue),
          }
        : null,
      after: {
        visitors: row.visitors,
        pageViews: row.pageViews,
        storefrontVisitors: row.storefrontVisitors,
        storefrontPageViews: row.storefrontPageViews,
        orders: row.orders,
        revenue: String(row.revenue),
      },
    });
  }

  const [
    skProducts,
    skOrders,
    skOrderItemsTransferred,
    skEventsRemaining,
    skWishlistItems,
    skCartItems,
    fitProOrders,
    fitProEvents,
    furnitureOrders,
    furnitureEvents,
  ] = await Promise.all([
    prisma.productGroup.count({ where: { storeId: skStore.id } }),
    prisma.order.count({ where: { storeId: skStore.id } }),
    prisma.orderItem.count({
      where: {
        variant: { productGroupId: { in: [...transferredIds] } },
      },
    }),
    prisma.storeAnalyticsEvent.count({ where: { storeId: skStore.id } }),
    prisma.wishlistItem.count({
      where: { productGroupId: { in: [...transferredIds] } },
    }),
    prisma.cartItem.count({
      where: { variant: { productGroupId: { in: [...transferredIds] } } },
    }),
    prisma.order.count({ where: { storeId: fitProStore.id } }),
    prisma.storeAnalyticsEvent.count({ where: { storeId: fitProStore.id } }),
    prisma.order.count({ where: { storeId: furnitureStore.id } }),
    prisma.storeAnalyticsEvent.count({
      where: { storeId: furnitureStore.id },
    }),
  ]);

  console.log(
    JSON.stringify(
      {
        moved: {
          sports: movedSportsCount,
          furniture: movedFurnitureCount,
          skippedBecauseAlreadyMoved: movedSportsCount === 0 && movedFurnitureCount === 0,
        },
        targetCounts: {
          fitPro: fitProGroups.length,
          furniture: furnitureTargetGroups.length,
          transferredTotal: targetGroups.length,
        },
        analyticsCleanup: {
          skEventsBefore: skEvents.length,
          eventsToDelete: eventsToDelete.length,
          deletedEvents,
          deletedByProductGroup: groupMatchedEvents.length,
          deletedByPathOnly: pathOnlyEvents.length,
          pathOnlySamples: pathOnlyEvents.map((event) => ({
            path: event.path,
            createdAt: event.createdAt.toISOString(),
          })),
          skEventsRemaining,
          datesRefreshed: [...datesToRefresh.keys()].sort(),
          statChanges,
        },
        final: {
          skProducts,
          skOrders,
          skOrderItemsTransferred,
          skEventsRemaining,
          fitPro: {
            products: fitProGroups.length,
            orders: fitProOrders,
            events: fitProEvents,
          },
          furniture: {
            products: furnitureTargetGroups.length,
            orders: furnitureOrders,
            events: furnitureEvents,
          },
          preservedBuyerData: {
            wishlistItems: skWishlistItems,
            cartItems: skCartItems,
          },
        },
      },
      null,
      2,
    ),
  );
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
