ALTER TABLE "CheckoutStore" ADD COLUMN "shippingQuote" JSONB;
ALTER TABLE "Order" ADD COLUMN "shippingQuote" JSONB;
