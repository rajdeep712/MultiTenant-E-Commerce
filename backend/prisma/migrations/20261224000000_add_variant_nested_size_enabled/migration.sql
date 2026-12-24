-- Backfill per-variant nested size stock from the old group-level flag.
ALTER TABLE "ProductVariant" ADD COLUMN "nestedSizeEnabled" BOOLEAN NOT NULL DEFAULT false;

UPDATE "ProductVariant" AS variant
SET "nestedSizeEnabled" = true
WHERE LOWER(BTRIM(COALESCE(variant."variantType", ''))) <> 'size'
  AND (
    EXISTS (
      SELECT 1
      FROM "ProductSizeConfig" AS config
      WHERE config."productGroupId" = variant."productGroupId"
        AND config."nestedSizeEnabled" = true
        AND config."useSizeChart" = true
    )
    OR EXISTS (
      SELECT 1
      FROM "VariantSizeInventory" AS size
      WHERE size."productVariantId" = variant.id
    )
  );

-- A variant type of Size never uses nested size stock.
UPDATE "ProductVariant"
SET "nestedSizeEnabled" = false
WHERE LOWER(BTRIM(COALESCE("variantType", ''))) = 'size';

DELETE FROM "VariantSizeInventory" AS size
USING "ProductVariant" AS variant
WHERE size."productVariantId" = variant.id
  AND LOWER(BTRIM(COALESCE(variant."variantType", ''))) = 'size';

-- Keep the group-level flag as a derived summary for older clients.
UPDATE "ProductSizeConfig" AS config
SET "nestedSizeEnabled" = EXISTS (
  SELECT 1
  FROM "ProductVariant" AS variant
  WHERE variant."productGroupId" = config."productGroupId"
    AND variant."nestedSizeEnabled" = true
);
