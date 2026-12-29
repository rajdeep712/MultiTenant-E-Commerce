ALTER TYPE "CheckoutStatus" ADD VALUE 'CANCELLED';
CREATE TYPE "StockHoldStatus" AS ENUM ('HELD', 'RESERVED', 'RELEASED');

ALTER TABLE "Inventory"
  ADD COLUMN "lockedQuantity" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "availableQuantity" INTEGER GENERATED ALWAYS AS (GREATEST(0, "quantity" - "lockedQuantity")) STORED NOT NULL,
  ADD CONSTRAINT "Inventory_locked_quantity_valid" CHECK ("lockedQuantity" BETWEEN 0 AND GREATEST(0, "quantity"));

ALTER TABLE "VariantSizeInventory"
  ADD COLUMN "lockedQuantity" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "availableQuantity" INTEGER GENERATED ALWAYS AS (GREATEST(0, "quantity" - "lockedQuantity")) STORED NOT NULL,
  ADD CONSTRAINT "VariantSizeInventory_locked_quantity_valid" CHECK ("lockedQuantity" BETWEEN 0 AND GREATEST(0, "quantity"));

ALTER TABLE "Checkout" ADD COLUMN "cancelRequestedAt" TIMESTAMP(3), ADD COLUMN "holdCheckAfter" TIMESTAMP(3);
CREATE INDEX "Checkout_cashfreeEnv_status_holdCheckAfter_idx" ON "Checkout" ("cashfreeEnv", "status", "holdCheckAfter");
CREATE TABLE "CheckoutStockHold" (
  "checkoutId" TEXT NOT NULL REFERENCES "Checkout" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "storeId" TEXT NOT NULL,
  "productVariantId" TEXT NOT NULL,
  "sizeLabel" TEXT NOT NULL DEFAULT '',
  "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  "status" "StockHoldStatus" NOT NULL DEFAULT 'HELD',
  PRIMARY KEY ("checkoutId", "productVariantId", "sizeLabel")
);

CREATE FUNCTION sync_checkout_stock_hold() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  variant_id TEXT;
  size_label TEXT;
  delta INTEGER;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'HELD' THEN RAISE EXCEPTION 'Invalid initial stock hold state'; END IF;
    variant_id := NEW."productVariantId";
    size_label := NEW."sizeLabel";
    delta := NEW.quantity;
    -- Lock the parent before validating size configuration or updating sizes.
    PERFORM 1 FROM "Inventory" WHERE "productVariantId" = variant_id FOR UPDATE;
    IF (size_label <> '') <> EXISTS (
      SELECT 1 FROM "VariantSizeInventory" WHERE "productVariantId" = variant_id
    ) THEN
      RAISE EXCEPTION 'STOCK_HOLD_UNAVAILABLE' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF TG_OP = 'UPDATE' THEN
      IF (OLD."checkoutId", OLD."storeId", OLD."productVariantId", OLD."sizeLabel", OLD.quantity)
           IS DISTINCT FROM (NEW."checkoutId", NEW."storeId", NEW."productVariantId", NEW."sizeLabel", NEW.quantity)
        OR (OLD.status = 'RELEASED' AND NEW.status <> 'RELEASED')
        OR (OLD.status = 'RESERVED' AND NEW.status = 'HELD') THEN
        RAISE EXCEPTION 'Invalid stock hold transition';
      END IF;
      IF NEW.status <> 'RELEASED' OR OLD.status = 'RELEASED' THEN RETURN NEW; END IF;
    ELSIF OLD.status = 'RELEASED' THEN
      RETURN OLD;
    END IF;
    variant_id := OLD."productVariantId";
    size_label := OLD."sizeLabel";
    delta := -OLD.quantity;
  END IF;

  UPDATE "Inventory" SET "lockedQuantity" = "lockedQuantity" + delta
    WHERE "productVariantId" = variant_id AND (delta < 0 OR "availableQuantity" >= delta);
  IF NOT FOUND THEN RAISE EXCEPTION 'STOCK_HOLD_UNAVAILABLE' USING ERRCODE = '23514'; END IF;

  IF size_label <> '' THEN
    UPDATE "VariantSizeInventory" SET "lockedQuantity" = "lockedQuantity" + delta
      WHERE "productVariantId" = variant_id AND "sizeLabel" = size_label
        AND (delta < 0 OR "availableQuantity" >= delta);
    IF NOT FOUND THEN RAISE EXCEPTION 'STOCK_HOLD_UNAVAILABLE' USING ERRCODE = '23514'; END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "CheckoutStockHold_sync_quantity"
  BEFORE INSERT OR UPDATE OR DELETE ON "CheckoutStockHold"
  FOR EACH ROW EXECUTE FUNCTION sync_checkout_stock_hold();

CREATE FUNCTION guard_locked_inventory_delete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."lockedQuantity" > 0 THEN
    RAISE EXCEPTION 'Inventory has an active checkout hold or reservation' USING ERRCODE = '23514';
  END IF;
  RETURN OLD;
END;
$$;

CREATE TRIGGER "Inventory_guard_locked_delete" BEFORE DELETE ON "Inventory"
  FOR EACH ROW EXECUTE FUNCTION guard_locked_inventory_delete();
CREATE TRIGGER "VariantSizeInventory_guard_locked_delete" BEFORE DELETE ON "VariantSizeInventory"
  FOR EACH ROW EXECUTE FUNCTION guard_locked_inventory_delete();
