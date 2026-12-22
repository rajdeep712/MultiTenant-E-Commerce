import "dotenv/config";
import prisma from "../src/db/prisma.js";
import {
  CATEGORY_LEAF_SLUGS,
  CATEGORY_PARENT_SLUGS,
  CATEGORY_TAXONOMY,
  LEGACY_CATEGORY_TARGET_BY_SLUG,
} from "../src/config/categoryTaxonomy.js";
import { bumpSearchCacheEpoch, cacheRedis } from "../src/lib/cache.js";
import { invalidateTaxonomyCatalogCaches } from "../src/services/catalog-cache.service.js";

const APPLY = process.argv.includes("--apply");
const FALLBACK_LEAF_SLUG = "beauty-tools";

const PARENT_PRODUCT_TARGETS = new Map<string, string>([
  ["cmrdxczar004qf05qeivxll0l", FALLBACK_LEAF_SLUG],
  ["cmrdxd1fz0057f05q4m8s02qv", FALLBACK_LEAF_SLUG],
]);

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  type: "GROUP" | "LEAF";
  parentId: string | null;
};

const validateTaxonomy = (): void => {
  const parentSlugs = new Set<string>();
  const leafSlugs = new Set<string>();
  const names = new Set<string>();
  const legacySlugs = new Set<string>();

  for (const parent of CATEGORY_TAXONOMY) {
    if (parentSlugs.has(parent.slug)) {
      throw new Error(`Duplicate parent slug: ${parent.slug}`);
    }
    if (names.has(parent.name)) {
      throw new Error(`Duplicate category name: ${parent.name}`);
    }
    parentSlugs.add(parent.slug);
    names.add(parent.name);

    for (const item of parent.leaves) {
      if (leafSlugs.has(item.slug)) {
        throw new Error(`Duplicate leaf slug: ${item.slug}`);
      }
      if (names.has(item.name)) {
        throw new Error(`Duplicate category name: ${item.name}`);
      }
      leafSlugs.add(item.slug);
      names.add(item.name);

      for (const legacySlug of item.legacySlugs) {
        if (legacySlugs.has(legacySlug)) {
          throw new Error(`Duplicate legacy slug: ${legacySlug}`);
        }
        const collision = CATEGORY_LEAF_SLUGS.find(
          (slug) => slug === legacySlug && slug !== item.slug,
        );
        if (collision) {
          throw new Error(
            `Legacy slug ${legacySlug} collides with another canonical leaf`,
          );
        }
        legacySlugs.add(legacySlug);
      }
    }
  }

  if (CATEGORY_LEAF_SLUGS.length !== 151) {
    throw new Error(`Expected 151 leaves, got ${CATEGORY_LEAF_SLUGS.length}`);
  }
  if (CATEGORY_PARENT_SLUGS.length !== 11) {
    throw new Error(
      `Expected 11 parents, got ${CATEGORY_PARENT_SLUGS.length}`,
    );
  }
};

