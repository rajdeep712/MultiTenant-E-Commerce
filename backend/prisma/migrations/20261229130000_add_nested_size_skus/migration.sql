-- Add nested size SKUs and backfill existing rows deterministically.
ALTER TABLE "VariantSizeInventory" ADD COLUMN "sku" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN "sku" TEXT;

DO $$
DECLARE
  size_row RECORD;
  variant_part TEXT;
  label_part TEXT;
  base_sku TEXT;
  candidate TEXT;
  suffix INTEGER;
  suffix_text TEXT;
  is_taken BOOLEAN;
BEGIN
  FOR size_row IN
    SELECT
      si.id,
      si."sizeLabel",
      pv.sku AS variant_sku
    FROM "VariantSizeInventory" si
    JOIN "ProductVariant" pv ON pv.id = si."productVariantId"
    ORDER BY pv."createdAt" ASC, pv.id ASC, si."sortOrder" ASC, si.id ASC
  LOOP
    variant_part := regexp_replace(
      upper(coalesce(size_row.variant_sku, '')),
      '[^A-Z0-9]+',
      '-',
      'g'
    );
    variant_part := regexp_replace(variant_part, '^-+|-+$', '', 'g');
    variant_part := rtrim(left(variant_part, 59), '-');
    IF variant_part = '' THEN
      variant_part := 'SKU';
    END IF;

    label_part := regexp_replace(
      upper(coalesce(size_row."sizeLabel", '')),
      '[^A-Z0-9]+',
      '-',
      'g'
    );
    label_part := regexp_replace(label_part, '^-+|-+$', '', 'g');
    label_part := rtrim(left(label_part, 40), '-');
    IF label_part = '' THEN
      label_part := 'SIZE';
    END IF;

    base_sku := variant_part || '-' || label_part;
    candidate := base_sku;
    suffix := 2;

    LOOP
      SELECT EXISTS (
        SELECT 1
        FROM "VariantSizeInventory" existing_size
        WHERE existing_size.id <> size_row.id
          AND upper(existing_size.sku) = upper(candidate)
      ) OR EXISTS (
        SELECT 1
        FROM "ProductVariant" existing_variant
        WHERE upper(existing_variant.sku) = upper(candidate)
      )
      INTO is_taken;

      EXIT WHEN NOT is_taken;

      suffix_text := '-' || suffix::TEXT;
      candidate := rtrim(left(base_sku, 100 - length(suffix_text)), '-') || suffix_text;
      suffix := suffix + 1;
    END LOOP;

    UPDATE "VariantSizeInventory"
    SET "sku" = candidate
    WHERE id = size_row.id;
  END LOOP;
END $$;

ALTER TABLE "VariantSizeInventory" ALTER COLUMN "sku" SET NOT NULL;
CREATE UNIQUE INDEX "VariantSizeInventory_sku_key" ON "VariantSizeInventory"("sku");

-- Preserve the SKU customers actually bought for historical orders.
UPDATE "OrderItem" oi
SET "sku" = COALESCE(
  (
    SELECT si."sku"
    FROM "VariantSizeInventory" si
    WHERE si."productVariantId" = oi."variantId"
      AND lower(trim(si."sizeLabel")) = lower(trim(oi."sizeLabel"))
    LIMIT 1
  ),
  (
    SELECT pv."sku"
    FROM "ProductVariant" pv
    WHERE pv.id = oi."variantId"
  )
)
WHERE oi."sku" IS NULL;
