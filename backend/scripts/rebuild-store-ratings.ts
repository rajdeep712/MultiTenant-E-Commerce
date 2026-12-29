import "dotenv/config";

import prisma from "../src/db/prisma.js";
import { refreshStoreRating } from "../src/services/storeRating.service.js";

const main = async () => {
  const stores = await prisma.store.findMany({
    select: { id: true, slug: true },
    orderBy: { createdAt: "asc" },
  });

  let refreshed = 0;
  let changed = 0;
  let failed = 0;

  for (const store of stores) {
    try {
      const result = await refreshStoreRating(store.id);
      refreshed += 1;
      if (result?.changed) changed += 1;
      if (refreshed % 25 === 0) {
        console.log(
          `Processed ${refreshed}/${stores.length} stores (${changed} changed, ${failed} failed)`,
        );
      }
    } catch (error) {
      failed += 1;
      console.error(
        `Failed to rebuild rating for store ${store.id} (${store.slug}):`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  console.log(
    `Store rating rebuild finished: ${refreshed} refreshed, ${changed} changed, ${failed} failed`,
  );
  if (failed > 0) process.exitCode = 1;
};

main()
  .catch((error) => {
    console.error("Store rating rebuild crashed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(process.exitCode ?? 0);
  });