const main = async (): Promise<void> => {
  validateTaxonomy();

  const categories = (await prisma.category.findMany({
    select: { id: true, name: true, slug: true, type: true, parentId: true },
  })) as CategoryRow[];

  const bySlug = new Map(categories.map((item) => [item.slug, item]));
  const byId = new Map(categories.map((item) => [item.id, item]));
  const parentBySlug = new Map(CATEGORY_TAXONOMY.map((item) => [item.slug, item]));

  const missingParents = CATEGORY_TAXONOMY.filter(
    (parent) => !bySlug.has(parent.slug),
  );
  const parentUpdates = CATEGORY_TAXONOMY.filter((parent) => {
    const existing = bySlug.get(parent.slug);
    return (
      existing &&
      (existing.name !== parent.name ||
        existing.type !== "GROUP" ||
        existing.parentId !== null)
    );
  });

  const leavesToCreate: string[] = [];
  const anchorsToUpdate: { fromSlug: string; toSlug: string }[] = [];
  const merges: { fromSlug: string; toSlug: string }[] = [];

  for (const parent of CATEGORY_TAXONOMY) {
    const parentRow = bySlug.get(parent.slug);
    for (const item of parent.leaves) {
      const existingTarget = bySlug.get(item.slug);
      const existingLegacySources = item.legacySlugs
        .filter((slug) => slug !== item.slug)
        .map((slug) => bySlug.get(slug))
        .filter((category): category is CategoryRow => category !== undefined);

      if (existingTarget) {
        if (
          !parentRow ||
          existingTarget.name !== item.name ||
          existingTarget.type !== "LEAF" ||
          existingTarget.parentId !== parentRow.id
        ) {
          anchorsToUpdate.push({
            fromSlug: existingTarget.slug,
            toSlug: item.slug,
          });
        }
        for (const source of existingLegacySources) {
          merges.push({ fromSlug: source.slug, toSlug: item.slug });
        }
        continue;
      }

      if (existingLegacySources.length > 0) {
        const [anchor, ...rest] = existingLegacySources;
        anchorsToUpdate.push({ fromSlug: anchor.slug, toSlug: item.slug });
        for (const source of rest) {
          merges.push({ fromSlug: source.slug, toSlug: item.slug });
        }
      } else {
        leavesToCreate.push(item.slug);
      }
    }
  }

  const unknownLeaves = categories.filter((item) => {
    if (item.type !== "LEAF") return false;
    return !CATEGORY_LEAF_SLUGS.includes(item.slug) && !LEGACY_CATEGORY_TARGET_BY_SLUG.has(item.slug);
  });
  if (unknownLeaves.length > 0) {
    throw new Error(
      `Unknown leaf categories not covered by migration: ${unknownLeaves
        .map((item) => item.slug)
        .join(", ")}`,
    );
  }

  const unknownGroups = categories.filter(
    (item) => item.type === "GROUP" && !CATEGORY_PARENT_SLUGS.includes(item.slug),
  );
  if (unknownGroups.length > 0) {
    throw new Error(
      `Unknown parent categories: ${unknownGroups
        .map((item) => item.slug)
        .join(", ")}`,
    );
  }

  const parentProducts = await prisma.productGroup.findMany({
    where: { categoryId: { in: categories.filter((item) => item.type === "GROUP").map((item) => item.id) } },
    select: { id: true, title: true, categoryId: true },
  });
  const unexpectedParentProducts = parentProducts.filter(
    (item) => !PARENT_PRODUCT_TARGETS.has(item.id),
  );
  if (unexpectedParentProducts.length > 0) {
    throw new Error(
      `Unexpected products directly on parent categories: ${unexpectedParentProducts
        .map((item) => `${item.id} (${item.title})`)
        .join(", ")}`,
    );
  }

  const stores = await prisma.store.findMany({
    select: { id: true, categories: true },
  });
  const storeUpdates = stores
    .map((store) => {
      const mapped = store.categories.map(
        (slug) => LEGACY_CATEGORY_TARGET_BY_SLUG.get(slug) ?? slug,
      );
      const deduped = [...new Set(mapped)];
      const changed =
        deduped.length !== store.categories.length ||
        deduped.some((slug, index) => slug !== store.categories[index]);
      return changed ? { id: store.id, from: store.categories, to: deduped } : null;
    })
    .filter((item): item is { id: string; from: string[]; to: string[] } => item !== null);

  const leafCount = categories.filter((item) => item.type === "LEAF").length;
  const groupCount = categories.filter((item) => item.type === "GROUP").length;

  console.log(
    JSON.stringify(
      {
        mode: APPLY ? "APPLY" : "DRY_RUN",
        current: {
          parents: groupCount,
          leaves: leafCount,
          total: categories.length,
          parentProducts: parentProducts.length,
        },
        plan: {
          missingParents: missingParents.map((item) => item.slug),
          parentUpdates: parentUpdates.map((item) => item.slug),
          leavesToCreate,
          anchorsToUpdate,
          merges,
          parentProductMoves: parentProducts.map((item) => ({
            id: item.id,
            title: item.title,
            to: PARENT_PRODUCT_TARGETS.get(item.id),
          })),
          storeUpdates,
        },
      },
      null,
      2,
    ),
  );

  if (!APPLY) {
    console.log("Dry run only. Re-run with --apply to migrate.");
    return;
  }

  await prisma.$transaction(
    async (tx) => {
      const parentsBySlug = new Map<string, CategoryRow>();
      for (const parent of CATEGORY_TAXONOMY) {
        const existing = await tx.category.findUnique({
          where: { slug: parent.slug },
          select: { id: true, name: true, slug: true, type: true, parentId: true },
        });
        if (existing) {
          const updated = await tx.category.update({
            where: { id: existing.id },
            data: { name: parent.name, type: "GROUP", parentId: null },
            select: { id: true, name: true, slug: true, type: true, parentId: true },
          });
          parentsBySlug.set(parent.slug, updated as CategoryRow);
        } else {
          const created = await tx.category.create({
            data: { name: parent.name, slug: parent.slug, type: "GROUP" },
            select: { id: true, name: true, slug: true, type: true, parentId: true },
          });
          parentsBySlug.set(parent.slug, created as CategoryRow);
        }
      }

      const targetLeafIds = new Map<string, string>();
      for (const parent of CATEGORY_TAXONOMY) {
        const parentRow = parentsBySlug.get(parent.slug);
        if (!parentRow) throw new Error(`Missing parent ${parent.slug}`);

        for (const item of parent.leaves) {
          let target = await tx.category.findUnique({
            where: { slug: item.slug },
            select: { id: true },
          });

          if (!target) {
            const sourceSlug = item.legacySlugs.find((slug) => bySlug.has(slug));
            if (sourceSlug) {
              const source = bySlug.get(sourceSlug);
              if (!source) throw new Error(`Missing source ${sourceSlug}`);
              const renamed = await tx.category.update({
                where: { id: source.id },
                data: {
                  name: item.name,
                  slug: item.slug,
                  type: "LEAF",
                  parentId: parentRow.id,
                },
                select: { id: true },
              });
              target = renamed;
            } else {
              const created = await tx.category.create({
                data: {
                  name: item.name,
                  slug: item.slug,
                  type: "LEAF",
                  parentId: parentRow.id,
                },
                select: { id: true },
              });
              target = created;
            }
          } else {
            await tx.category.update({
              where: { id: target.id },
              data: {
                name: item.name,
                type: "LEAF",
                parentId: parentRow.id,
              },
            });
          }
          targetLeafIds.set(item.slug, target.id);
        }
      }

      for (const parent of CATEGORY_TAXONOMY) {
        for (const item of parent.leaves) {
          const targetId = targetLeafIds.get(item.slug);
          if (!targetId) throw new Error(`Missing target ${item.slug}`);

          const sourceSlugs = item.legacySlugs.filter(
            (slug) => slug !== item.slug,
          );
          const sources = (
            await tx.category.findMany({
              where: { slug: { in: sourceSlugs } },
              select: { id: true, slug: true },
            })
          ).filter((source) => source.id !== targetId);
          if (sources.length === 0) continue;

          const sourceIds = sources.map((source) => source.id);
          await tx.productGroup.updateMany({
            where: { categoryId: { in: sourceIds } },
            data: { categoryId: targetId },
          });

          const couponLinks = await tx.couponCategory.findMany({
            where: { categoryId: { in: sourceIds } },
            select: { couponId: true, categoryId: true },
          });
          const couponIds = [
            ...new Set(couponLinks.map((link) => link.couponId)),
          ];
          if (couponIds.length > 0) {
            await tx.couponCategory.createMany({
              data: couponIds.map((couponId) => ({
                couponId,
                categoryId: targetId,
              })),
              skipDuplicates: true,
            });
            await tx.couponCategory.deleteMany({
              where: { categoryId: { in: sourceIds } },
            });
          }

          await tx.category.deleteMany({ where: { id: { in: sourceIds } } });
        }
      }

      for (const product of parentProducts) {
        const targetSlug = PARENT_PRODUCT_TARGETS.get(product.id);
        if (!targetSlug) {
          throw new Error(`No target category configured for ${product.id}`);
        }
        const targetId = targetLeafIds.get(targetSlug);
        if (!targetId) throw new Error(`Missing target leaf ${targetSlug}`);
        await tx.productGroup.update({
          where: { id: product.id },
          data: { categoryId: targetId },
        });
      }

      for (const store of storeUpdates) {
        await tx.store.update({
          where: { id: store.id },
          data: { categories: store.to },
        });
      }
    },
    { timeout: 120000, maxWait: 10000 },
  );

  const finalCategories = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      type: true,
      parentId: true,
      _count: { select: { products: true } },
    },
  });
  const finalLeafSlugs = finalCategories
    .filter((item) => item.type === "LEAF")
    .map((item) => item.slug);
  const finalParentSlugs = finalCategories
    .filter((item) => item.type === "GROUP")
    .map((item) => item.slug);
  const productRows = await prisma.productGroup.findMany({
    select: { id: true, category: { select: { type: true } } },
  });
  const productsOnParents = productRows.filter(
    (item) => item.category.type !== "LEAF",
  );

  const missingLeaves = CATEGORY_LEAF_SLUGS.filter(
    (slug) => !finalLeafSlugs.includes(slug),
  );
  const extraLeaves = finalLeafSlugs.filter(
    (slug) => !CATEGORY_LEAF_SLUGS.includes(slug),
  );
  const missingParentsFinal = CATEGORY_PARENT_SLUGS.filter(
    (slug) => !finalParentSlugs.includes(slug),
  );
  const extraParents = finalParentSlugs.filter(
    (slug) => !CATEGORY_PARENT_SLUGS.includes(slug),
  );

  if (
    missingLeaves.length > 0 ||
    extraLeaves.length > 0 ||
    missingParentsFinal.length > 0 ||
    extraParents.length > 0 ||
    productsOnParents.length > 0
  ) {
    throw new Error(
      `Post-migration validation failed: ${JSON.stringify({
        missingLeaves,
        extraLeaves,
        missingParentsFinal,
        extraParents,
        productsOnParents,
      })}`,
    );
  }

  await Promise.all([
    invalidateTaxonomyCatalogCaches(),
    bumpSearchCacheEpoch(),
  ]);

  console.log(
    JSON.stringify(
      {
        applied: true,
        parents: finalParentSlugs.length,
        leaves: finalLeafSlugs.length,
        products: productRows.length,
        productsOnParents: productsOnParents.length,
        productsOnBeautyTools: finalCategories.find(
          (item) => item.slug === FALLBACK_LEAF_SLUG,
        )?._count.products,
        storesUpdated: storeUpdates.length,
        categories: finalCategories
          .filter((item) => item.type === "LEAF")
          .reduce<Record<string, number>>((acc, item) => {
            acc[item.slug] = item._count.products;
            return acc;
          }, {}),
      },
      null,
      2,
    ),
  );
};

void main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.allSettled([
      prisma.$disconnect(),
      cacheRedis ? cacheRedis.quit() : Promise.resolve(),
    ]);
  });
