import "dotenv/config";
import prisma from "../src/db/prisma.js";
import { cacheRedis } from "../src/lib/cache.js";
import { warmMarketplaceCatalogCache } from "../src/services/marketplace-warm.service.js";

const parseConcurrency = (): number => {
  for (const arg of process.argv.slice(2)) {
    if (!arg.startsWith("--concurrency=")) continue;
    const value = Number(arg.slice("--concurrency=".length));
    if (Number.isFinite(value) && value >= 1) return Math.floor(value);
  }
  const fromEnv = Number(process.env.CATALOG_WARM_CONCURRENCY);
  return Number.isFinite(fromEnv) && fromEnv >= 1 ? Math.floor(fromEnv) : 8;
};

const main = async () => {
  const concurrency = parseConcurrency();
  console.log(
    `Warming marketplace catalog caches (groups, slug maps, details, category names, first feed page; concurrency ${concurrency})...`,
  );

  const result = await warmMarketplaceCatalogCache({
    concurrency,
    onProgress: (completed, total) => {
      if (completed === total || completed % 25 === 0) {
        console.log(`  details: ${completed}/${total}`);
      }
    },
  });

  console.log(
    [
      `Marketplace cache warm complete in ${(result.durationMs / 1000).toFixed(1)}s.`,
      `Eligible groups: ${result.eligibleGroups}`,
      `Group cards cached: ${result.groupCardsCached}`,
      `Slug refs warmed: ${result.slugRefsWarmed}`,
      `Details cached: ${result.detailsCached}`,
      `Failed details: ${result.failedSlugs.length}`,
    ].join("\n"),
  );

  if (result.failedSlugs.length > 0) {
    console.error("Failed slugs:", result.failedSlugs.slice(0, 20));
    process.exitCode = 1;
  }
};

void main()
  .catch((error) => {
    console.error("Marketplace cache warm failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.allSettled([
      prisma.$disconnect(),
      cacheRedis ? cacheRedis.quit() : Promise.resolve(),
    ]);
  });
